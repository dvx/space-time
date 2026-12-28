import type { Textures } from './orbits'
import * as T from 'three'
import { symmetry } from './particle-layout'

const tau = 2 * Math.PI
export const glow = {
  blending: T.AdditiveBlending,
  depthWrite: false,
  transparent: true,
  toneMapped: false,
}
const white = new T.Color(0xffffff)
export const orbitTint = new T.Color(0x86c5fa)
export const shellGold = 0xffab28
export const orbitHighlight = orbitTint.clone().lerp(white, 0.43)

// A single current passes in front of the waist on the way across, then
// behind it on the way back. Sample by arc length to keep the speed steady.
const loop = new T.CatmullRomCurve3(
  Array.from({ length: 80 }, (_, i) => {
    const a = (tau * i) / 80
    return new T.Vector3(
      Math.sin(a) * (1 - 0.29 * Math.cos(a) ** 2),
      symmetry.height * Math.sin(2 * a),
      symmetry.depth * Math.cos(a),
    )
  }),
  true,
)
const currentTint = new T.Color(0x69ebea)
const currentLight = new T.Color(0xd1fff9)

export function mist(
  parent: T.Object3D,
  map: T.Texture,
  tint: T.ColorRepresentation,
  d: number,
  alpha: number,
) {
  const sprite = new T.Sprite(new T.SpriteMaterial({ ...glow, color: tint, map, opacity: alpha }))
  sprite.scale.setScalar(d)
  parent.add(sprite)
  return sprite
}

// The distant point and the resolved core share the same radial emission.
export function emission(
  parent: T.Object3D,
  tex: Textures,
  color: T.ColorRepresentation,
  r: number,
) {
  const hue = new T.Color(color)
  const body = new T.Group()
  parent.add(body)
  const far = mist(body, tex.aura, hue, 9 * r, 0.13)
  const outer = mist(body, tex.aura, hue, 4.4 * r, 0.42)
  const hot = mist(body, tex.aura, hue, 2.62 * r, 0.92)
  const inner = mist(body, tex.aura, hue.clone().lerp(white, 0.19), 1.42 * r, 0.79)
  const whiteCore = mist(body, tex.aura, white, 0.84 * r, 0.93)
  const glint = mist(body, tex.glint, hue.clone().lerp(white, 0.32), 3.9 * r, 0.31)
  glint.scale.y *= 0.6
  return { body, far, outer, hot, inner, whiteCore, glint }
}

export function plasma(tex: Textures) {
  let seed = 803
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  function noise() {
    return rand() + rand() + rand() - 1.5
  }
  const drift: { g: T.Object3D; delta: number; rate: number; pos: T.Vector3; seed: number }[] = []
  const light: { e: ReturnType<typeof emission>; a: T.Sprite; b: T.Sprite; p: number }[] = []
  const dust: { dots: T.Points<T.BufferGeometry, T.PointsMaterial>; radius: number }[] = []
  const clouds: { g: T.Object3D; speed: number; p: number; tilt: number }[] = []
  const currents: ((t: number) => void)[] = []
  function cloud(
    g: T.Object3D,
    n: number,
    radius: number,
    make: (fraction: number) => [number, number, number, T.Color, number],
  ) {
    const geo = new T.BufferGeometry(),
      xyz = new Float32Array(3 * n),
      rgba = new Float32Array(4 * n)
    for (let i = 0; i < n; i++) {
      const [x, y, z, c, a] = make(i / n)
      xyz.set([x, y, z], i * 3)
      rgba.set([c.r, c.g, c.b, a], i * 4)
    }
    geo.setAttribute('position', new T.BufferAttribute(xyz, 3))
    geo.setAttribute('color', new T.BufferAttribute(rgba, 4))
    const mat = new T.PointsMaterial({ ...glow, vertexColors: true, map: tex.aura, size: radius })
    const dots = new T.Points(geo, mat)
    dots.frustumCulled = false
    g.add(dots)
    dust.push({ dots, radius })
    return dots
  }
  function wander(g: T.Object3D, delta: number, rate: number) {
    drift.push({ g, delta, rate, pos: g.position.clone(), seed: rand() * tau })
  }
  function energy(g: T.Object3D, x: number, y: number, r: number, hue: T.ColorRepresentation) {
    const local = new T.Group()
    g.add(local)
    local.position.set(x, y, 0.008)
    wander(local, 0.062 * r, 1.15)
    const e = emission(local, tex, hue, r)
    const a = mist(local, tex.flux, hue, 2.19 * r, 0.22)
    const b = mist(local, tex.flux, hue, 1.8 * r, 0.18)
    a.scale.y *= 0.93
    b.scale.x *= 0.92
    light.push({ e, a, b, p: rand() * tau })
    const tone = new T.Color(hue),
      bright = tone.clone().lerp(white, 0.48)
    const swarm = cloud(local, 490, r * 0.145, () => {
      const z = rand() * 2 - 1,
        t = rand() * tau
      const shell = r * (0.57 + rand() ** 2 * 0.82 + noise() * 0.22)
      const m = shell * Math.sqrt(1 - z * z)
      return [
        m * Math.cos(t),
        m * Math.sin(t),
        shell * z,
        rand() < 0.09 ? bright : tone,
        0.12 + 0.77 * rand() ** 2,
      ]
    })
    clouds.push({ g: swarm, speed: 0.32, p: rand() * tau, tilt: 0.48 })
    const flicker = cloud(local, 130, r * 0.23, () => {
      const u = rand(),
        t = rand() * tau
      const d = r * (0.68 + u * u * 1.08)
      return [
        d * Math.cos(t),
        d * Math.sin(t),
        r * noise(),
        rand() < 0.32 ? bright : tone,
        (1 - u * 0.8) * rand() * 0.65,
      ]
    })
    clouds.push({ g: flicker, speed: -0.48, p: rand() * tau, tilt: 0.35 })
  }
  // A diffuse, broken trail with luminous knots and off-plane scatter.
  // No circle meshes or strokes: the motion of the points carries the orbit.
  function stream(g: T.Object3D, r: number, negative = false, volume = false) {
    const orbit = !negative && !volume
    const tint = orbit ? orbitTint : new T.Color(negative ? shellGold : 0x5dbfff)
    const pale = orbit ? orbitHighlight : tint.clone().lerp(white, negative ? 0.25 : 0.43)
    const sign = negative ? -1 : 1
    const density = volume ? 1100 : Math.ceil(1150 + 2450 * r)
    const size = negative ? r * 0.061 : volume ? r * 0.077 : Math.min(0.019, 0.066 * r + 0.009)
    for (let j = 0; j < 2; j++) {
      const base = rand() * tau
      // Concentrate the inner gold stream along a vibrating closed loop.
      // The outer points keep their diffuse scatter and existing motion.
      const strand = negative && j === 0
      const layer = cloud(
        g,
        j ? (density * 0.42) | 0 : density,
        strand ? r * 0.037 : size * (j ? 1.95 : 1),
        (fraction) => {
          const t = fraction * tau
          const wave =
            Math.sin(3 * t + base) + 0.45 * Math.sin(7 * t + base * 0.72) + 0.22 * Math.cos(13 * t)
          const width = negative ? 0.071 : volume ? 0.165 : 0.062
          const spread = noise() * (0.4 + rand() ** 3 * 2.7)
          const dist = strand
            ? r * (0.954 + 0.018 * wave + 0.012 * spread)
            : r * (1 + width * (spread + 0.24 * wave) - (negative ? 0.046 : volume ? 0.105 : 0))
          const a =
            0.39 +
            0.27 * Math.sin(t * 3 + base * 0.8) +
            0.19 * Math.cos(t * 5 + base) +
            0.14 * Math.sin(11 * t)
          const strength = (0.17 + rand() ** 2 * 0.9) * (0.31 + a)
          return [
            dist * Math.cos(t),
            dist * Math.sin(t),
            r * (strand ? 0.021 : width) * (noise() * 2 + wave),
            rand() < 0.36 ? pale : tint,
            strength * (j ? 0.26 : 0.75) * (strand ? 1.24 : negative ? 1.05 : volume ? 1.45 : 1),
          ]
        },
      )
      clouds.push({
        g: layer,
        speed: sign * (j ? 0.088 : 0.152) * (volume ? 2.23 : 1),
        p: base,
        tilt: volume ? 0.2 : 0.075,
      })
    }
    if (volume) {
      const haze = mist(g, tex.aura, tint, 4.7 * r, negative ? 0.06 : 0.09)
      haze.scale.y *= 0.9
      const haze2 = mist(g, tex.star, tint, 2.65 * r, negative ? 0.115 : 0.13)
      haze2.material.rotation = rand() * tau
      const mote = cloud(g, 485, r * 0.079, () => {
        const t = rand() * tau,
          d = r * Math.sqrt(rand()) * 1.03
        return [
          d * Math.cos(t),
          d * Math.sin(t),
          r * noise(),
          tint,
          rand() * (negative ? 0.16 : 0.28),
        ]
      })
      clouds.push({ g: mote, speed: sign * 0.14, p: rand() * tau, tilt: 0.22 })
    }
  }
  function figureEight(parent: T.Object3D, radius: number) {
    const g = new T.Group()
    parent.add(g)
    g.scale.setScalar(radius)
    const point = new T.Vector3()
    const phase = rand() * tau
    // Strands and the much looser outer dust use the other orbits' plasma.
    for (const halo of [false, true]) {
      cloud(g, halo ? 920 : 2140, halo ? 0.094 : 0.051, (u) => {
        loop.getPointAt(u, point)
        const grain = halo ? 0.073 : 0.013 + 0.043 * rand() ** 4
        const wave = Math.sin(tau * 5 * u + phase) + 0.52 * Math.sin(tau * 13 * u)
        return [
          point.x + grain * noise(),
          point.y + grain * noise() + wave * 0.007,
          point.z + grain * noise() + wave * 0.012,
          rand() < 0.3 ? currentLight : currentTint,
          (0.6 + 0.2 * wave) * (0.25 + 0.75 * rand() ** 2) * (halo ? 0.25 : 0.91),
        ]
      })
    }
    const head = mist(g, tex.aura, currentLight, 0.18, 0.8)
    const bloom = mist(g, tex.aura, currentTint, 0.51, 0.38)
    const tail = cloud(g, 165, 0.063, (u) => {
      const scatter = 0.013 + 0.045 * u
      return [noise() * scatter, noise() * scatter, noise() * scatter, currentLight, 1 - u]
    })
    const positions = tail.geometry.getAttribute('position') as T.BufferAttribute
    const offsets = positions.array.slice()
    positions.setUsage(T.DynamicDrawUsage)
    currents.push((t) => {
      const progress = t / 4.8
      g.rotation.set(0.12 * Math.sin(t * 0.65 + phase), 0.09 * Math.cos(t * 0.7), 0)
      loop.getPointAt(progress % 1, head.position)
      bloom.position.copy(head.position)
      for (let i = 0; i < positions.count; i++) {
        const u = i / positions.count
        loop.getPointAt((progress + 1 - 0.105 * u) % 1, point)
        const k = i * 3
        positions.setXYZ(i, point.x + offsets[k], point.y + offsets[k + 1], point.z + offsets[k + 2])
      }
      positions.needsUpdate = true
    })
  }

  function radiusInParent(g: T.Object3D, camera: T.Camera) {
    const m = g.parent!.matrixWorld.elements,
      eye = camera.matrixWorldInverse.elements
    const depth = -(eye[2] * m[12] + eye[6] * m[13] + eye[10] * m[14] + eye[14])
    const scale = g.parent!.matrixWorld.getMaxScaleOnAxis()
    return scale > 0
      ? (2 * depth) / (window.innerHeight * camera.projectionMatrix.elements[5] * scale)
      : 0
  }
  function update(camera: T.Camera, t: number, pull?: { x: number; y: number } | null) {
    for (const advance of currents) advance(t)
    for (const { g, pos, delta, rate, seed } of drift) {
      const a = t * rate + seed
      g.position.set(
        pos.x + delta * (Math.cos(a * 2.5) + 0.32 * Math.cos(a * 7.1)),
        pos.y + delta * (Math.sin(a * 2.17) + 0.25 * Math.sin(a * 6.38)),
        pos.z + delta * Math.cos(a * 1.85),
      )
    }
    for (const { e, a, b, p } of light) {
      const wave = Math.sin(t * 3.58 + p) + 0.42 * Math.sin(t * 8.12 + 2.1 * p)
      e.body.scale.setScalar(1 + wave * 0.039)
      e.far.material.opacity = 0.134 + 0.019 * wave
      e.glint.material.opacity = 0.24 + 0.083 * wave
      a.material.rotation = t * 0.39 + p
      b.material.rotation = -t * 0.76 - p
    }
    for (const { g, speed, p, tilt } of clouds) {
      // Give loose dust slightly more travel than the bright core.
      if (pull) {
        const reach = 0.25 * radiusInParent(g, camera)
        g.position.set(pull.x * reach, -pull.y * reach, 0)
      }
      g.rotation.set(
        tilt * Math.sin(0.64 * t + p),
        tilt * Math.sin(0.86 * t + p * 2),
        p + speed * t,
      )
    }
    const k = camera.projectionMatrix.elements[5]
    for (const { dots, radius } of dust) {
      const scale = dots.matrixWorld.getMaxScaleOnAxis()
      dots.material.size = radius * scale * k
      dots.visible = scale > 0.000001
    }
  }
  return { energy, stream, wander, symmetry: figureEight, update }
}
