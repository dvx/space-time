import * as T from 'three'
import { assetBatch } from '@render/loading'
import { createKeplerWorld } from '@render/kepler'
import type { WorkbenchTextures } from '../synth/workbench'
import { createCollisions } from './collisions'
import { createInterior } from './interior'

const cameraMotion = 0.5
const cabinRoll = T.MathUtils.degToRad(10)
const ringRoll = T.MathUtils.degToRad(-5)

// The panes look across two very different scales. A separate projection
// keeps the rails and distant stars clear of the cabin's near depth buffer.
export async function createQuarters(
  renderer: T.WebGLRenderer,
  fx: WorkbenchTextures,
  stage: (label: string) => Promise<void>,
) {
  const { manager, loaded } = assetBatch()
  const eye = new T.PerspectiveCamera(34, 16 / 9, 0.02, 120)
  const outside = createKeplerWorld(fx, fx.steel, manager, eye, {
    orientation: new T.Euler(),
    bandOffset: new T.Vector3(0, -12.5, -70),
    starDensity: 3,
  })
  const { sun, sky, fill, rim, track, geometry } = outside
  const { labAngle, labWindow } = geometry
  // Mount the eye on the inside wall, looking radially inward at Kepler.
  outside.world.rotation.y = labAngle - Math.PI / 2
  track.localToWorld(eye.position.copy(labWindow))
  const radial = eye.position.clone().normalize()
  sun.color.setHex(0xd0edff)
  sun.position.set(-4, 3.8, -1.8)
  sun.intensity = 8
  sun.shadow.needsUpdate = true
  rim.uniforms.sunDirection.value.copy(sun.position).normalize()
  sky.intensity = 0.26
  fill.intensity = 3.2

  const room = createInterior(manager, renderer)
  await Promise.all([loaded, document.fonts.load('800 20px Shippori')])

  let time = 0
  const cursor = new T.Vector2()
  const pointer = new T.Vector2()
  const collisions = createCollisions(outside, room, eye)

  await stage('Preparing Quarters lighting')
  await room.bakeLighting()
  await stage('Preparing Quarters reflections')
  outside.prepareSky(renderer)
  await withLighting(() =>
    Promise.all([renderer.compileAsync(outside.scene, eye), room.compileReflection()]),
  )
  await stage('Compiling Quarters shaders')
  await withLighting(() => {
    renderer.toneMapping = T.ACESFilmicToneMapping
    return renderer.compileAsync(room.scene, room.camera)
  })

  // Exercise the full glass, shadow and steam passes without advancing the room clock.
  const { width, height } = renderer.getSize(new T.Vector2())
  draw(width, height, { x: -1, y: -1 }, 0)

  function draw(width: number, height: number, mouse: T.Vector2Like, dt: number) {
    time += dt
    const { flash, shake: impulse } = collisions.advance(dt)
    const shake = cameraMotion * impulse
    const over = mouse.x >= 0 && mouse.y >= 0
    pointer.set((2 * mouse.x) / width - 1, 1 - (2 * mouse.y) / height)
    cursor.x = T.MathUtils.damp(cursor.x, over ? cameraMotion * pointer.x : 0, 3, dt)
    cursor.y = T.MathUtils.damp(cursor.y, over ? cameraMotion * pointer.y : 0, 3, dt)
    const aspect = width / height
    if (eye.aspect !== aspect) {
      for (const camera of [eye, room.camera]) {
        camera.aspect = aspect
        camera.updateProjectionMatrix()
      }
    }
    // Roll around the sightline to Kepler so the planet stays centered
    // in the glass display when the ring and cabin have different tilts.
    const roll = cabinRoll + 0.0017 * shake
    eye.rotation.set(
      -0.163 + cursor.y * 0.005 + shake * 0.002,
      0.061 + cursor.x * 0.011,
      roll,
      'YXZ',
    )
    eye.rotateOnWorldAxis(radial, ringRoll - cabinRoll)
    eye.updateMatrixWorld()
    outside.animate(time, dt, 0.62)
    outside.workOnCage(time)
    room.update({ time, dt, cursor, pointer: over ? pointer : undefined, roll, shake, flash })
    collisions.illuminate(aspect)
    withLighting(render)
  }

  function render() {
    renderer.render(outside.scene, eye)
    renderer.autoClear = false
    renderer.clearDepth()
    renderer.toneMapping = T.ACESFilmicToneMapping
    renderer.render(room.scene, room.camera)
  }

  // compileAsync captures the render settings on submission. Restore them before yielding.
  function withLighting<Result>(submit: () => Result) {
    const { autoClear, toneMapping } = renderer
    const { enabled, type } = renderer.shadowMap
    try {
      renderer.shadowMap.enabled = true
      renderer.shadowMap.type = T.PCFSoftShadowMap
      return submit()
    } finally {
      renderer.autoClear = autoClear
      renderer.toneMapping = toneMapping
      renderer.shadowMap.enabled = enabled
      renderer.shadowMap.type = type
    }
  }

  function dispose() {
    room.dispose()
    outside.dispose()
  }
  return { draw, dispose }
}
