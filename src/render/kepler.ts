import * as T from 'three'
import { Stars } from '@pmndrs/vanilla'
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { getFresnelMat } from './getFresnelMat'
import { emission, glow, mist } from './plasma'
import type { Textures } from './orbits'

const stops = { offer: 0, beam: 0.24, planet: 1, flight: 1 }
export type KeplerView = keyof typeof stops

// One pullback across the three pages. Interpolate distance logarithmically
// so the foreground rail doesn't rush past in the first few frames.
const radius = 1.045
// One globe radius is one scene unit. The Moon is about 60 Earth radii away.
const ringScale = 15 / radius
const close = new T.Vector3(905, 766, 2.18)
const orbitAngle = T.MathUtils.degToRad(27)
const wide = new T.Vector3(404, 0, 4.05 * ringScale)
const arrival = new T.Vector3(56, -30, 3.825 * ringScale)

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
  terrain.colorSpace = T.SRGBColorSpace
  scene.background = new T.Color(0x02060d)
  // Offset the shader's pulse across layers so the sky doesn't blink in unison.
  const stars = [1, 1.45, 2.5].map((factor, i) => {
    const field = new Stars({
      radius: 44,
      depth: 10,
      count: [19000, 8500, 1600][i],
      factor,
      fade: true,
      saturation: 0.12,
    })
    scene.add(field)
    return field
  })
  const sky = new T.HemisphereLight(0xa6c5ff, 0x354f65, 0.21)
  scene.add(sky)
  const sun = new T.DirectionalLight(0xdcfaff, 4.1)
  const daylight = new T.Vector3(2.6, 3.2, 2.7)
  // Frame the sun just above the apparent edge of the unit sphere on slide 4.
  const limb = 1 / Math.sqrt(close.z ** 2 - 1)
  const horizon = new T.Vector3(-2, 4, 0).normalize()
  const tilt = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), orbitAngle)
  const sunrise = horizon
    .clone()
    .multiplyScalar(limb + 0.03)
    .setZ(-1)
    .applyQuaternion(tilt)
  // Let the upper atmosphere catch the light while the surface is still dark.
  const dawn = horizon.multiplyScalar(0.76).setZ(-1).applyQuaternion(tilt)
  const flare = emission(scene, fx, 0xffac5d, 0.48).body
  const projectedSun = new T.Vector3()
  const streak = mist(flare, fx.aura, 0xffe4b7, 3, 1)
  streak.scale.y = 0.032
  const glare = flare.children.map((sprite) => {
    sprite.renderOrder = 2
    const material = (sprite as T.Sprite).material
    material.depthTest = false
    return { material, opacity: material.opacity }
  })
  sun.castShadow = true
  sun.shadow.camera = new T.OrthographicCamera(-1.1, 1.1, 1.1, -1.1, 0.5, 10)
  sun.shadow.radius = 4
  sun.shadow.autoUpdate = false
  scene.add(sun)

  const world = new T.Group()
  world.rotation.set(-0.31, 0, 0.29, 'ZXY')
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
  ground.castShadow = true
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
  const steel = steelMap?.clone()
  steel?.repeat.set(152, 1)
  const studio = new RGBELoader(manager).load('/assets/studio_small_08_1k.hdr')
  studio.mapping = T.EquirectangularReflectionMapping
  const housing = new T.MeshStandardMaterial({
    map: steel,
    color: 0xb5c8dd,
    metalness: 0.95,
    roughness: 0.38,
    envMap: studio,
    envMapIntensity: 0.009,
  })
  const amber = new T.MeshBasicMaterial({ color: 0xffaa59 })
  const track = new T.Group()
  track.rotation.x = Math.PI / 2
  track.scale.setScalar(ringScale)
  world.add(track)
  function rail(r: number, thickness: number, material: T.Material) {
    const hoop = new T.Mesh(new T.TorusGeometry(r, thickness, 24, 512), material)
    track.add(hoop)
    return hoop
  }
  const tube = 0.0055
  rail(radius, tube, housing).receiveShadow = true
  rail(radius + tube, 0.0009, amber)
  rail(radius + tube, 0.002, new T.MeshBasicMaterial({ ...glow, color: 0xff6822, opacity: 0.14 }))
  for (const sign of [-1, 1]) {
    rail(radius, 0.00065, amber).position.z = sign * tube
  }
  const unit = new T.Object3D()
  const stations = new T.InstancedMesh(
    new T.CylinderGeometry(0.006, 0.006, 0.005, 16),
    housing,
    144,
  )
  stations.receiveShadow = true
  const lamps = new T.InstancedMesh(new T.BoxGeometry(0.002, 0.003, 0.013), amber, stations.count)
  for (let i = 0; i < stations.count; i++) {
    unit.rotation.z = (i * 2 * Math.PI) / stations.count
    unit.position.set(radius, 0, 0).applyQuaternion(unit.quaternion)
    unit.scale.setScalar(i % 12 === 0 ? 1.14 : 1)
    unit.updateMatrix()
    stations.setMatrixAt(i, unit.matrix)
    lamps.setMatrixAt(i, unit.matrix)
  }
  track.add(stations, lamps)
  const shell = new T.MeshStandardMaterial({ color: 0x8599aa, metalness: 0.49, roughness: 0.52 })
  const cells = new T.MeshStandardMaterial({ color: 0x41678d, emissive: 0x09182c, metalness: 0.3 })

  // Leave open space between the collider and the array belt.
  // Each bay spans six collars. The belt widens and narrows at the struts.
  const bayRows = [4, 4, 3, 3, 4, 5, 5, 5, 5, 5, 4, 4, 4, 4, 3, 2, 2, 2, 3, 4, 4, 4, 4, 4]
  const pitch = 0.009
  const outerRadius = radius - 0.044
  const sector = (2 * Math.PI) / stations.count
  const stride = stations.count / bayRows.length
  const supports = new T.InstancedMesh(
    new T.BoxGeometry(radius - outerRadius, 0.004, 0.004),
    shell,
    bayRows.length,
  )
  const panelCount = bayRows.reduce((sum, rows) => sum + rows * stride, 0)
  const panels = new T.InstancedMesh(new T.BoxGeometry(), cells, panelCount)
  supports.receiveShadow = panels.receiveShadow = true
  unit.scale.setScalar(1)
  for (let i = 0; i < supports.count; i++) {
    unit.rotation.z = i * stride * sector
    unit.position.set((radius + outerRadius) / 2, 0, 0).applyQuaternion(unit.quaternion)
    unit.updateMatrix()
    supports.setMatrixAt(i, unit.matrix)
  }
  let panelIndex = 0
  for (let i = 0; i < stations.count; i++) {
    const rows = bayRows[Math.floor(i / stride)]
    unit.rotation.z = (i + 0.5) * sector
    for (let row = 0; row < rows; row++) {
      const r = outerRadius - (row + 0.5) * pitch
      unit.position.set(r, 0, 0).applyQuaternion(unit.quaternion)
      unit.scale.set(pitch - 0.0007, (r - pitch / 2) * sector - 0.005, 0.0015)
      unit.updateMatrix()
      panels.setMatrixAt(panelIndex++, unit.matrix)
    }
  }
  track.add(supports, panels)
  rail(outerRadius, 0.0015, shell).receiveShadow = true

  // The two far-side labs share a courier route.
  const lab = new T.Group()
  lab.scale.setScalar(0.4)
  lab.position.set(radius + 0.024, 0, 0.006)
  const hub = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 0.043, 12), shell)
  lab.add(hub)
  lab.add(new T.Mesh(new T.CylinderGeometry(0.009, 0.009, 0.009, 12), housing))
  lab.add(new T.Mesh(new T.BoxGeometry(0.0025, 0.196, 0.0025), shell))
  for (const side of [-1, 1]) {
    const brace = new T.Mesh(new T.BoxGeometry(0.052, 0.0035, 0.004), shell)
    brace.position.set(-0.029, side * 0.009, 0)
    brace.rotation.z = -side * 0.19
    lab.add(brace)
    const band = new T.Mesh(new T.CylinderGeometry(0.0085, 0.0085, 0.002, 12), amber)
    band.position.y = side * 0.018
    lab.add(band)
    for (const offset of [0.046, 0.083]) {
      const panel = new T.Mesh(new T.BoxGeometry(0.024, 0.031, 0.001), cells)
      panel.position.y = side * offset
      panel.rotation.y = -0.55
      lab.add(panel)
    }
  }
  lab.traverse((part) => {
    part.receiveShadow = true
  })

  // Navigation lights mark the larger collars.
  const spacing = Math.PI / 6
  const beacons = Array.from({ length: 12 }, (_, i) => {
    const dock = new T.Group()
    dock.rotation.z = i * spacing
    track.add(dock)
    if (i === 3 || i === 9 || i === 10) {
      const station = lab.clone()
      if (i === 10) {
        const mast = new T.Mesh(new T.CylinderGeometry(0.0015, 0.0025, 0.083, 8), shell)
        mast.rotation.z = Math.PI / 2
        mast.position.x = 0.047
        station.add(mast)
        const tip = new T.Mesh(new T.BoxGeometry(0.005, 0.008, 0.005), amber)
        tip.position.x = 0.089
        station.add(tip)
      }
      dock.add(station)
    }
    const light = mist(dock, fx.aura, new T.Color(0x85eaff), 0.108, 0.8)
    light.position.set(radius + 0.013, 0, 0.006)
    const core = mist(dock, fx.aura, new T.Color(0xffffff), 0.034, 1)
    core.position.copy(light.position)
    return { light, core }
  })

  // Shuttle noses point along local +Y.
  const shuttle = new T.Group()
  const hull = new T.Mesh(
    new T.OctahedronGeometry(1),
    new T.MeshStandardMaterial({
      color: 0x7890a3,
      emissive: 0x17232e,
      metalness: 0.78,
      roughness: 0.32,
      envMap: studio,
      envMapIntensity: 0.15,
      flatShading: true,
    }),
  )
  hull.scale.set(0.011, 0.026, 0.008)
  shuttle.add(hull)
  const engine = new T.Mesh(
    new T.BoxGeometry(0.011, 0.005, 0.006),
    new T.MeshBasicMaterial({ color: 0x94dfff }),
  )
  engine.position.y = -0.016
  shuttle.add(engine)
  mist(shuttle, fx.aura, new T.Color(0x59ccff), 0.046, 0.7).position.y = -0.021
  let traffic = 0
  function route(fly: (craft: T.Group, time: number) => void, parent = track) {
    const craft = shuttle.clone()
    parent.add(craft)
    return { craft, fly }
  }

  // Stop at the far end, turn while docked, then make the return trip.
  function localTrip(outbound: number, wait: number, inbound: number, rest: number, phase: number) {
    const depart = outbound + wait
    const home = depart + inbound
    return (time: number) => {
      const t = (time + phase) % (home + rest)
      const progress =
        T.MathUtils.smoothstep(t, 0, outbound) - T.MathUtils.smoothstep(t, depart, home)
      const turn =
        T.MathUtils.smootherstep(t, outbound, depart) +
        T.MathUtils.smootherstep(t, home, home + rest)
      return { progress, turn: turn * Math.PI }
    }
  }

  function maintenance(strut: number, seconds: number, inspection: number, phase: number) {
    const inbound = seconds * 0.78
    const home = seconds + inspection + inbound
    const cycle = home + 3.6
    const trip = localTrip(seconds, inspection, inbound, cycle - home, 0)
    return route((craft, time) => {
      const t = (time + phase) % cycle
      const { progress, turn } = trip(t)
      // Coast along the underside of the rail to the next strut.
      const transfer = T.MathUtils.smoothstep(t, home + 0.45, cycle - 0.45)
      const bay = strut + Math.floor((time + phase) / cycle) + transfer
      const angle = bay * stride * sector
      const r = T.MathUtils.lerp(radius - tube, outerRadius, progress)
      craft.position.set(r * Math.cos(angle), r * Math.sin(angle), 0.012)
      const steer =
        T.MathUtils.smootherstep(t, home, home + 0.45) +
        T.MathUtils.smootherstep(t, cycle - 0.45, cycle)
      craft.rotation.z = angle + Math.PI / 2 + (t < home ? turn : Math.PI + steer * Math.PI / 2)
    })
  }

  function patrol(start: number, speed: number, clearance: number, tilt: number) {
    // Incline the whole orbit so the nose follows the climb through the ring plane.
    const plane = new T.Group()
    plane.rotation.x = tilt
    track.add(plane)
    return route((craft, time) => {
      const angle = start * spacing + speed * time + 0.09 * Math.sin(time * 0.62 + start)
      const r = radius + clearance + 0.025 * Math.sin(angle * 3)
      craft.position.set(r * Math.cos(angle), r * Math.sin(angle), 0)
      craft.rotation.z = angle + (speed < 0 ? Math.PI : 0)
    }, plane)
  }

  const courier = localTrip(3.2, 2.4, 4.1, 1.3, 0.7)
  const shuttles = [
    maintenance(1, 3.1, 2.8, 0.3),
    maintenance(6, 4.2, 1.9, 5.2),
    maintenance(13, 3.7, 4.1, 2.7),
    maintenance(20, 2.9, 3.4, 7.6),
    patrol(3, 0.19, 0.22, 0.29),
    patrol(9, -0.24, 0.15, -0.21),
    route((craft, time) => {
      const { progress, turn } = courier(time)
      const angle = (9 + progress) * spacing
      const arc = Math.sin(progress * Math.PI)
      const r = radius + 0.024 + 0.055 * arc
      craft.position.set(r * Math.cos(angle), r * Math.sin(angle), 0.036 + 0.12 * arc * arc)
      const pitch = 0.58 * Math.sin(progress * 2 * Math.PI)
      craft.rotation.set(pitch, 0, angle + turn, 'ZXY')
    }),
    route((craft, time) => {
      const angle = 2 * spacing - time * 0.32
      const r = radius + 0.053
      craft.position.set(r * Math.cos(angle), r * Math.sin(angle), -0.085)
      craft.rotation.z = angle + Math.PI
    }),
  ]

  const beam = emission(track, fx, 0xff7722, 0.006).body

  const ship = new T.Group()
  const destination = new T.Vector3(0.17, -0.18, 0.95)
  const departure = new T.Vector3(-1.16, -0.5, 0)
  ship.scale.setScalar(0.055)
  ship.visible = false
  scene.add(ship)
  new GLTFLoader(manager).load('/assets/kepler/Insurgent.glb', ({ scene: hull }) => {
    if (disposed) return release(hull)
    hull.traverse((part) => {
      if (part instanceof T.Mesh && part.material instanceof T.MeshStandardMaterial) {
        part.material.color.set(0x9eacbc)
        part.material.emissiveMap = part.material.map
        part.material.emissive.set(0x354860)
      }
    })
    ship.add(hull)
    for (const side of [-1, 1]) {
      const jet = emission(ship, fx, 0x68caff, 0.43)
      jet.body.position.set(side * 1.18, 0.27, -3.26)
      for (const [width, length, opacity] of [
        [0.23, 7, 0.14],
        [0.09, 5, 0.65],
      ]) {
        const plume = new T.Mesh(
          new T.ConeGeometry(width, length, 16, 1, true),
          new T.MeshBasicMaterial({ ...glow, color: 0x68bfff, opacity }),
        )
        plume.rotation.x = -Math.PI / 2
        plume.position.z = -length / 2
        jet.body.add(plume)
      }
    }
  })

  // Only the intro owns these meshes. The sprite textures belong to the game.
  function release(root: T.Object3D) {
    root.traverse((part) => {
      if (part instanceof T.InstancedMesh) part.dispose()
      if (part instanceof T.Mesh || part instanceof T.Points) {
        part.geometry.dispose()
        if (part.material instanceof T.MeshStandardMaterial && part.material !== housing) {
          part.material.map?.dispose()
        }
      }
      if (part instanceof T.Mesh || part instanceof T.Points || part instanceof T.Sprite)
        part.material.dispose()
    })
  }
  const framing = close.clone()
  let lead = stops.offer
  let pull = stops.offer
  let exposure = -1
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
    // Follow the page stop through a moving target so a mid-shot page
    // change preserves camera velocity, including when reversing direction.
    const target = stops[view]
    const speed = view === 'beam' ? 1.4 : 1.8
    lead = T.MathUtils.damp(lead, target, speed, dt)
    pull = T.MathUtils.damp(pull, lead, speed, dt)
    if (Math.abs(target - pull) < 0.00001 && Math.abs(target - lead) < 0.00001) {
      pull = lead = target
    }
    // Glimpse the far side below Kepler before the near side enters the frame.
    const orbit = T.MathUtils.smoothstep(pull, stops.offer, stops.beam)
    const reveal = T.MathUtils.smoothstep(pull, stops.beam, stops.planet)
    framing.lerpVectors(close, wide, orbit)
    framing.x += 56 * orbit * (1 - reveal)
    framing.y -= 89 * orbit * (1 - reveal)
    framing.z = close.z * (wide.z / close.z) ** pull
    if (view === 'flight') {
      const approach = T.MathUtils.smootherstep(flight, 0, 0.54)
      const distance = framing.z * (arrival.z / framing.z) ** approach
      framing.lerp(arrival, approach)
      framing.z = distance
    }
    camera.rotation.x = orbitAngle * (1 - orbit)
    camera.position.set(0, 0, framing.z).applyQuaternion(camera.quaternion)
    camera.setViewOffset(w, h, -framing.x * scale, -framing.y * scale, w, h)

    // A distant sun holds its angular size as it moves past the lens.
    camera.updateMatrixWorld()
    flare.position.copy(camera.position).addScaledVector(sunrise, close.z)
    projectedSun.copy(flare.position).project(camera)
    const glareStrength = 1 - T.MathUtils.smoothstep(projectedSun.y, 1, 1.4)
    flare.visible = glareStrength > 0
    if (flare.visible) {
      flare.scale.setScalar(1.55)
      for (const { material, opacity } of glare) material.opacity = opacity * glareStrength
    }

    const light = T.MathUtils.smootherstep(pull, stops.offer, stops.beam)
    if (light !== exposure) {
      exposure = light
      sky.intensity = T.MathUtils.lerp(0.012, 0.21, exposure)
      rim.uniforms.fresnelScale.value = T.MathUtils.lerp(0.24, 1, exposure)
      sun.position.lerpVectors(dawn, daylight, exposure)
      sun.shadow.needsUpdate = true
    }
    stars.forEach((field, i) => {
      field.position.copy(camera.position)
      field.update(now * (0.0006 + i * 0.00037) + i * 2)
    })
    ground.rotation.y += dt * 0.014
    clouds.rotation.y += dt * 0.019
    // Hold the distant dock below the planet while the shuttles pass it.
    track.rotation.z += dt * 0.014 * reveal
    traffic += dt
    // Keep foreground traffic out of the planet close-up.
    const size = 0.55 * T.MathUtils.smootherstep(pull, 0.22, 0.46)
    shuttles.forEach(({ craft, fly }) => {
      fly(craft, traffic)
      craft.visible = size > 0
      craft.scale.setScalar(size)
    })
    beacons.forEach(({ light, core }, i) => {
      const pulse = (now / 1000 + i * 0.73) % 3.8
      const flash = Math.max(0, 1 - Math.abs(pulse - 0.16) / 0.16)
      const intensity = 0.38 + 1.15 * flash
      light.scale.setScalar(0.108 * intensity)
      core.scale.setScalar(0.034 * intensity)
    })
    const theta = now * 0.00037
    beam.position.set(Math.cos(theta) * (radius + tube), Math.sin(theta) * (radius + tube), 0)
    ship.visible = view === 'flight'
    if (ship.visible) {
      // Start just ahead of the camera even if the reader advances mid-zoom.
      departure.z = camera.position.z - 0.84
      ship.position.lerpVectors(departure, destination, flight * flight * 0.67)
      ship.lookAt(destination)
      ship.rotateZ(0.2)
    }
    const shadows = renderer.shadowMap.enabled
    renderer.shadowMap.enabled = true
    try {
      renderer.render(scene, camera)
    } finally {
      renderer.shadowMap.enabled = shadows
    }
  }
  function dispose() {
    disposed = true
    sun.shadow.dispose()
    release(scene)
    for (const map of [studio, terrain, weather, steel]) map?.dispose()
  }
  return { draw, dispose }
}
