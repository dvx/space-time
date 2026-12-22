import * as T from 'three'
import { LightningStrike } from '../vendor/LightningStrike.js'
import { pointBuffer, type Textures } from './orbits'
import { glow, mist, orbitHighlight, orbitTint } from './plasma'
import { simplexNoise } from './phase'
import waveShader from './shaders/pressure-wave.glsl?raw'

const smooth = T.MathUtils.smoothstep
const equator = 1.96
const random = T.MathUtils.randFloat
const waveAt = 1.35
const waveDuration = 0.15

function onColumn(angle: number, height: number, r: number) {
  return new T.Vector3(Math.sin(angle) * r, height, Math.cos(angle) * r)
}

// Individual grains ignite independently throughout the torus.
function sparkleRing(field: T.Group, fx: Textures) {
  const count = 15800
  const ring = pointBuffer(field, count, fx.aura, 0.044, orbitTint)
  const grains = Array.from({ length: count }, (_, i) => {
    const angle = i * 2.39996
    const spread = 0.01 + 0.138 * Math.random() ** 3
    const width = random(-spread, spread)
    const h = random(-spread, spread) + 0.019 * Math.sin(angle * 9)
    const p = onColumn(angle, h, 2.08 + width)
    const start = T.MathUtils.lerp(0.25, waveAt - 0.14, Math.sqrt(Math.random()))
    return { p, start, phase: random(0, 6.28), speed: random(12, 34), heat: random(0.45, 1) }
  })
  return (seconds: number, still: boolean) => {
    const fade =
      (0.32 + 1.7 * smooth(seconds, 0.42, waveAt - 0.06)) *
      (1 - smooth(seconds, waveAt, waveAt + 0.055))
    const t = still ? 0 : seconds
    for (let i = 0; i < count; i++) {
      const { p, start, phase, speed, heat } = grains[i]
      const age = seconds - start
      const drift = Math.sin(t * speed * 0.32 + phase)
      const flash = 0.34 + 0.66 * Math.cos(t * speed + phase) ** 4
      const alpha = smooth(age, 0, 0.038) * (0.62 + 0.38 * smooth(age, 0.04, 0.22)) * fade
      ring.xyz.setXYZ(
        i,
        p.x + 0.016 * drift,
        p.y + 0.024 * Math.cos(t * 5 + phase),
        p.z + 0.027 * drift,
      )
      ring.rgba.setXYZW(i, 0.9 + heat, 0.99 + heat * 0.2, 1, alpha * flash * heat)
    }
    ring.update()
  }
}

function discharges(field: T.Group, fx: Textures) {
  const count = 42
  const motes = 68
  const sparks = pointBuffer(field, count * motes, fx.aura, 0.043, orbitHighlight)
  const reflections = Array.from({ length: 4 }, () => new T.PointLight(orbitTint, 0, 3.4))
  field.add(...reflections)
  const arcs = Array.from({ length: count }, (_, i) => {
    const angle = (i + 1) % 4 ? random(-1.36, 1.36) : random(-Math.PI, Math.PI)
    const a = onColumn(angle, random(-0.14, 0.14), random(2.05, 2.38))
    const b = onColumn(angle + (i % 2 ? -1 : 1) * random(0.04, 0.165), random(-0.15, 0.15), 2.03)
    const duration = random(0.29, 0.49)
    const ray = new LightningStrike({
      sourceOffset: a,
      destOffset: b,
      maxIterations: 6,
      maxSubrayRecursion: 1,
      ramification: 2,
      straightness: 0.61,
      roughness: 0.85,
      timeScale: 4,
      radius0: 0.0027,
      radius1: 0.0011,
      minRadius: 0.0005,
    })
    const bolt = new T.Mesh(
      ray,
      new T.MeshBasicMaterial({ ...glow, color: orbitHighlight, side: T.DoubleSide }),
    )
    bolt.frustumCulled = false
    field.add(bolt)
    const halo = mist(field, fx.aura, 0x529eff, 0.7, 0)
    const star = mist(field, fx.glint, 0xe0faff, random(0.18, 0.34), 0)
    star.position.copy(a)
    halo.position.copy(a)
    const velocity = Array.from({ length: motes }, () =>
      new T.Vector3().randomDirection().multiplyScalar(0.035 + Math.random() ** 2 * 0.45),
    )
    return { a, b, bolt, halo, star, duration, start: 0, velocity }
  })

  let previous = Infinity
  return (seconds: number) => {
    if (seconds < previous) {
      for (const [i, arc] of arcs.entries()) {
        arc.start = i === 0 ? 0.17 : random(0.21, waveAt - 0.06)
      }
    }
    previous = seconds
    for (const light of reflections) light.intensity = 0
    for (const [i, { a, b, bolt, star, halo, start, duration, velocity }] of arcs.entries()) {
      const u = T.MathUtils.clamp((seconds - start) / duration, 0, 1)
      const flash = smooth(u, 0, 0.029) * (1 - smooth(u, 0.04, 0.32))
      star.visible = halo.visible = bolt.visible = flash > 0
      if (bolt.visible) {
        bolt.geometry.update(seconds)
        bolt.material.opacity = 0.82 * flash
        star.material.opacity = flash
        halo.material.opacity = 0.6 * flash
        const light = reflections[i % reflections.length]
        if (light.intensity < flash) {
          light.position.copy(a).multiplyScalar(1.12)
          light.intensity = flash
        }
      }
      const alpha = smooth(u, 0, 0.04) * (1 - smooth(u, 0.11, 1))
      const d = u * (2 - u)
      for (const [j, v] of velocity.entries()) {
        const k = i * motes + j
        const p = j % 4 ? a : b
        sparks.xyz.setXYZ(k, p.x + d * v.x, p.y + d * v.y - 0.19 * u * u, p.z + d * v.z)
        sparks.rgba.setXYZW(k, 1, 1, 1, alpha)
      }
    }
    sparks.update()
  }
}

// The core occludes the center of the horizontal disc. Its leading edge
// first becomes visible where the torus meets the column.
function pulse(field: T.Group, fx: Textures) {
  const material = new T.ShaderMaterial({
    ...glow,
    vertexShader: `
      varying vec2 disc;
      void main() {
        disc = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: simplexNoise + waveShader,
  })
  const disc = new T.Mesh(new T.CircleGeometry(1, 256), material)
  disc.rotation.x = -Math.PI / 2
  field.add(disc)

  // The surface stays flat. Only its light spills above and below the plane.
  const perimeter = new T.BufferGeometry().setFromPoints(new T.EllipseCurve().getPoints(1024))
  function halo(size: number) {
    const light = new T.Points(
      perimeter,
      new T.PointsMaterial({
        ...glow,
        map: fx.aura,
        color: orbitTint,
        size,
      }),
    )
    light.rotation.copy(disc.rotation)
    field.add(light)
    return light
  }
  const source = halo(0.62)
  const rim = halo(0.38)
  source.scale.setScalar(equator)
  return (travel: number, flash: number) => {
    const r = equator + travel
    disc.visible = rim.visible = travel > 0
    disc.scale.setScalar(r)
    rim.scale.setScalar(r)
    rim.material.opacity = 0.05 * r
    source.material.opacity = 0.11 * flash
  }
}

// Share the steelwork with the Core. Leave the normal lamp state and its
// cached reflections intact when BOOM opens.
export function zeroPoint(
  renderer: T.WebGLRenderer,
  camera: T.PerspectiveCamera,
  steelwork: T.Group,
  fx: Textures,
) {
  const scene = new T.Scene()
  const field = new T.Group()
  field.position.y = 0.09
  scene.add(steelwork.clone(), field)
  const ring = sparkleRing(field, fx)
  const discharge = discharges(field, fx)
  const wave = pulse(field, fx)
  const bounce = new T.HemisphereLight(0x96d4ff, 0x5380e0, 0)
  field.add(bounce)
  const lights = [-1.28, -0.46, 0.18, 1.08].map((angle) => {
    const light = new T.PointLight(orbitTint, 0, 4)
    field.add(light)
    return { angle, light }
  })
  void renderer.compileAsync(scene, camera)

  return (seconds: number, az: number, still: boolean) => {
    field.rotation.y = az
    const power = smooth(seconds, 0.15, waveAt)
    const waveAge = seconds - waveAt
    const travel = still ? 0 : 2.62 * Math.max(0, waveAge / waveDuration)
    const strike = still ? 0 : smooth(waveAge, -0.05, 0.02)
    field.visible = seconds > 0.15
    discharge(still ? 0 : seconds)
    ring(seconds, still)
    wave(travel, strike)
    bounce.intensity = 0.96 * power ** 2 + 2.2 * strike
    for (const { angle, light } of lights) {
      const theta = angle + (still ? 0 : 0.12 * Math.sin(seconds * 9 + angle))
      const r = 2.57 + travel * 0.7
      light.position.set(r * Math.sin(theta), 0.24 * Math.sin(theta * 7), r * Math.cos(theta))
      light.intensity = (0.34 + 0.93 * strike) * power ** 2 + 2.4 * strike
    }
    renderer.render(scene, camera)
  }
}
