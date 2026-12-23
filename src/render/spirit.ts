import * as T from 'three'
import { GPUComputationRenderer } from 'three/addons/misc/GPUComputationRenderer.js'
import { glow, orbitHighlight, orbitTint } from './plasma'
import { fragmentShader, simulationShader, vertexShader } from './spirit-material'

const still = matchMedia('(prefers-reduced-motion: reduce)')
const side = 128
const fields = new WeakMap<T.WebGLRenderer, ReturnType<typeof simulation>>()

// The Spirit's 16k preset. Share one position field across all forks in a run.
function simulation(renderer: T.WebGLRenderer) {
  const gpu = new GPUComputationRenderer(side, side, renderer)
  const seed = gpu.createTexture()
  const positions = seed.image.data as Float32Array
  for (let i = 0; i < positions.length; i += 4) {
    const r = (0.5 + Math.random() * 0.5) * 50
    const phi = (Math.random() - 0.5) * Math.PI
    const theta = Math.random() * Math.PI * 2
    positions[i] = r * Math.cos(theta) * Math.cos(phi)
    positions[i + 1] = r * Math.sin(phi)
    positions[i + 2] = r * Math.sin(theta) * Math.cos(phi)
    positions[i + 3] = Math.random()
  }
  const variable = gpu.addVariable('texturePosition', simulationShader, seed)
  gpu.setVariableDependencies(variable, [variable])
  const inputs = {
    textureDefaultPosition: { value: seed },
    time: { value: 0 },
    speed: { value: 1 },
    dieSpeed: { value: 0.015 },
    radius: { value: 0.48 },
    curlSize: { value: 0.02 },
    attraction: { value: 1 },
    followPosition: { value: new T.Vector3() },
  }
  variable.material.uniforms = inputs
  const animated = renderer.extensions.has('EXT_color_buffer_float') && !gpu.init()
  const target = new T.Vector3()
  let frame = -1
  let last = 0
  let flip = 0
  function step() {
    if (!animated) return seed
    if (frame !== renderer.info.render.frame && !still.matches) {
      const now = performance.now()
      const dt = last ? Math.min((now - last) * 0.001, 0.05) : 1 / 60
      last = now
      inputs.time.value += dt
      const t = inputs.time.value
      inputs.speed.value = dt * 60
      inputs.dieSpeed.value = 0.015 * inputs.speed.value
      // Keep the original autonomous orbit local to the particle.
      target.set(Math.cos(t) * 10, Math.cos(t * 4) * 3, Math.sin(t * 2) * 10)
      inputs.followPosition.value.lerp(target, 0.2)
      gpu.compute()
      flip = 1 - flip
      frame = renderer.info.render.frame
    }
    return gpu.getCurrentRenderTarget(variable).texture
  }
  function dispose() {
    fields.delete(renderer)
    variable.material.dispose()
    gpu.dispose()
  }
  return {
    step,
    dispose,
    users: 0,
    get flip() {
      return flip
    },
  }
}

export function spirit(aura: T.Texture, compact = false) {
  const root = Object.assign(new T.Group(), { synthHover: false })
  const geometry = new T.InstancedBufferGeometry()
  const x = Math.sqrt(3) * 0.5
  geometry.setAttribute(
    'position',
    new T.Float32BufferAttribute([-x, -0.5, 0, x, -0.5, 0, 0, 1, 0], 3),
  )
  geometry.instanceCount = compact ? 4096 : side * side
  geometry.boundingSphere = new T.Sphere(new T.Vector3(), 0.65)
  const uniforms = {
    texturePosition: { value: null as T.Texture | null },
    height: { value: 1 },
    flipRatio: { value: 0 },
    aura: { value: aura },
    grainScale: { value: compact ? 3.4 : 1 },
    synth: { value: new T.Vector2() },
    tint: { value: orbitTint },
    highlight: { value: orbitHighlight },
  }
  const material = new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    ...glow,
    depthTest: false,
  })
  const cloud = new T.Mesh(geometry, material)
  root.add(cloud)
  root.renderOrder = cloud.renderOrder = 8
  cloud.rotation.set(0, Math.random() * Math.PI, Math.random() * Math.PI * 2)
  const view = new T.Vector4()
  let field: ReturnType<typeof simulation> | undefined
  let last = 0
  cloud.onBeforeRender = (renderer) => {
    if (!field) {
      field = fields.get(renderer) ?? simulation(renderer)
      fields.set(renderer, field)
      field.users++
    }
    uniforms.height.value = renderer.getCurrentViewport(view).w
    uniforms.texturePosition.value = field.step()
    uniforms.flipRatio.value = field.flip
    // The simulation is shared by every branch. Only this cloud gathers.
    const synth = uniforms.synth.value
    if (root.synthHover || synth.x > 0) {
      const now = performance.now() * 0.001
      const dt = Math.min(now - last, 0.05)
      synth.x = T.MathUtils.clamp(synth.x + dt * (root.synthHover ? 3.2 : -4.2), 0, 1)
      synth.y = now
      last = now
    }
  }
  material.addEventListener('dispose', () => {
    if (field && --field.users === 0) field.dispose()
    field = undefined
  })
  return root
}
