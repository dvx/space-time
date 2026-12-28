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

// The four connectors share a grain. Keep the extra depth near the
// crossover so both lobes of a Symmetry look equal.
const figureEight = new T.CatmullRomCurve3(
  Array.from({ length: 80 }, (_, i) => {
    const a = (tau * i) / 80
    return new T.Vector3(
      Math.sin(a) * (1 - 0.29 * Math.cos(a) ** 2),
      symmetry.height * Math.sin(2 * a),
      symmetry.depth * Math.cos(a) ** 7,
    )
  }),
  true,
)
const circle = new T.EllipseCurve(0, 0, 1, 1)
const gold = new T.Color(shellGold)
const goldHighlight = gold.clone().lerp(white, 0.25)
type Field = 'orbit' | 'bond' | 'inversion' | 'symmetry'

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
  function cloud(
    g: T.Object3D,
    n: number,
    radius: number,
    make: (fraction: number, index: number) => [number, number, number, T.Color, number],
  ) {
    const geo = new T.BufferGeometry(),
      xyz = new Float32Array(3 * n),
      rgba = new Float32Array(4 * n)
    for (let i = 0; i < n; i++) {
      const [x, y, z, c, a] = make(i / n, i)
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
  function volume(g: T.Object3D, r: number, kind: 'bond' | 'inversion') {
    const inverted = kind === 'inversion'
    const tint = inverted ? gold : orbitTint
    const haze = mist(g, tex.aura, tint, 4.7 * r, inverted ? 0.06 : 0.09)
    haze.scale.y *= 0.9
    const haze2 = mist(g, tex.star, tint, 2.65 * r, inverted ? 0.115 : 0.13)
    haze2.material.rotation = rand() * tau
    const mote = cloud(g, 485, r * 0.079, () => {
      const t = rand() * tau
      if (inverted) {
        // Sample the front and back of a thin spherical layer around the core.
        const z = rand() * 2 - 1
        const radius = r * (0.954 + 0.035 * noise())
        const d = radius * Math.sqrt(1 - z * z)
        return [d * Math.cos(t), d * Math.sin(t), radius * z, tint, rand() * 0.16]
      }
      const d = r * Math.sqrt(rand()) * 1.03
      return [d * Math.cos(t), d * Math.sin(t), r * noise(), tint, rand() * 0.28]
    })
    clouds.push({ g: mote, speed: inverted ? -0.14 : 0.14, p: rand() * tau, tilt: 0.22 })
  }

  // A shell wraps the whole operand. Its fine edge and diffuse halo turn
  // independently, with the edge centered on the Synth's peel target.
  function inversion(g: T.Object3D, r: number) {
    for (const halo of [false, true]) {
      const base = rand() * tau
      const layer = cloud(g, halo ? 462 : 1100, r * (halo ? 0.061 * 1.95 : 0.037), (u) => {
        const t = u * tau
        const wave =
          Math.sin(3 * t + base) + 0.45 * Math.sin(7 * t + base * 0.72) + 0.22 * Math.cos(13 * t)
        const spread = noise() * (0.4 + rand() ** 3 * 2.7)
        const dist = halo
          ? r * (0.954 + 0.071 * (spread + 0.24 * wave))
          : r * (0.954 + 0.018 * wave + 0.012 * spread)
        const strength =
          0.7 +
          0.27 * Math.sin(t * 3 + base * 0.8) +
          0.19 * Math.cos(t * 5 + base) +
          0.14 * Math.sin(11 * t)
        const alpha = (0.17 + rand() ** 2 * 0.9) * strength
        return [
          dist * Math.cos(t),
          dist * Math.sin(t),
          r * (halo ? 0.071 : 0.021) * (noise() * 2 + wave),
          rand() < 0.36 ? goldHighlight : gold,
          alpha * (halo ? 0.273 : 0.93),
        ]
      })
      clouds.push({ g: layer, speed: -2.23 * (halo ? 0.088 : 0.152), p: base, tilt: 0.2 })
    }
    volume(g, r, 'inversion')
  }

  // Relative morphs let each grain drift in place. The shape stays legible
  // at every phase, even when the path isn't rotationally symmetric.
  const rims: { weights: number[]; phase: number }[] = []
  function stream(g: T.Object3D, r: number, kind: Field = 'orbit', frame = r) {
    if (kind === 'inversion') return inversion(g, r)
    const path = kind === 'symmetry' ? figureEight : circle
    const unit = Math.min(frame * 0.66, r * 1.45)
    const density = Math.round((1100 * r * path.getLength()) / (tau * unit))
    const point = new T.Vector3()
    for (const halo of [false, true]) {
      const base = rand() * tau
      const count = halo ? Math.round(density * 0.42) : density
      const shifts = [new Float32Array(count * 3), new Float32Array(count * 3)]
      const layer = cloud(g, count, unit * (halo ? 0.138 : 0.071), (u, index) => {
        const a = u * tau
        const p = path.getPointAt(u)
        point.set(p.x, p.y, p instanceof T.Vector3 ? p.z : 0).multiplyScalar(r)
        const spread = unit * (halo ? 0.125 : 0.035 + 0.095 * rand() ** 3)
        const wave = Math.sin(3 * a + base) + 0.45 * Math.sin(7 * a + base * 0.72)
        const strength = (0.17 + 0.9 * rand() ** 2) * (0.74 + 0.21 * wave)
        const i = index * 3
        for (const offset of shifts) {
          offset[i] = noise() * spread
          offset[i + 1] = noise() * spread
          offset[i + 2] = noise() * spread
        }
        return [
          point.x + spread * noise(),
          point.y + spread * noise(),
          point.z + spread * (noise() + wave),
          rand() < 0.36 ? orbitHighlight : orbitTint,
          strength * (halo ? 0.27 : 0.95),
        ]
      })
      layer.geometry.morphTargetsRelative = true
      layer.geometry.morphAttributes.position = shifts.map((xyz) => new T.BufferAttribute(xyz, 3))
      layer.updateMorphTargets()
      rims.push({ weights: layer.morphTargetInfluences!, phase: base })
    }

    if (kind === 'bond') volume(g, r, kind)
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
    for (const { weights, phase } of rims) {
      weights[0] = Math.sin(0.86 * t + phase)
      weights[1] = Math.cos(0.64 * t + phase * 2)
    }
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
  return { energy, stream, wander, update }
}
