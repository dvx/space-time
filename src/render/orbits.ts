// The guide, moving particle and persistent ion trail all use the same orbit.
// Beams stay in separate trenches until the final approach to the middle track.
import * as T from 'three'
import { emission } from './plasma'
import { phase } from './phase'
import { parts } from '@logic/formula'

export type Textures = ReturnType<typeof assets>
export interface BeamInput {
  angle: number
  lane: number
  key: string
  virtual?: boolean
}
type RailAnchor = Pick<BeamInput, 'angle' | 'lane'>
type SamplePath = (t: number, out: T.Vector3) => T.Vector3
class BeamCurve extends T.Curve<T.Vector3> {
  constructor(private sample: SamplePath) {
    super()
  }
  getPoint(t: number, out = new T.Vector3()) {
    return this.sample(t, out)
  }
  getPointAt(t: number, out = new T.Vector3()) {
    return this.sample(t, out)
  }
}
const TAU = 2 * Math.PI,
  R = 3.12
const clamp = (x: number) => Math.max(0, Math.min(1, x))
const smooth = (x: number) => {
  x = clamp(x)
  return x * x * (3 - 2 * x)
}
const up = new T.Vector3(0, 1, 0)
const beam = {
  transparent: true,
  depthWrite: false,
  depthTest: true,
  toneMapped: false,
  blending: T.AdditiveBlending,
}
const white = new T.Color(1, 1, 1)

function material(color: T.ColorRepresentation, opacity = 1) {
  return new T.MeshBasicMaterial({ ...beam, color, opacity })
}

export function pointBuffer(
  parent: T.Object3D,
  n: number,
  texture: T.Texture,
  size: number,
  color: T.ColorRepresentation,
) {
  const geo = new T.BufferGeometry()
  const xyz = new T.BufferAttribute(new Float32Array(n * 3), 3)
  const rgba = new T.BufferAttribute(new Float32Array(n * 4), 4)
  xyz.setUsage(T.DynamicDrawUsage)
  rgba.setUsage(T.DynamicDrawUsage)
  const points = new T.Points(
    geo,
    new T.PointsMaterial({
      ...beam,
      map: texture,
      size,
      color,
      vertexColors: true,
    }),
  )
  geo.setAttribute('position', xyz)
  geo.setAttribute('color', rgba)
  points.frustumCulled = false
  parent.add(points)
  return {
    xyz,
    rgba,
    update() {
      xyz.needsUpdate = true
      rgba.needsUpdate = true
    },
  }
}

function sprite(group: T.Object3D, map: T.Texture, c: T.ColorRepresentation, s: number) {
  const m = new T.Sprite(new T.SpriteMaterial({ ...beam, map, color: c }))
  m.scale.setScalar(s)
  group.add(m)
  return m
}

function streak(
  group: T.Object3D,
  at: SamplePath,
  c: T.Color,
  aura: T.Texture,
  point: T.Texture,
  virtual = false,
) {
  const g = new T.Group()
  group.add(g)
  // The path has a fixed topology. Reveal just the moving section instead
  // of tessellating three new tubes every frame.
  const curve = new BeamCurve(at)
  const steps = 960,
    sides = 7
  const rgba = new T.BufferAttribute(new Float32Array((steps + 1) * (sides + 1) * 4), 4)
  rgba.setUsage(T.DynamicDrawUsage)
  const layers: [number, T.Color, number][] = [
    [0.0026, c.clone().lerp(white, 0.8), 0.95],
    [0.0052, c, 0.74],
    [0.013, c, 0.24],
    [0.034, c, 0.07],
  ]
  const tubes = layers.map(([r, col, alpha]) => {
    const geo = new T.TubeGeometry(curve, steps, r, sides, false)
    geo.setAttribute('color', rgba)
    const m = material(col, alpha)
    m.vertexColors = true
    const tube = new T.Mesh(geo, m)
    g.add(tube)
    const position = geo.getAttribute('position') as T.BufferAttribute
    position.setUsage(T.DynamicDrawUsage)
    return { geo, position, path: position.array.slice(), tip: 0 }
  })
  const head = sprite(g, aura, c, 0.23),
    core = sprite(g, aura, white, 0.095)
  const n = 76,
    glints = pointBuffer(g, n, point, 0.018, c.clone().lerp(white, 0.28))
  if (virtual) phase(g)
  const p = new T.Vector3()
  return (t: number, tail = 0.16) => {
    g.visible = t >= 0 && t < 1.18
    if (!g.visible) return

    const a = Math.max(0, Math.floor((t - tail) * steps)),
      b = Math.min(steps, Math.ceil(t * steps))
    // End the last segment at the actual head, even between samples.
    const stride = 3 * (sides + 1),
      mix = clamp(t * steps - b + 1)
    for (const tube of tubes) {
      const { geo, position, path, tip } = tube
      const end = b * stride
      if (tip) {
        position.array.set(path.subarray(tip, tip + stride), tip)
        position.addUpdateRange(tip, stride)
      }
      if (b) {
        for (let j = end; j < end + stride; j++)
          position.array[j] = T.MathUtils.lerp(path[j - stride], path[j], mix)
        position.addUpdateRange(end, stride)
      }
      tube.tip = end
      position.needsUpdate = true
      geo.setDrawRange(a * sides * 6, (b - a) * sides * 6)
    }
    for (let j = a; j <= b; j++) {
      const v = 1 - smooth((t - j / steps) / tail)
      for (let k = 0; k <= sides; k++) rgba.setXYZW(j * (sides + 1) + k, 1, 1, 1, v)
    }
    rgba.needsUpdate = true
    head.position.copy(at(t, p))
    core.position.copy(p)
    head.material.opacity = 0.84 * (1 - smooth((t - 1) / 0.08))
    core.material.opacity = 0.72 * (1 - smooth((t - 1) / 0.09))
    for (let j = 0; j < n; j++) {
      const frac = (j * 0.618034 + t * 1.58) % 1
      const sample = t - tail * frac
      at(clamp(sample), p)
      const d = 0.013 + 0.098 * frac
      glints.xyz.setXYZ(
        j,
        p.x + d * Math.sin(j * 9.15 + t * 9),
        p.y + d * Math.cos(j * 1.76 + t * 7),
        p.z + d * Math.cos(j * 4.71 + t * 12),
      )
      glints.rgba.setXYZW(j, 1, 1, 1, sample > 0 && sample < 1 ? (1 - frac) ** 1.5 : 0)
    }
    glints.update()
  }
}

function burst(
  group: T.Object3D,
  palette: T.Color[],
  glow: T.Texture,
  sheet: T.Texture,
  star: T.Texture,
  impact: T.Vector3,
) {
  const g = new T.Group()
  group.add(g)
  g.position.copy(impact)
  const pulse = sprite(g, glow, 0xa8d7ff, 1.8)
  const flare = sprite(g, star, 0xf1feff, 1.32)
  const plasma = sprite(g, sheet, white, 0.99)
  plasma.scale.y *= 200 / 224
  const count = 86
  const sparks = new T.InstancedMesh(new T.OctahedronGeometry(1), material(white), count)
  sparks.frustumCulled = false
  g.add(sparks)
  const p = new T.Object3D()
  const shards = Array.from({ length: count }, (_, j) => {
    const theta = j * 2.39996
    const v = new T.Vector3(Math.sin(theta), Math.cos(theta), 0.65 * Math.sin(j * 7.7)).normalize()
    const speed = 0.36 + 0.54 * (Math.sin(j * 12.02) * 0.5 + 0.5)
    const color = palette[j % palette.length].clone().lerp(white, (j % 5) * 0.17)
    sparks.setColorAt(j, color)
    return { v, speed, q: new T.Quaternion().setFromUnitVectors(up, v) }
  })
  sheet.repeat.set(1 / 7, 1 / 8)
  return (t: number) => {
    const u = clamp((t - 1) / 0.46)
    g.visible = t >= 1 && u < 1
    if (!g.visible) return
    // PixelFX plasma-explosion, 52 frames packed in a 7 x 8 sheet.
    const k = Math.min(51, Math.floor(u * 52))
    sheet.offset.set((k % 7) / 7, 1 - (Math.floor(k / 7) + 1) / 8)
    plasma.material.opacity = 0.84 * (1 - smooth(u / 0.8))
    const flash = 1 - smooth(u / 0.45)
    pulse.material.opacity = 0.97 * flash + 0.28 * (1 - u)
    flare.material.opacity = flash
    const dist = 1 - (1 - u) ** 3
    for (let j = 0; j < count; j++) {
      const { v, speed, q } = shards[j]
      p.position.copy(v).multiplyScalar(0.024 + speed * dist)
      p.position.y -= 0.21 * u * u
      p.quaternion.copy(q)
      p.scale.set(0.0048, 0.072 * speed * (1 - u) + 0.002, 0.0048).multiplyScalar(1 - u * 0.8)
      p.updateMatrix()
      sparks.setMatrixAt(j, p.matrix)
    }
    sparks.instanceMatrix.needsUpdate = true
    sparks.material.opacity = 1 - smooth((u - 0.17) / 0.81)
  }
}

export const spacing = 0.31
export function pos(angle: number, dy = 0, p = new T.Vector3(), beamHeight = 0.15, dr = 0) {
  const r = R + dr
  return p.set(r * Math.sin(angle), beamHeight + dy, r * Math.cos(angle))
}
export function assets(redraw: () => void, manager?: T.LoadingManager) {
  const loader = new T.TextureLoader(manager)
  const read = (file: string) => {
    const tex = loader.load('/assets/fx/' + file + '.png', redraw)
    tex.colorSpace = T.SRGBColorSpace
    return tex
  }
  const sheet = read('plasma-explosion')
  sheet.minFilter = T.LinearFilter
  sheet.generateMipmaps = false
  return {
    aura: read('circle_05'),
    point: read('circle_01'),
    star: read('light_02'),
    flux: read('light_03'),
    glint: read('star_06'),
    sheet,
  }
}
const colors: Record<string, number> = {
  A: 0xff756a,
  B: 0x6abdff,
  C: 0xffae59,
  D: 0xbd98ff,
  E: 0x4affb4,
  '&': 0xa7d8ff,
  '|': 0xdabaff,
  '>': 0x7edaff,
  '=': 0x8dffeb,
  '~': 0xffc052,
}
Object.assign(colors, { P: colors.A, Q: colors.B, R: colors.E, S: colors.D, T: colors.C })
export function tint(key: string) {
  return colors[key.slice(-1)] ?? 0xe5edff
}
export function nucleus(key: string, tex: Textures, virtual = false) {
  const node = new T.Group()
  const e = emission(node, tex, tint(key), 1.06)
  if (virtual) phase(node)
  node.userData.highlight = (on: boolean) => {
    e.far.material.opacity = on ? 0.42 : 0.125
    e.outer.material.opacity = on ? 0.71 : 0.35
    e.glint.material.opacity = on ? 0.62 : 0.18
    e.glint.scale.x = on ? 6.9 : 4.1
    e.body.scale.setScalar(on ? 1.22 : 1)
  }
  node.userData.highlight(false)
  return node
}
// Measure distance around the rail independently of time. Only the height
// changes on the final arc. The guide draws that same approach in advance.
export function approach(
  input: RailAnchor,
  target: number,
  u: number,
  out = new T.Vector3(),
  beamHeight = 0.15,
) {
  const { angle, lane } = input
  return pos(angle + (target - angle) * u, lane * spacing * (1 - u * u), out, beamHeight)
}
// Reuse the same circular geometry on successive passes. Two previous
// laps provide enough room for an unbroken trail across the wrap point.
const circuit = 3 * TAU
function pathPoint(
  input: RailAnchor,
  target: number,
  t: number,
  out: T.Vector3,
  beamHeight: number,
) {
  const delta = target - input.angle
  const distance = clamp(t) * (circuit + Math.abs(delta))
  if (distance < circuit)
    return pos(input.angle + Math.sign(delta) * distance, input.lane * spacing, out, beamHeight)
  return approach(
    input,
    target,
    delta ? clamp((distance - circuit) / Math.abs(delta)) : 1,
    out,
    beamHeight,
  )
}
export function shot(
  scene: T.Scene,
  tex: Textures,
  inputs: BeamInput[],
  target: number,
  mode: string,
  beamHeight = 0.15,
) {
  const group = new T.Group()
  scene.add(group)
  const hues = inputs.map((m) => new T.Color(tint(m.key)))
  // Roll once for the whole shot. Geometry varies without touching the
  // detector layout, the proof, or the time until the two beams meet.
  const laps = 6 + Math.floor(Math.random() * 5)
  const paths = inputs.map((m, i) => {
    const arc = Math.abs(target - m.angle)
    const curve: SamplePath = (t, out) => pathPoint(m, target, t, out, beamHeight)
    return { arc, curve, paint: streak(group, curve, hues[i], tex.aura, tex.point, m.virtual) }
  })
  const flash = burst(
    group,
    hues,
    tex.aura,
    tex.sheet,
    tex.star,
    pos(target, mode === 'collision' ? 0 : inputs[0].lane * spacing, undefined, beamHeight),
  )
  const branches =
    mode !== 'split'
      ? []
      : parts(inputs[0].key).map((f, i) => {
          const angle = 0.083 * Math.sign(target - inputs[0].angle)
          const color = new T.Color(tint(f.endsWith('~') ? f.slice(0, -1) : f))
          const curve: SamplePath = (u, out) =>
            pos(
              target + angle * u,
              inputs[0].lane * spacing + (i ? 1 : -1) * 0.12 * u,
              out,
              beamHeight,
            )
          return {
            color,
            curve,
            paint: streak(group, curve, color, tex.aura, tex.point, inputs[0].virtual),
          }
        })
  const point = new T.Vector3()
  return {
    frame(q: number, lights: T.PointLight[]) {
      for (let i = paths.length; i < lights.length; i++) lights[i].intensity = 0
      const u = clamp(q)
      // The distance curve has positive, increasing acceleration up to impact.
      const progress = u * (0.065 + u * (0.36 + 0.575 * u))
      const wake = 0.14 + 1.38 * smooth((u - 0.08) / 0.77)
      paths.forEach(({ curve, paint, arc }, i) => {
        const travel = progress * (laps * TAU + arc)
        const distance =
          travel >= laps * TAU
            ? circuit + travel - laps * TAU
            : travel < 2 * TAU
              ? travel
              : 2 * TAU + (travel % TAU)
        const t = q >= 1 ? q : distance / (circuit + arc)
        paint(t, (wake * TAU) / (circuit + arc))
        lights[i].position.copy(curve(clamp(t), point))
        lights[i].color.copy(q < 1 ? hues[i] : white)
        lights[i].intensity = q < 1 ? 1.32 : 4.2 * (1 - smooth((q - 1) / 0.25))
      })
      branches.forEach(({ color, curve, paint }, i) => {
        if (q < 1) {
          paint(-1)
          return
        }
        const u = clamp((q - 1) / 0.21)
        paint(u)
        lights[i].position.copy(curve(u, point))
        lights[i].color.copy(color)
        lights[i].intensity = 1.5 + 2.6 * (1 - u) ** 3
      })
      flash(branches.length ? 1 + (q - 1) * 2.25 : q)
    },
    clear() {
      group.removeFromParent()
      const geos = new Set<T.BufferGeometry>(),
        mats = new Set<T.Material>()
      group.traverse((o) => {
        if (o instanceof T.Mesh || o instanceof T.Points) geos.add(o.geometry)
        if (o instanceof T.Mesh || o instanceof T.Points || o instanceof T.Sprite)
          for (const material of [o.material].flat()) mats.add(material)
        if (o instanceof T.InstancedMesh) o.dispose()
      })
      for (const o of [...geos, ...mats]) o.dispose()
    },
  }
}
