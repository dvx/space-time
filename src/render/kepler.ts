import * as T from 'three'
import { Stars } from '@pmndrs/vanilla'
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'
import { getFresnelMat } from './getFresnelMat'
import { emission, glow, mist } from './plasma'
import type { Textures } from './orbits'

const stops = { offer: 0, beam: 0.24, planet: 1, flight: 1 }
export type KeplerView = keyof typeof stops

// Milliseconds from the start of kepler-approach.mp3. The English sign-off
// cues the burn, with one beat to see the ship draw away before the fade.
export const approachMs = { enter: 650, pass: 3900, burn: 12460, fade: 13850, end: 15250 }

// One pullback across the three pages. Interpolate distance logarithmically
// so the foreground rail doesn't rush past in the first few frames.
const radius = 1.045
// One globe radius is one scene unit. The Moon is about 60 Earth radii away.
const ringScale = 15 / radius
const close = new T.Vector3(905, 766, 2.18)
const orbitAngle = T.MathUtils.degToRad(27)
const station = new T.Vector3(460, -89, 4.36)
const wide = new T.Vector3(454, -15, 2.4 * ringScale)
const arrival = new T.Vector3(265, -30, 2.03 * ringScale)

// Bake the distant dust once. Larger clouds break up the band, smaller ones
// give it wispy edges without evaluating noise every frame.
function stardust(noise: ImprovedNoise) {
  const width = 1024
  const height = 256
  const pixels = new Uint8Array(width * height * 4)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const u = x / 76
      const v = (y - height / 2) / 76
      const offset = v + 0.32 * noise.noise(u, 0, 3.7)
      const cloud = noise.noise(u, v, 1.3)
      const grain = noise.noise(u * 5, v * 5, 2.1) + 0.55 * noise.noise(u * 23, v * 23, 4.6)
      const density = Math.max(0, 0.34 + cloud + grain * 0.48)
      const fade = Math.exp(-3.8 * offset ** 2)
      const i = (y * width + x) * 4
      pixels[i] = 119
      pixels[i + 1] = 154
      pixels[i + 2] = 198
      pixels[i + 3] = Math.min(255, 32 * density * fade)
    }
  }
  const map = new T.DataTexture(pixels, width, height)
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

export function kepler(fx: Textures, steelMap: T.Texture | undefined, ready: () => void) {
  const scene = new T.Scene()
  const openingFov = 35
  const camera = new T.PerspectiveCamera(openingFov, 1, 0.005, 120)
  let disposed = false
  const manager = new T.LoadingManager(() => {
    if (!disposed) ready()
  })
  const loader = new T.TextureLoader(manager).setPath('/assets/kepler/')
  const terrain = loader.load('2k_mercury.jpg')
  const weather = loader.load('2k_earth_clouds.jpg')
  terrain.colorSpace = T.SRGBColorSpace
  scene.background = new T.Color(0x02060d)
  const noise = new ImprovedNoise()
  const dust = stardust(noise)
  const band = new T.Mesh(
    new T.PlaneGeometry(124, 31),
    new T.MeshBasicMaterial({ ...glow, map: dust }),
  )
  band.rotation.z = -0.38
  scene.add(band)
  // Offset the shader's pulse across layers so the sky doesn't blink in unison.
  const stars = [1, 1.45, 2.5, 4.5].map((factor, i) => {
    const field = new Stars({
      radius: 44,
      depth: 10,
      count: [19000, 8500, 1600, 180][i],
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
  // Keep the shadow map tight around Kepler but deep enough to reach the ring.
  sun.shadow.camera = new T.OrthographicCamera(-1.1, 1.1, 1.1, -1.1, 0.5, 2 * ringScale)
  sun.shadow.radius = 4
  sun.shadow.autoUpdate = false
  scene.add(sun)

  const world = new T.Group()
  world.rotation.set(-0.31, 0, 0.29, 'ZXY')
  // Aim the shadow down and left across the far span in the reveal.
  const daylight = new T.Vector3(0.7, -0.02, 1).applyQuaternion(world.quaternion).setLength(5)
  scene.add(world)
  // Local fill preserves the night-side weather without lighting the eclipsed rail.
  const fill = new T.PointLight(0x9ecbff, 18, 6)
  fill.position.set(1.8, 1.4, 3)
  scene.add(fill)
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
  const copper = new T.MeshStandardMaterial({ color: 0xff9d43, emissive: 0xca7128, roughness: 0.48 })
  rail(radius + tube, 0.0009, copper).receiveShadow = true
  const halo = new T.MeshLambertMaterial({ ...glow, emissive: 0xff6822, color: 0, opacity: 0.1 })
  rail(radius + tube, 0.002, halo).receiveShadow = true
  for (const sign of [-1, 1]) {
    const line = rail(radius, 0.00065, copper)
    line.position.z = sign * tube
    line.receiveShadow = true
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
  const cells = new T.MeshStandardMaterial({ color: 0x628cb8, emissive: 0x122b4b, metalness: 0.3 })

  // Keep the planet opaque so it still hides the far rail in the schematic.
  const schematic = { value: 0 }
  const grid = new T.LineSegments(
    new T.EdgesGeometry(new T.SphereGeometry(1.003, 72, 36), 0.5),
    new T.LineBasicMaterial({ ...glow, color: 0xff5427 }),
  )
  ground.add(grid)
  const skyBlue = rim.uniforms.color1.value.clone()
  const outline = new T.MeshBasicMaterial({
    ...glow, color: 0xff8b39, wireframe: true, side: T.FrontSide,
  })
  const wires = new T.Group()
  for (const part of track.children) {
    if (!(part instanceof T.Mesh) || part.material === halo || part.material === amber) continue
    const wire = part.clone(false)
    wire.material = outline
    wire.receiveShadow = false
    wires.add(wire)
  }
  track.add(wires)

  // The studio reflection and panel glow would otherwise fill the eclipse.
  // Use the same shadow map as the direct light, leaving the beacons independent.
  for (const material of [ground.material, housing, cells, shell, copper, halo]) {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.schematic = schematic
      shader.fragmentShader = 'uniform float schematic;\n' + shader.fragmentShader
        .replace('#include <shadowmap_pars_fragment>', '$&\n#include <shadowmask_pars_fragment>')
        .replace('#include <opaque_fragment>', `
          outgoingLight *= mix(0.06, 1.0, getShadowMask());
          outgoingLight = mix(outgoingLight, vec3(0.008, 0.002, 0.002), schematic);
          $&
        `)
    }
  }

  // Leave open space between the collider and the array belt.
  // Each six-collar bay extends a different number of rows toward Kepler.
  const bayRows = [6, 8, 5, 4, 7, 9, 8, 10, 7, 8, 5, 6, 8, 7, 4, 5, 3, 6, 5, 8, 9, 6, 7, 5]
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
    unit.rotation.set(0, 0, (i + 0.5) * sector)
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
  let elapsed = 0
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
  // Aim at the near rail, a little left of Kepler in the closing shot.
  const berth = T.MathUtils.degToRad(96)
  const destination = new T.Vector3(Math.cos(berth), 0, Math.sin(berth))
    .multiplyScalar(radius * ringScale)
  const departure = new T.Vector3()
  const stabilizers: T.Group[] = []
  let correction = 0
  const pulses: number[] = []
  const wakes: Array<(dt: number, time: number, burn: number) => void> = []
  function hoverPhase(time: number) {
    return 1.67 * time + 0.42 * Math.sin(1.12 * time)
  }
  ship.scale.setScalar(0.055)
  ship.visible = false
  scene.add(ship, camera)

  function sparks(parent: T.Object3D, count: number, size: number, depthTest = true) {
    const geometry = new T.BufferGeometry()
    const positions = new T.Float32BufferAttribute(new Float32Array(count * 3), 3)
    const colors = new T.Float32BufferAttribute(new Float32Array(count * 3), 3)
    geometry.setAttribute('position', positions)
    geometry.setAttribute('color', colors)
    const cloud = new T.Points(geometry, new T.PointsMaterial({
      ...glow, map: fx.aura, vertexColors: true, size, depthTest,
    }))
    cloud.frustumCulled = false
    parent.add(cloud)
    return { geometry, positions, colors }
  }

  // Only the struck part of the bow shield lights up. The ripple expands
  // over the curved surface while the fragments fan out toward the stern.
  // Stretch the ripple and all particle paths together in ship space.
  const shield = new T.Group()
  shield.scale.z = 1.22
  ship.add(shield)
  const shieldRadius = 4.6
  const cap = new T.SphereGeometry(shieldRadius, 32, 24, 0, 2 * Math.PI, 0, 0.65)
  const tint = new T.Float32BufferAttribute(new Float32Array(4 * cap.attributes.position.count), 4)
  cap.setAttribute('color', tint)
  const patch = new T.Mesh(cap, new T.MeshBasicMaterial({
    ...glow, vertexColors: true, side: T.DoubleSide,
  }))
  shield.add(patch)
  const up = new T.Vector3(0, 1, 0)
  const flash = mist(shield, fx.aura, 0x70deff, 1, 1)
  const samples = 64
  const debris = sparks(shield, 2 * samples, 0.022)
  let impactTime = 4.25
  let azimuth = 2.1
  let contact = 0.74
  let strength = 0.75
  let count = 2
  function deflect(time: number, burn: number) {
    const clock = time + 1.2 * burn ** 2
    // Compress the approach, impact and sweep together while keeping hits sparse.
    const sweepRate = 4.5
    if (clock > impactTime + 1.42 / sweepRate) {
      impactTime += T.MathUtils.randFloat(1.95, 3.25)
      azimuth = T.MathUtils.randFloat(1.25, 3.5)
      contact = T.MathUtils.randFloat(0.58, 0.91)
      strength = T.MathUtils.randFloat(0.3, 1)
      count = strength > 0.7 ? 2 : 1
    }
    const age = (clock - impactTime) * sweepRate
    if (age < -0.48 || age > 1.42) {
      flash.visible = patch.visible = false
      debris.geometry.setDrawRange(0, 0)
      return
    }
    flash.position.set(Math.cos(azimuth) * Math.sin(contact), Math.sin(azimuth) * Math.sin(contact), Math.cos(contact))
    patch.quaternion.setFromUnitVectors(up, flash.position)
    flash.position.multiplyScalar(shieldRadius)
    flash.visible = age >= 0 && age < 0.17
    flash.scale.setScalar(0.85 + 7 * Math.max(0, age))
    flash.material.opacity = strength * (1 - T.MathUtils.smoothstep(age, 0, 0.17))
    patch.visible = age >= 0 && age < 0.46
    if (patch.visible) {
      const fade = strength * (1 - T.MathUtils.smoothstep(age, 0.04, 0.46))
      const { widthSegments, heightSegments, thetaLength } = cap.parameters
      for (let row = 0; row <= heightSegments; row++) {
        const angle = thetaLength * row / heightSegments
        const rim = Math.exp(-(((angle - 1.35 * age) / 0.05) ** 2))
        const alpha = fade * (0.54 * rim + 0.28 * (1 - row / heightSegments))
        for (let j = 0; j <= widthSegments; j++) {
          tint.setXYZW(row * (widthSegments + 1) + j, 0.15, 0.64, 1, alpha)
        }
      }
      tint.needsUpdate = true
    }
    // The incoming grain splits at contact. Every trailing sample retraces
    // its fragment's path on the ellipsoid, even as the ship banks.
    const active = age < 0 ? 1 : count
    debris.geometry.setDrawRange(0, active * samples)
    for (let i = 0; i < active; i++) {
      const speed = 2.5 + 0.55 * Math.cos(i * 2.4 + azimuth)
      const spread = i === 0 ? 0 : 0.82 * Math.sin(i * 2.4 + azimuth)
      for (let j = 0; j < samples; j++) {
        const index = i * samples + j
        const t = age - 0.18 * j / samples
        const travel = Math.max(0, t) * speed
        const arc = contact + travel
        const direction = azimuth + spread * travel
        const distance = shieldRadius * Math.sin(arc)
        const z = shieldRadius * Math.cos(arc) - 11.5 * Math.min(0, t)
        debris.positions.setXYZ(index, Math.cos(direction) * distance, Math.sin(direction) * distance, z)
        const fade = T.MathUtils.smoothstep(t, -0.48, -0.15) * (1 - T.MathUtils.smoothstep(arc, 1.85, 2.72))
        const light = i > 0 && t < 0 ? 0 : 0.4 * strength * fade * (1 - j / samples) ** 2
        debris.colors.setXYZ(index, 0.36 * light, 0.83 * light, light)
      }
    }
    debris.positions.needsUpdate = true
    debris.colors.needsUpdate = true
  }

  // Draw one continuous ribbon per nozzle in camera space. Keep its head
  // fixed to the current nozzle and let only the tail inherit older poses.
  function exhaust(nozzle: T.Object3D) {
    const segments = 48
    const lifetime = 0.79
    const strip = new T.PlaneGeometry(1, 1, 6, segments)
    const positions = strip.getAttribute('position')
    const colors = new T.Float32BufferAttribute(new Float32Array(4 * positions.count), 4)
    const profile = [0, 0.055, 0.32, 1, 0.32, 0.055, 0]
    const path = Array.from({ length: segments + 1 }, () => new T.Vector3())
    const curve = path.map(() => new T.Vector3())
    for (let i = 0; i <= segments; i++) {
      const fade = 1 - T.MathUtils.smoothstep(i / segments, 0.35, 1)
      profile.forEach((alpha, j) => {
        colors.setXYZW(i * profile.length + j, 1, 0.009, 0.004, alpha * fade)
      })
    }
    strip.setAttribute('color', colors)
    const material = new T.MeshBasicMaterial({
      ...glow, vertexColors: true, side: T.DoubleSide, depthTest: false,
    })
    const ribbon = new T.Mesh(strip, material)
    ribbon.frustumCulled = false
    ribbon.visible = false
    camera.add(ribbon)
    const embers = Array.from({ length: 24 }, () => ({
      phase: Math.random(),
      rate: T.MathUtils.randFloat(1.8, 3.6),
      drift: T.MathUtils.randFloat(-0.026, 0.026),
    }))
    const spray = sparks(ribbon, embers.length, 0.014, false)
    const head = new T.Vector3()
    const normal = new T.Vector3()
    return (dt: number, time: number, burn: number) => {
      nozzle.getWorldPosition(head).applyMatrix4(camera.matrixWorldInverse)
      const depth = -head.z
      head.divideScalar(depth)
      ribbon.position.copy(head)
      if (!ribbon.visible) {
        for (const point of path) point.copy(head)
        ribbon.visible = true
      }
      const advance = dt * segments / lifetime
      const steps = Math.max(1, Math.ceil(advance))
      for (let step = steps; step > 0; step--) {
        for (let i = segments; i > 0; i--) path[i].lerp(path[i - 1], advance / steps)
        path[0].lerp(head, 1 / step)
      }
      path[0].copy(head)
      const boost = T.MathUtils.smoothstep(burn, 0, 0.19)
      const length = (0.235 + 0.52 * boost) / depth
      material.opacity = 1 - T.MathUtils.smoothstep(depth, 9, 24)
      for (let i = 0; i <= segments; i++) {
        const t = i / segments
        const point = curve[i].subVectors(path[i], head)
        const wave = Math.sin(hoverPhase(time - lifetime * t)) - Math.sin(hoverPhase(time))
        point.x -= length * t
        point.y += length * (-0.28 * t + 0.075 * wave + 0.014 * t * Math.sin(10 * time - 15 * t))
      }
      for (let i = 0; i <= segments; i++) {
        const point = curve[i]
        normal.subVectors(curve[Math.max(i - 1, 0)], curve[Math.min(i + 1, segments)])
        normal.set(-normal.y, normal.x, 0).setLength((0.008 - 0.006 * i / segments) / depth)
        for (let j = 0; j < profile.length; j++) {
          const offset = j - 3
          positions.setXYZ(i * profile.length + j, point.x + offset * normal.x, point.y + offset * normal.y, 0)
        }
      }
      embers.forEach(({ phase, rate, drift }, i) => {
        const age = (phase + rate * (time + burn ** 2)) % 1
        const point = curve[Math.floor(age * segments * 0.72)]
        const spread = drift * age / depth
        spray.positions.setXYZ(i, point.x - 0.28 * spread, point.y + spread, 0)
        const light = Math.sin(Math.PI * age) * material.opacity
        spray.colors.setXYZ(i, light, 0.19 * light, 0.048 * light)
      })
      spray.positions.needsUpdate = true
      spray.colors.needsUpdate = true
      positions.needsUpdate = true
    }
  }

  new GLTFLoader(manager).load('/assets/kepler/Insurgent.glb', ({ scene: hull }) => {
    if (disposed) return release(hull)
    hull.traverse((part) => {
      if (part instanceof T.Mesh && part.material instanceof T.MeshStandardMaterial) {
        part.material.color.set(0x9199a1)
        part.material.metalness = 0.68
        part.material.roughness = 0.64
        part.material.envMap = studio
        part.material.envMapIntensity = 0.12
        part.material.emissiveMap = part.material.map
        part.material.emissive.set(0x1d2630)
      }
    })
    ship.add(hull)
    for (const side of [-1, 1]) {
      const vent = new T.Group()
      vent.position.set(side * 2.76, -0.03, -1.6)
      vent.rotation.z = (-side * Math.PI) / 2
      ship.add(vent)
      stabilizers.push(vent)
      mist(vent, fx.aura, new T.Color(0xc5edff), 0.56, 0.86)
      const puff = new T.Mesh(
        new T.ConeGeometry(0.16, 0.95, 12, 1, true),
        new T.MeshBasicMaterial({ ...glow, color: 0xbde4ff, opacity: 0.32 }),
      )
      puff.position.y = 0.475
      vent.add(puff)

      const jet = emission(ship, fx, 0xff1008, 0.43)
      jet.body.position.set(side * 1.18, 0.27, -3.26)
      wakes.push(exhaust(jet.body))
    }
  })

  // Only the intro owns these meshes. The sprite textures belong to the game.
  function release(root: T.Object3D) {
    root.traverse((part) => {
      if (part instanceof T.InstancedMesh) part.dispose()
      if (part instanceof T.Mesh || part instanceof T.LineSegments || part instanceof T.Points) {
        part.geometry.dispose()
        if (part.material instanceof T.MeshStandardMaterial && part.material !== housing) {
          part.material.map?.dispose()
        }
      }
      if (part instanceof T.Mesh || part instanceof T.LineSegments || part instanceof T.Points || part instanceof T.Sprite)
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
    flightMs: number,
  ) {
    const dt = last ? Math.min((now - last) / 1000, 0.2) : 0
    last = now
    elapsed += dt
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
    // The damped zoom takes about half a second to cover this last stretch.
    const restore = T.MathUtils.smoothstep(pull, 0.96, 0.981)
    const ink = T.MathUtils.smoothstep(pull, 0.07, stops.beam) * (1 - restore)
    schematic.value = ink
    clouds.material.opacity = 0.85 * (1 - ink)
    rim.uniforms.color1.value.copy(skyBlue).lerp(grid.material.color, ink)
    grid.visible = wires.visible = ink > 0
    grid.material.opacity = 0.66 * ink
    outline.opacity = 0.38 * ink
    framing.lerpVectors(close, station, orbit).lerp(wide, reveal)
    if (pull < stops.beam) {
      framing.z = close.z * (station.z / close.z) ** (pull / stops.beam)
    } else {
      framing.z = station.z * (wide.z / station.z) ** ((pull - stops.beam) / (stops.planet - stops.beam))
    }
    if (view === 'flight') {
      const approach = T.MathUtils.smootherstep(flightMs, 0, approachMs.burn)
      const distance = framing.z * (arrival.z / framing.z) ** approach
      framing.lerp(arrival, approach)
      framing.z = distance
    }
    const pass = T.MathUtils.smoothstep(flightMs, approachMs.enter, approachMs.pass)
    // Drift across page stops without rolling the horizon. The close pass
    // nudges the framing toward the ship, then takes longer to settle.
    const nudge = pass * (1 - T.MathUtils.smoothstep(flightMs, approachMs.pass, 7200))
    framing.x += 15 * noise.noise(elapsed * 0.16, 3.1, 0.7) - 22 * nudge
    framing.y += 10 * noise.noise(1.8, elapsed * 0.19, 5.3) + 9 * nudge
    camera.fov = T.MathUtils.lerp(openingFov, 28, reveal)
    camera.rotation.x = orbitAngle * (1 - orbit) - 0.135 * reveal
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
      fill.intensity = 18 * exposure
      sky.intensity = T.MathUtils.lerp(0.012, 0.21, exposure)
      rim.uniforms.fresnelScale.value = T.MathUtils.lerp(0.24, 1, exposure)
      sun.position.lerpVectors(dawn, daylight, exposure)
      sun.shadow.needsUpdate = true
    }
    band.position.copy(camera.position)
    band.position.y -= 8
    band.position.z -= 70
    stars.forEach((field, i) => {
      field.position.copy(camera.position)
      field.update(now * (0.0006 + i * 0.00037) + i * 2)
    })
    ground.rotation.y += dt * 0.014
    clouds.rotation.y += dt * 0.019
    // Hold the distant dock below the planet while the shuttles pass it.
    track.rotation.z += dt * 0.014 * reveal
    // Keep foreground traffic out of the planet close-up.
    const size = 0.55 * T.MathUtils.smootherstep(pull, 0.22, 0.46)
    shuttles.forEach(({ craft, fly }) => {
      fly(craft, elapsed)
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
    ship.visible = flightMs >= approachMs.enter
    if (ship.visible) {
      // Start just ahead of the camera even if the reader advances mid-zoom.
      const time = flightMs / 1000
      const phase = hoverPhase(time)
      const coast =
        pass * (1 - T.MathUtils.smoothstep(flightMs, approachMs.burn - 850, approachMs.burn))
      const sway = Math.sin(phase) * coast
      // Let the ship gain on the camera as it closes on the near rail.
      const glide = T.MathUtils.clamp(
        (flightMs - approachMs.pass) / (approachMs.burn - approachMs.pass),
        0,
        1,
      )
      departure
        .set(-1.13 + 0.23 * pass + 0.19 * glide + 0.046 * sway, -0.5 + 0.21 * pass, -0.84)
        .applyMatrix4(camera.matrixWorld)
      const burn = Math.max(0, (flightMs - approachMs.burn) / (approachMs.end - approachMs.burn))
      deflect(time, burn)
      const progress = 0.055 * pass + 0.175 * (flightMs / approachMs.burn) + 0.72 * burn ** 2.6
      ship.position.lerpVectors(departure, destination, progress)
      ship.lookAt(destination)
      ship.rotateZ(0.2 + 0.055 * sway)
      // Schedule once per reversal so frame rate cannot change the burst pattern.
      const turn = Math.floor((phase + Math.PI / 2 + 0.42) / Math.PI)
      if (turn !== correction) {
        correction = turn
        pulses.length = 0
        const count = T.MathUtils.randInt(1, 3)
        let start = flightMs + T.MathUtils.randInt(0, 65)
        for (let i = 0; i < count; i++) {
          pulses.push(start)
          start += T.MathUtils.randInt(145, 225)
        }
      }
      let puff = 0
      for (const start of pulses) {
        const age = flightMs - start
        if (age >= 0 && age < 90) puff = 1 - T.MathUtils.smoothstep(age, 20, 90)
      }
      const side = turn % 2 === 1 ? 1 : -1
      for (const vent of stabilizers) {
        vent.visible = vent.position.x * side > 0 && puff * coast > 0
        vent.scale.setScalar(puff * coast)
      }
      for (const follow of wakes) follow(dt, time, burn)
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
    for (const map of [studio, terrain, weather, steel, dust]) map?.dispose()
  }
  return { draw, dispose }
}
