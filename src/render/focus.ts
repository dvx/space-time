import * as T from 'three'
import { phaseMaterial } from './phase'

// One camera. Draw the vessel and distant particles through a soft focus
// pass, then draw the nearby nucleus at native resolution in the same view.
// Offset linear samples use Three's own texture and blending materials.
export function focusPass(renderer: T.WebGLRenderer, room: T.Scene, eye: T.Camera) {
  const size = new T.Vector2()
  const target = (depthBuffer: boolean) =>
    new T.WebGLRenderTarget(1, 1, {
      depthBuffer,
      colorSpace: T.SRGBColorSpace,
      magFilter: T.LinearFilter,
      minFilter: T.LinearFilter,
    })
  const far = target(true),
    temp = target(false),
    soft = target(false)
  const filter = new T.Scene(),
    ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
  const square = new T.PlaneGeometry(2, 2)
  const samples: T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>[] = []
  for (let i = -2; i <= 2; i++) {
    const m = new T.MeshBasicMaterial({
      map: far.texture,
      depthTest: false,
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
      toneMapped: false,
      opacity: [1, 4, 6, 4, 1][i + 2] / 16,
    })
    const part = new T.Mesh(square, m)
    part.frustumCulled = false
    part.scale.set(1.12, 1.12, 1)
    filter.add(part)
    samples.push(part)
  }
  function soften(source: T.WebGLRenderTarget, out: T.WebGLRenderTarget, dx: number, dy: number) {
    const w = source.width,
      h = source.height
    out.setSize(w, h)
    for (let j = 0; j < samples.length; j++) {
      const m = samples[j],
        k = j - 2
      m.material.map = source.texture
      m.scale.set(1 + (Math.abs(dx) * 5) / w, 1 + (Math.abs(dy) * 5) / h, 1)
      m.position.set((k * 2 * dx) / w, (k * 2 * dy) / h, 0)
    }
    renderer.setRenderTarget(out)
    renderer.render(filter, ortho)
  }
  const near = target(false),
    signal = new T.Scene()
  const glitch = phaseMaterial(near.texture)
  const plane = new T.Mesh(square, glitch)
  plane.frustumCulled = false
  const left = new T.Mesh(square, phaseMaterial(near.texture))
  const right = new T.Mesh(square, phaseMaterial(near.texture))
  left.frustumCulled = right.frustumCulled = false
  left.material.uniforms.sideOffset.value = -0.5
  right.material.uniforms.sideOffset.value = 0.5
  left.material.uniforms.digital = { value: 0 }
  right.material.uniforms.digital = { value: 1 }
  signal.add(plane, left, right)
  let previous: string | undefined
  return (
    z: number,
    world = room,
    camera = eye,
    virtual = false,
    compare = false,
    lens?: (renderer: T.WebGLRenderer, scene: T.Scene, camera: T.Camera, zoom: number) => void,
    motion?: T.Vector2,
  ) => {
    renderer.getDrawingBufferSize(size)
    const blur = T.MathUtils.smoothstep(z, 0, 0.82)
    const ratio = 1 + blur * 3.8
    const width = Math.max(2, Math.round(size.x / ratio))
    const height = Math.max(2, Math.round(size.y / ratio))
    far.setSize(width, height)
    const bg = world.background
    const spacing = Math.min(2.05, (blur * size.y * 0.008) / ratio)
    // The five taps span four intervals. Convert a screen-space streak in
    // CSS pixels to one interval on the smaller, Y-up background texture.
    const step = renderer.getPixelRatio() / (4 * ratio)
    const dx = (motion?.x ?? 0) * step
    const dy = -(motion?.y ?? 0) * step
    const id = [
      world.id,
      world.userData.exposure,
      width,
      height,
      z,
      dx,
      dy,
      ...camera.matrixWorld.elements,
      ...camera.projectionMatrix.elements,
    ].join(',')
    if (previous !== id) {
      previous = id
      camera.layers.set(0)
      renderer.setRenderTarget(far)
      if (lens) lens(renderer, world, camera, z)
      else renderer.render(world, camera)
      if (spacing > 0.04) {
        const gain = 1 - 0.36 * T.MathUtils.smoothstep(z, 0, 0.4)
        samples.forEach((m, j) => (m.material.opacity = (gain * [1, 4, 6, 4, 1][j]) / 16))
        // Stretch the existing blur along the pan. Its perpendicular width
        // stays constant and both axes return smoothly to normal at rest.
        const stretch = 1 / (Math.hypot(spacing, dx, dy) + spacing)
        const cross = dx * dy * stretch
        soften(far, temp, spacing + dx * dx * stretch, cross)
        soften(temp, soft, cross, spacing + dy * dy * stretch)
      }
    }
    const distant = spacing > 0.04 ? soft.texture : far.texture
    camera.layers.set(1)
    if (virtual) {
      // Isolate the actual 3D charge before applying the two signal passes.
      near.setSize(size.x, size.y)
      renderer.setRenderTarget(near)
      world.background = null
      renderer.render(world, camera)
      renderer.setRenderTarget(null)
      signal.background = distant
      left.visible = right.visible = compare
      plane.visible = !compare
      for (const m of [left, right, plane]) m.material.uniforms.resolution.value.copy(size)
      renderer.render(signal, ortho)
    } else {
      world.background = distant
      renderer.setRenderTarget(null)
      renderer.render(world, camera)
    }
    camera.layers.set(0)
    world.background = bg
  }
}
