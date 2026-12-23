import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { getFresnelMat } from './getFresnelMat'
import { emission, glow } from './plasma'
import type { Textures } from './orbits'

// Project the same planet into the space beside the letter, then let it drift
// inwards when the type disappears. Coordinates are in the 1920 × 1080 frame.
const views = {
  offer: new T.Vector3(636, -230, 2.18),
  beam: new T.Vector3(516, -154, 3.38),
  planet: new T.Vector3(435, 0, 5.12),
  flight: new T.Vector3(210, -30, 5.65),
}
export type KeplerView = keyof typeof views

export function kepler(fx: Textures, steelMap: T.Texture | undefined, ready: () => void) {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(35, 1, 0.005, 120)
  let disposed = false
  const manager = new T.LoadingManager(() => {
    if (!disposed) ready()
  })
  const loader = new T.TextureLoader(manager).setPath('/assets/kepler/')
  const terrain = loader.load('2k_mercury.jpg')
  const weather = loader.load('2k_earth_clouds.jpg')
  const sky = loader.load('2k_stars_milky_way.jpg')
  sky.colorSpace = terrain.colorSpace = T.SRGBColorSpace
  const stars = new T.Mesh(
    new T.SphereGeometry(80, 64, 32),
    new T.MeshBasicMaterial({ map: sky, side: T.BackSide }),
  )
  stars.rotation.set(0.3, 1.5, 0.5)
  scene.add(stars, new T.HemisphereLight(0xa6c5ff, 0x354f65, 0.21))
  const sun = new T.DirectionalLight(0xdcfaff, 4.1)
  sun.position.set(3, 3.5, 1.25)
  scene.add(sun)

  const world = new T.Group()
  world.rotation.set(0.245, 0, 0.31, 'ZXY')
  scene.add(world)
  const globe = new T.SphereGeometry(1, 160, 96)
  const ground = new T.Mesh(
    globe,
    new T.MeshPhongMaterial({
      color: 0x6298b1,
      map: terrain,
      bumpMap: terrain,
      bumpScale: 0.007,
      shininess: 6,
    }),
  )
  const clouds = new T.Mesh(
    globe,
    new T.MeshLambertMaterial({
      color: 0xb9e6f3,
      alphaMap: weather,
      transparent: true,
      depthWrite: false,
      opacity: 0.85,
    }),
  )
  clouds.scale.setScalar(1.005)
  const rim = getFresnelMat({ rimHex: 0x70d9ff })
  rim.depthWrite = false
  rim.uniforms.fresnelBias.value = 0.025
  rim.uniforms.fresnelPower.value = 2.8
  const air = new T.Mesh(globe, rim)
  air.scale.setScalar(1.011)
  air.renderOrder = 1
  world.add(ground, clouds, air)

  // The outer rails, steel housings and moving beam share the equator.
  const radius = 1.045
  const steel = steelMap?.clone()
  steel?.repeat.set(152, 1)
  const housing = new T.MeshPhongMaterial({ map: steel, color: 0x9cadbd, shininess: 24 })
  const amber = new T.MeshBasicMaterial({ color: 0xff933f })
  const track = new T.Group()
  track.rotation.x = Math.PI / 2
  world.add(track)
  function rail(r: number, thickness: number, material: T.Material) {
    const hoop = new T.Mesh(new T.TorusGeometry(r, thickness, 8, 384), material)
    track.add(hoop)
    return hoop
  }
  rail(radius, 0.01, housing)
  rail(radius + 0.011, 0.0025, amber)
  rail(radius + 0.012, 0.012, new T.MeshBasicMaterial({ ...glow, color: 0xff6822, opacity: 0.18 }))
  for (const sign of [-1, 1]) {
    rail(radius, 0.0035, housing).position.z = sign * 0.012
    rail(radius, 0.0009, amber).position.z = sign * 0.016
  }
  const unit = new T.Object3D()
  const stations = new T.InstancedMesh(new T.BoxGeometry(0.032, 0.023, 0.035), housing, 144)
  const lamps = new T.InstancedMesh(new T.BoxGeometry(0.033, 0.0015, 0.036), amber, stations.count)
  for (let i = 0; i < stations.count; i++) {
    unit.rotation.z = (i * 2 * Math.PI) / stations.count
    unit.position.set(radius, 0, 0).applyQuaternion(unit.quaternion)
    if (i % 12 === 0) unit.scale.set(1.3, 1.65, 1.32)
    else if (i % 3 === 0) unit.scale.set(1, 0.72, 1.06)
    else unit.scale.set(0.87, 0.28, 0.95)
    unit.updateMatrix()
    stations.setMatrixAt(i, unit.matrix)
    lamps.setMatrixAt(i, unit.matrix)
  }
  track.add(stations, lamps)
  const beam = emission(track, fx, 0xff7722, 0.019).body

  const ship = new T.Group()
  const destination = new T.Vector3(0.17, -0.18, 0.95)
  const departure = new T.Vector3(-0.68, -0.26, 5.36)
  ship.position.copy(departure)
  ship.lookAt(destination)
  ship.rotateZ(0.2)
  ship.scale.setScalar(0.023)
  ship.visible = false
  scene.add(ship)
  new GLTFLoader(manager).load('/assets/kepler/Insurgent.glb', ({ scene: hull }) => {
    if (disposed) return release(hull)
    ship.add(hull)
    for (const side of [-1, 1]) {
      const jet = emission(ship, fx, 0x52cfff, 0.65)
      jet.body.position.set(side * 1.18, 0.27, -3.26)
    }
  })

  // Only the intro owns these meshes. The sprite textures belong to the game.
  function release(root: T.Object3D) {
    root.traverse((part) => {
      if (part instanceof T.InstancedMesh) part.dispose()
      if (part instanceof T.Mesh) {
        part.geometry.dispose()
        if (part.material instanceof T.MeshStandardMaterial) part.material.map?.dispose()
      }
      if (part instanceof T.Mesh || part instanceof T.Sprite) part.material.dispose()
    })
  }
  const framing = new T.Vector3(732, -437, 1.64)
  let last = 0
  function draw(
    renderer: T.WebGLRenderer,
    w: number,
    h: number,
    now: number,
    view: KeplerView,
    flight: number,
  ) {
    const dt = last ? Math.min((now - last) / 1000, 0.2) : 0
    last = now
    const scale = Math.min(w / 1920, h / 1080)
    framing.lerp(views[view], T.MathUtils.damp(0, 1, view === 'offer' ? 0.5 : 1.35, dt))
    camera.position.z = framing.z
    camera.setViewOffset(w, h, -framing.x * scale, -framing.y * scale, w, h)
    ground.rotation.y += dt * 0.014
    clouds.rotation.y += dt * 0.019
    track.rotation.z += dt * 0.014
    const theta = now * 0.00037
    beam.position.set(Math.cos(theta) * (radius + 0.021), Math.sin(theta) * (radius + 0.021), 0)
    ship.visible = view === 'flight'
    if (ship.visible) ship.position.lerpVectors(departure, destination, flight * 0.67)
    renderer.render(scene, camera)
  }
  function dispose() {
    disposed = true
    release(scene)
    for (const map of [sky, terrain, weather, steel]) map?.dispose()
  }
  return { draw, dispose }
}
