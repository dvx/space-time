import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { ConvolutionShader } from 'three/addons/shaders/ConvolutionShader.js'
import { CopyShader } from 'three/addons/shaders/CopyShader.js'
import sweep from './shaders/flyby.glsl?raw'

// The camera tracks the hull, so the foreground station moves much faster
// across the lens than Kepler does. Reproject the current depth buffer to
// find that motion without drawing the scene repeatedly for each exposure.
export function flybyBlur(maxContacts: number) {
  const frame = new T.WebGLRenderTarget(1, 1, {
    colorSpace: T.SRGBColorSpace,
    depthTexture: new T.DepthTexture(1, 1),
    samples: 2,
  })
  const size = new T.Vector2()
  const previous = new T.Matrix4()
  const contacts = Array.from({ length: maxContacts }, () => new T.Vector3())
  const uniforms = {
    contacts: { value: contacts },
    contactCount: { value: 0 },
    tDiffuse: { value: frame.texture },
    depthMap: { value: frame.depthTexture },
    inverseProjection: { value: new T.Matrix4() },
    previousClip: { value: new T.Matrix4() },
    shipCenter: { value: new T.Vector3() },
    shipScale: { value: 1 },
    exposure: { value: 0 },
    weights: { value: ConvolutionShader.buildKernel(2.2) },
  }
  const material = new T.ShaderMaterial({
    uniforms,
    defines: { TAPS: uniforms.weights.value.length, MAX_CONTACTS: maxContacts },
    depthWrite: false,
    depthTest: false,
    toneMapped: false,
    vertexShader: CopyShader.vertexShader,
    fragmentShader: sweep,
  })
  const quad = new FullScreenQuad(material)
  function clearContacts() {
    uniforms.contactCount.value = 0
  }
  function arcContact(point: T.Vector3, power: number) {
    if (Math.abs(point.z) > 1 || Math.abs(point.x) > 1 || Math.abs(point.y) > 1) return
    contacts[uniforms.contactCount.value++].set(0.5 + point.x * 0.5, 0.5 + point.y * 0.5, power)
  }
  let ready = false
  function reset() {
    ready = false
    previous.identity()
    clearContacts()
  }
  function target(renderer: T.WebGLRenderer) {
    renderer.getDrawingBufferSize(size)
    frame.setSize(size.x, size.y)
    return frame
  }
  function draw(
    renderer: T.WebGLRenderer,
    scene: T.Scene,
    camera: T.PerspectiveCamera,
    ship: T.Object3D,
    dt: number,
    skim: number,
  ) {
    const output = renderer.getRenderTarget()
    try {
      renderer.setRenderTarget(target(renderer))
      renderer.render(scene, camera)
    } finally {
      renderer.setRenderTarget(output)
    }
    uniforms.inverseProjection.value.copy(camera.projectionMatrixInverse)
    uniforms.previousClip.value.multiplyMatrices(previous, camera.matrixWorld)
    uniforms.shipScale.value = ship.scale.x
    uniforms.shipCenter.value.copy(ship.position).applyMatrix4(camera.matrixWorldInverse)
    // Open the shutter as the glass passes below us. Exposure is measured
    // in seconds so the pass reads the same at different refresh rates.
    const shutter = T.MathUtils.lerp(0.011, 0.055, skim)
    uniforms.exposure.value = ready && dt > 0 ? shutter / dt : 0
    previous.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    ready = true
    quad.render(renderer)
  }
  function dispose() {
    frame.dispose()
    material.dispose()
    quad.dispose()
  }
  return { target, draw, reset, dispose, clearContacts, arcContact }
}
