import * as T from 'three'

// The cache contains only fixed lighting. Reuse the first wall's vertices,
// UVs, normals and normal map for the column facing the beams. Only this
// section needs a live lighting pass when the rest of the steel is cached.
function beamReflections(world: T.Scene, lights: T.PointLight[]) {
  const wall = world.getObjectByName('Paramak first wall')
  if (!(wall instanceof T.Mesh)) return null
  const source: T.BufferGeometry = wall.geometry,
    p = source.attributes.position,
    indices = []
  for (let i = 0; i < p.count; i += 3) {
    for (let j = i; j < i + 3; j++) {
      const x = p.getX(j),
        z = p.getZ(j)
      if (x * x + z * z < 2.4 * 2.4 && Math.abs(p.getY(j)) < 2) {
        indices.push(i, i + 1, i + 2)
        break
      }
    }
  }
  const surface = new T.BufferGeometry()
  for (const [name, attr] of Object.entries(source.attributes)) surface.setAttribute(name, attr)
  surface.setIndex(indices)
  const material = wall.material.clone()
  material.emissive.set(0)
  material.transparent = true
  material.forceSinglePass = true
  material.blending = T.AdditiveBlending
  material.depthWrite = false
  const pass = new T.Scene()
  const column = new T.Mesh(surface, material)
  column.frustumCulled = false
  const sources = lights.map((light) => light.clone())
  pass.add(column, ...sources)
  return (renderer: T.WebGLRenderer, camera: T.Camera) => {
    for (let i = 0; i < sources.length; i++) {
      const a = sources[i],
        b = lights[i]
      a.position.copy(b.position)
      a.color.copy(b.color)
      a.intensity = b.intensity
    }
    renderer.render(pass, camera)
  }
}

// A software implementation may spend longer shading the rivets than flying
// the beam. Keep the stationary steel's color AND depth on the GPU. The live
// meshes use the very same perspective camera, viewport and depth test. Any
// camera movement or switch to the cloud immediately invalidates the cache.
export function staticDepth(renderer: T.WebGLRenderer, world: T.Scene, camera: T.Camera) {
  const gl = renderer.getContext() as WebGL2RenderingContext
  const size = new T.Vector2()
  const cache = new T.WebGLRenderTarget(1, 1, { colorSpace: T.SRGBColorSpace })
  const target = cache.clone()
  // Present via Three's sRGB output transform. Blitting an sRGB texture
  // straight into a linear WebGL canvas darkens the grid and the lettering.
  const screen = new T.Scene(),
    ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
  const copy = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.MeshBasicMaterial({
      map: target.texture,
      depthWrite: false,
      depthTest: false,
      toneMapped: false,
    }),
  )
  copy.frustumCulled = false
  screen.add(copy)
  const roots = world.children.filter((o) =>
    ['Paramak steelwork', 'Survey points'].includes(o.name),
  )
  const lamps = world.children.filter((o): o is T.PointLight => o instanceof T.PointLight)
  const beams = lamps.slice(0, 2)
  let original: WebGLFramebuffer | null = null,
    previous: string | undefined,
    canvas: WebGLFramebuffer | null = null,
    reflections: ReturnType<typeof beamReflections> = null
  const F = gl.FRAMEBUFFER
  function transfer(a: WebGLFramebuffer | null, b: WebGLFramebuffer | null, mask: number) {
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, a)
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, b)
    gl.blitFramebuffer(0, 0, size.x, size.y, 0, 0, size.x, size.y, mask, gl.NEAREST)
    gl.bindFramebuffer(F, b)
  }
  function frame() {
    renderer.getDrawingBufferSize(size)
    if (cache.width !== size.x || cache.height !== size.y) {
      original = null
      canvas = null
    }
    cache.setSize(size.x, size.y)
    target.setSize(size.x, size.y)
    const key = [
      world.userData.exposure,
      size.x,
      size.y,
      ...camera.matrixWorld.elements,
      ...camera.projectionMatrix.elements,
      ...roots.map((o) => o.visible),
    ].join(',')
    if (key !== previous) {
      const others = world.children.filter(
        (o) =>
          o.visible && !(o instanceof T.Light) && o.name !== 'Static lights' && !roots.includes(o),
      )
      const intensity = lamps.map((m) => m.intensity)
      beams.forEach((m) => (m.intensity = 0))
      for (const o of others) o.visible = false
      renderer.setRenderTarget(cache)
      renderer.render(world, camera)
      original ??= gl.getParameter(gl.FRAMEBUFFER_BINDING)
      for (const o of others) o.visible = true
      lamps.forEach((m, i) => (m.intensity = intensity[i]))
      previous = key
    }
    renderer.setRenderTarget(target)
    canvas ??= gl.getParameter(gl.FRAMEBUFFER_BINDING)
    transfer(original, canvas, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    const bg = world.background
    const live = roots.filter((m) => m.visible)
    for (const m of live) m.visible = false
    renderer.autoClear = false
    if (live.some((m) => m.name === 'Paramak steelwork') && beams.some((l) => l.intensity > 0)) {
      reflections ??= beamReflections(world, beams)
      reflections?.(renderer, camera)
    }
    world.background = null
    renderer.render(world, camera)
    for (const m of live) m.visible = true
    renderer.autoClear = true
    world.background = bg
    renderer.setRenderTarget(null)
    renderer.render(screen, ortho)
  }
  return frame
}
