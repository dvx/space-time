import * as T from 'three'
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js'
import aperture from './shaders/wormhole.glsl?raw'

// Warp the detector's own image so its beams and readout bands can fall into
// the opening from any camera angle. Keep the same lens behind the sample
// while the inspection camera approaches and retreats.
export function wormhole(destination: string) {
  const image = new T.WebGLRenderTarget(1, 1, { colorSpace: T.SRGBColorSpace, samples: 2 })
  const size = new T.Vector2()
  const uniforms = {
    detector: { value: image.texture },
    center: { value: new T.Vector2() },
    aspect: { value: 1 },
    radius: { value: 0 },
    destination: { value: new T.Color(destination) },
    highlight: { value: 0 },
    collapse: { value: 0 },
    zoom: { value: 0 },
    opacity: { value: 1 },
    time: { value: 0 },
    rayAngle: { value: 0 },
  }
  const material = new T.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    transparent: true,
    // BOOM's impact is additive over the chamber. The shutter darkens only
    // the layer behind it, never the light already emitted by the detector.
    premultipliedAlpha: true,
    vertexShader: `
      varying vec2 st;
      void main() {
        st = uv;
        gl_Position = vec4(position.xy, 0., 1.);
      }`,
    fragmentShader: aperture,
  })
  const pass = new FullScreenQuad(material)
  const radius = 0.013
  const cameraAngle = new T.Euler()
  function place(h: number, opening: number, opacity: number, hover: boolean) {
    uniforms.radius.value = radius * opening
    uniforms.opacity.value = opacity
    uniforms.highlight.value = hover ? 1 : 0
    return uniforms.radius.value * h * 1.95
  }
  function draw(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.Camera, zoom = 0, collapse = 0) {
    const projection = camera.projectionMatrix.elements
    uniforms.center.value.set(0.5 - projection[8] / 2, 0.5 - projection[9] / 2)
    uniforms.aspect.value = projection[5] / projection[0]
    uniforms.zoom.value = zoom
    uniforms.time.value = performance.now() * 0.001
    uniforms.rayAngle.value = cameraAngle.setFromQuaternion(camera.quaternion, 'YXZ').y
    renderer.getDrawingBufferSize(size)
    image.setSize(size.x, size.y)
    uniforms.collapse.value = collapse
    const output = renderer.getRenderTarget()
    const autoClear = renderer.autoClear
    renderer.autoClear = true
    renderer.setRenderTarget(image)
    renderer.render(scene, camera)
    renderer.autoClear = autoClear
    renderer.setRenderTarget(output)
    pass.render(renderer)
  }
  function dispose() {
    image.dispose()
    material.dispose()
    pass.dispose()
  }
  return { place, draw, dispose }
}
