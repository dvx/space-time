import { planEvent, between, pick, positive, type DetectorProduct } from './detector-layout'
import * as T from 'three'
import { nucleus, tint, type assets } from './orbits'
import { top } from '@logic/formula'
import { dissolve } from './dissolve'
import { spirit } from './spirit'
import { wormhole } from './wormhole'

export type { DetectorProduct }

const TAU = Math.PI * 2,
  clamp = (x: number) => Math.min(1, Math.max(0, x))
const smooth = (x: number) => {
  x = clamp(x)
  return x * x * (3 - 2 * x)
}
const radial = (r: number, a: number, z = 0) => new T.Vector3(r * Math.cos(a), r * Math.sin(a), z)
const luminous = {
  transparent: true,
  depthWrite: false,
  depthTest: false,
  blending: T.AdditiveBlending,
  toneMapped: false,
} as const
const white = new T.Color(0xffffff)
const hue = (c: T.ColorRepresentation) => new T.Color(c)
const steps = 36

// Generate one layout per collision.
type Emitter = ReturnType<typeof nucleus>
interface Track {
  id: number
  hit: DetectorHit
  reach: number
  hot: boolean
  stem: boolean
  curve: T.Vector3[]
  c: T.Color
  alpha: number
  life: number
  delay: number
  projected: T.Vector2[]
  point: T.Vector3
  active: number
  tip?: Emitter
  spark?: T.Sprite
}
interface EventGroup {
  result: Emitter
  splitAt?: number
  marker?: T.Group
}
interface DetectorFrame {
  t: number
  orbit: T.Quaternion
  w: number
  h: number
  hover?: DetectorHit | null
  origin?: { x: number; y: number } | null
  margin?: number
}
export interface DetectorHit {
  product: number | null
  gate?: true
}
export interface DetectorGate {
  tip: T.Group
  end: T.Vector3
  progress: number
}
export const gateHit: DetectorHit = { product: null, gate: true }
export function isEndpoint(hit?: DetectorHit | null) {
  return hit?.product != null || !!hit?.gate
}
// Hit testing uses the projected detector tracks.
export function makeDetector(
  fx: ReturnType<typeof assets>,
  {
    products = [],
    mode,
    annihilated = false,
    gate,
  }: {
    products?: DetectorProduct[]
    mode: string
    annihilated?: boolean
    gate?: DetectorGate
  },
) {
  // A long lens keeps the near and far rims close to the same size.
  const fov = 14,
    focal = Math.tan((16 * Math.PI) / 180) / Math.tan((fov * Math.PI) / 360)
  const radius = 4.52 * focal
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(fov, 1, 0.05, 24)
  camera.position.z = radius
  camera.updateMatrixWorld()
  const night = hue(0x000204)
  scene.background = night
  // As the camera recedes, dim the still-live vessel behind the expanding event.
  const shutter = new T.Mesh(
    new T.PlaneGeometry(20, 20),
    new T.MeshBasicMaterial({
      color: night,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    }),
  )
  shutter.position.z = -6
  shutter.renderOrder = -100
  camera.add(shutter)
  scene.add(camera)
  const event = new T.Group(),
    bands = new T.Group(),
    jets = new T.Group()
  scene.add(event)
  event.add(bands, jets)
  const rand = Math.random
  const solo = mode === 'solo'
  // The center belongs to the return. Keep proof indices intact when other
  // detector products (including editable clouds) follow it in the reading.
  const returnIndex = products.findIndex((p) => !!p.destination)
  const outgoing = products
    .map((p, index) => ({ ...p, index }))
    .filter((p) => p.index !== returnIndex)
  const { bearing, paths, constituents, jetAxes, signal } = planEvent(outgoing, solo)
  // Readout cells brighten around jet intersections.
  const cells: {
    r: number
    a: number
    width: number
    height: number
    depth: number
    z: number
    color: T.Color
  }[] = []
  const outerRing = 0.952
  const startAngle = rand() * TAU,
    sectors = pick([5, 6, 7, 8, 9])
  function cell(
    r: number,
    a: number,
    width: number,
    height: number,
    depth: number,
    z: number,
    color: number,
    strength: number,
  ) {
    cells.push({ r, a, width, height, depth, z, color: hue(color).multiplyScalar(strength) })
  }
  for (const [r, n, thick, z, color] of [
    [0.548, 216, 0.009, 0.11, 0x5fceca],
    [0.582, 120, 0.014, -0.065, 0x3ed2bb],
    [0.623, 136, 0.02, 0.045, 0x2ad394],
    [0.68, 192, 0.008, -0.15, 0x65f6bc],
    [0.91, 76, 0.012, -0.05, 0xb4c465],
    [outerRing, 60, 0.02, 0.06, 0xe7d75b],
    [1.009, 94, 0.009, 0.04, 0xf6d86b],
  ]) {
    const step = TAU / n,
      base = rand() * TAU
    const f = r > 0.8
    for (let i = 0; i < n; i++) {
      const a = i * step + base
      const hit = signal(a),
        gate = 0.5 + 0.5 * Math.sin(a * sectors + startAngle + 8 * r) * Math.cos(a * 4 - startAngle)
      const active = rand() < hit * 0.88 + gate * (f ? 0.31 : 0.47)
      if (!active && rand() < (f ? 0.68 : 0.4)) continue
      const gain = active ? between(0.22, 0.83) + hit * 0.34 : 0.035
      const depth = z
      cell(
        r,
        a,
        r * step * between(0.7, 0.97),
        thick * (active ? 1 : 0.35),
        0.032,
        depth,
        color,
        gain,
      )
      if (active && hit > 0.32) {
        const count = Math.round(hit * between(1, f ? 3 : 5))
        const rise = thick + 0.006
        for (let j = 0; j < count; j++)
          cell(
            r - (j + 1) * rise,
            a,
            r * step * 0.89,
            thick,
            0.04,
            depth + 0.016 * j,
            color,
            gain * between(0.36, 1.14),
          )
      }
    }
  }
  // Small returns in sparse sectors of the chamber.
  for (let i = 0; i < 75; i++) {
    const a = TAU * rand(),
      len = 0.009 + rand() ** 3 * 0.2
    cell(
      0.6 + len / 2,
      a,
      0.004 + rand() * 0.009,
      len,
      0.025,
      Math.round(Math.sin(a * 3) * 3) * 0.168,
      pick([0x34d290, 0x30aaae, 0x8bd682]),
      between(0.18, 0.54),
    )
  }
  // Layer translucent cones around each jet axis.
  const veilXYZ: number[] = [],
    veilRGBA: number[] = []
  // Closed cone sections around each 3D jet axis, visible edge-on as well as end-on.
  function fan(a: number, width: number, r: number, color: number, lean: number, alpha: number) {
    const c = hue(color),
      end = radial(r, a, r * lean)
    const side = radial(1, a + Math.PI / 2)
    const vertical = end.clone().normalize().cross(side)
    const edge = (u: number) =>
      end
        .clone()
        .addScaledVector(side, r * width * Math.cos(u))
        .addScaledVector(vertical, r * width * Math.sin(u))
    for (let i = 0; i < 42; i++) {
      const u = (TAU * i) / 42,
        v = (TAU * (i + 1)) / 42
      const x = edge(u),
        y = edge(v)
      const light = alpha * (0.62 + 0.38 * Math.sin(u - 0.36))
      veilXYZ.push(0, 0, 0, ...x.toArray(), ...y.toArray())
      veilRGBA.push(c.r, c.g, c.b, light * 0.63, c.r, c.g, c.b, light, c.r, c.g, c.b, light)
      veilXYZ.push(...end.toArray(), ...x.toArray(), ...y.toArray())
      veilRGBA.push(
        c.r,
        c.g,
        c.b,
        alpha * 0.35,
        c.r,
        c.g,
        c.b,
        alpha * 0.27,
        c.r,
        c.g,
        c.b,
        alpha * 0.27,
      )
    }
  }
  for (const [a, width, c, r, lean] of jetAxes) {
    fan(a, width * 1.31, r, c, lean, 0.58)
    fan(a - width * 0.17, width * 0.57, r * 0.97, c, lean + 0.05, 0.36)
    fan(a + width * 0.18, width * 0.32, r * 0.91, c, lean - 0.06, 0.24)
  }
  function geometry(xyz: ArrayLike<number>, rgba: ArrayLike<number>) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(rgba, 4))
    return g
  }
  const fanMesh = new T.Mesh(
    geometry(veilXYZ, veilRGBA),
    new T.MeshBasicMaterial({ ...luminous, vertexColors: true, side: T.DoubleSide }),
  )
  fanMesh.material.forceSinglePass = true
  jets.add(fanMesh)
  const tracks: Track[] = []
  const groups: EventGroup[] = []
  function register(
    curve: T.Vector3[],
    color: T.ColorRepresentation,
    alpha: number,
    kind: 'stem' | 'product' | 'hot' | 'fragment',
    life: number,
    delay: number,
    hit: DetectorHit = { product: null },
  ): Track {
    const o = {
      id: tracks.length,
      hit,
      reach: kind === 'stem' ? 17 : kind === 'product' ? 28 : 9,
      hot: kind === 'hot',
      stem: kind === 'stem',
      curve,
      c: hue(color),
      alpha,
      life,
      delay,
      projected: curve.map(() => new T.Vector2()),
      point: new T.Vector3(),
      active: 0,
    }
    tracks.push(o)
    return o
  }
  // Bend and pitch control each fragment trajectory.
  function add(
    angle: number,
    bend: number,
    length: number,
    pitch: number,
    color: number,
    alpha: number,
    kind: 'fragment' | 'hot' = 'fragment',
  ) {
    const curve = [],
      depthWave = between(-0.04, 0.04)
    for (let j = 0; j <= steps; j++) {
      const u = j / steps
      const radius = length * (Math.abs(bend) < 0.01 ? u : Math.sin(u * bend) / bend)
      curve.push(
        radial(radius, angle + bend * u, length * pitch * u + Math.sin(Math.PI * u) * depthWave),
      )
    }
    register(curve, color, alpha, kind, between(0.37, 0.86), rand() * 0.115)
  }
  for (const [angle, width, c, length, lean] of jetAxes) {
    const n = Math.round((solo ? 16 : 23) * between(0.7, 1.32))
    for (let i = 0; i < n; i++) {
      const drift = (rand() + rand() - 1) * width
      add(
        angle + drift,
        between(-0.12, 0.12),
        0.1 + rand() ** 1.26 * (length + 0.1),
        lean + between(-0.19, 0.19),
        pick([c, 0xedf9ff, 0xb9ffff, 0xffdf72]),
        between(0.27, 0.75),
        i === 0 ? 'hot' : 'fragment',
      )
    }
  }
  const fragments = Math.floor(solo ? between(37, 68) : between(54, 87))
  for (let i = 0; i < fragments; i++) {
    const a = rand() * TAU
    const k = Math.sign(rand() - 0.5) * (0.035 + rand() ** 2 * 1.37)
    add(
      a,
      k,
      between(0.07, 0.47),
      between(-1.2, 1.2),
      pick([0xffb03e, 0xffcd62, 0x6acace, 0xf2e6ac]),
      between(0.31, 0.76),
    )
  }
  const streaks = Math.floor(between(5, 12))
  for (let i = 0; i < streaks; i++) {
    const a = bearing + (TAU * (i + rand() * 0.89)) / streaks
    add(
      a,
      between(-0.22, 0.22),
      between(0.52, 0.89),
      between(-0.86, 0.86),
      pick([0xff7658, 0x29d2bc, 0xffde6b, 0x7bd8fc]),
      0.67,
      'hot',
    )
  }
  const streakAngle = rand() * TAU
  add(
    streakAngle,
    between(-0.1, 0.1),
    between(0.91, 1.035),
    between(-0.6, -0.16),
    0xff4935,
    0.95,
    'hot',
  )
  add(
    streakAngle + between(1.6, 4.65),
    between(-0.1, 0.1),
    between(0.91, 1.035),
    between(0.16, 0.6),
    0x4e9dff,
    0.84,
    'hot',
  )
  function attachTip(track: Track, node: Emitter) {
    track.tip = node
    node.visible = false
    track.spark = sprite(fx.glint, 0xe2faff)
    track.spark.visible = false
  }
  // Gold points mark outer inversions.

  function halo(parent: T.Object3D) {
    const points = [],
      colors = []
    for (let j = 0; j < 142; j++) {
      const a = j * 2.399963,
        r = 1.04 + 0.083 * Math.sin(19 * j) + 0.04 * Math.cos(3 * j)
      points.push(...radial(r, a, 0.12 * Math.cos(j * 1.62)).toArray())
      colors.push(1, 0.55 + 0.26 * Math.cos(j * 1.93), 0.08, 0.57 + 0.41 * Math.sin(j * 7.33))
    }
    const cloud = new T.Points(
      geometry(points, colors),
      new T.PointsMaterial({
        ...luminous,
        vertexColors: true,
        map: fx.aura,
        size: 0.032,
      }),
    )
    // Three's point diameter does not inherit the parent's scale.
    cloud.onBeforeRender = () => {
      cloud.material.size = parent.scale.x * 0.47 * focal
    }
    parent.add(cloud)
  }
  function emitter(key: string, virtual = false) {
    const node = new T.Group()
    const shape = key ? nucleus(positive(key), fx, virtual) : spirit(fx.aura, true)
    if (!key) shape.scale.setScalar(2.18)
    node.add(shape)
    if (top(key) === '~') halo(node)
    node.userData.key = key
    node.userData.highlight = shape.userData.highlight
    node.renderOrder = 3
    event.add(node)
    return node
  }
  const armColor = (key: string) => (key ? tint(positive(key)) : 0xbec4c9)
  function bridge(from: T.Vector3, to: T.Vector3, bend: number, lift: number) {
    // Anchor both ends at their measured positions.
    const side = new T.Vector3(from.y - to.y, to.x - from.x, 0).normalize().multiplyScalar(bend)
    side.z = lift
    return Array.from({ length: steps + 1 }, (_, j) => {
      const u = j / steps
      return from
        .clone()
        .lerp(to, u)
        .addScaledVector(side, 4 * u * (1 - u))
    })
  }
  const start = new T.Vector3()
  // Give the gate the same track, picking and light as a product without
  // putting it in the list of outcomes that can enter the player's proof.
  if (gate) {
    const gap = TAU / Math.max(1, paths.length)
    const angle = bearing + gap * (Math.floor(rand() * paths.length) + between(0.35, 0.65))
    const depth = between(0.16, 0.56) * (rand() < 0.5 ? 1 : -1)
    const end = gate.end.copy(radial(outerRing, angle, depth))
    const path = bridge(start, end, between(-0.035, 0.035), between(-0.09, 0.09))
    const track = register(path, 0x97d7ff, 0.99, 'product', 1, 0.018, gateHit)
    event.add(gate.tip)
    attachTip(track, gate.tip)
  }
  const portal = returnIndex < 0 ? null : wormhole(products[returnIndex].destinationColor ?? '#89c5ee')
  const center = new T.Vector2()
  const centerHit = { product: returnIndex }
  let hitRadius = 0
  if (portal) {
    // Focus the real inspection camera at the origin. The particle is only
    // revealed in inspection, never superimposed on the wormhole.
    const result = new T.Group()
    result.scale.setScalar(0.031)
    event.add(result)
    groups[returnIndex] = { result }
  }
  outgoing.forEach(({ key, virtual, index }, i) => {
    const pair = constituents[i],
      fork = pair.length === 2
    const { angle, ends, dir, flip } = paths[i]
    const distance = between(0.295, 0.445)
    const vertex = fork ? radial(distance, angle, between(0.135, 0.3) * dir) : start
    const splitAt = fork ? distance * 0.85 : 0.018
    // Every part of a fork returns the same hit, even when two products share an arm color.
    const hit = { product: index }
    const g: EventGroup = { result: emitter(key, virtual) }
    if (fork) {
      const stem = register(
        bridge(start, vertex, between(-0.03, 0.03), between(-0.055, 0.055)),
        top(key) === '~' ? 0xffca5c : 0xb0e9ff,
        0.82,
        'stem',
        splitAt,
        0.013,
        hit,
      )
      const mark = new T.Group()
      mark.add(sprite(fx.aura, stem.c), sprite(fx.glint, 0xd9f7ff))
      mark.children[0].scale.setScalar(2.35)
      mark.children[1].scale.set(3.4, 1.9, 1)
      if (top(key) === '~') halo(mark)
      mark.position.copy(vertex)
      event.add(mark)
      g.marker = mark
      g.splitAt = splitAt
      g.result.position.copy(vertex)
      g.result.scale.setScalar(0.073)
      g.result.visible = false
    }
    const endRadius = between(0.762, 0.854)
    for (const [j, child] of pair.entries()) {
      const side = (j === 0 ? -1 : 1) * flip
      const depth = fork ? vertex.z + side * between(0.23, 0.43) : between(0.16, 0.52) * dir
      // Keep live tips in the gap between the two readout bands.
      const end = radial(endRadius * (1 - depth / radius), ends[j], depth)
      const path = bridge(vertex, end, between(0.012, 0.067) * side * dir, between(-0.09, 0.09))
      const o = register(path, armColor(child), 0.99, 'product', 1, splitAt, hit)
      attachTip(o, fork ? emitter(child, virtual) : g.result)
    }
    groups[index] = g
  })
  const animated = outgoing.some(({ key, parts, virtual }) => virtual || !key || parts?.includes(''))
  let settled: DetectorFrame | null = null
  function resolve(i: number | null) {
    settled = null
    for (const [j, g] of groups.entries()) {
      if (g.marker) {
        g.result.visible = j === i
        g.result.quaternion.copy(camera.quaternion)
        g.marker.visible = j !== i
      }
    }
    return i == null ? null : (groups[i]?.result ?? null)
  }
  // Place deposits at layer intersections.
  for (const { curve, hot, hit } of tracks) {
    if (!hot && !isEndpoint(hit)) continue
    for (const r of [0.581, 0.617, 0.681, 0.945]) {
      if (hit.gate && r === 0.945) continue // The particle occupies this cell.
      const p = curve.find((q) => Math.hypot(q.x, q.y) >= r)
      if (!p) continue
      const a = Math.atan2(p.y, p.x)
      cell(r, a, 0.032, 0.018, 0.024, p.z, r < 0.8 ? 0x4cf3ac : 0xffec64, 0.96)
      cell(r - 0.017, a, 0.023, 0.011, 0.022, p.z, r < 0.8 ? 0x65b780 : 0xf4a624, 0.68)
    }
  }
  const unit = new T.BoxGeometry(),
    bar = new T.Object3D()
  const readout = new T.InstancedMesh(
    unit,
    new T.MeshBasicMaterial({ toneMapped: false, transparent: true, depthWrite: false }),
    cells.length,
  )
  cells.forEach(({ r, a, width, height, depth, z, color }, i) => {
    bar.position.copy(radial(r, a, z))
    bar.rotation.z = a
    bar.scale.set(height, width, depth)
    bar.updateMatrix()
    readout.setMatrixAt(i, bar.matrix)
    readout.setColorAt(i, color)
  })
  bands.add(readout)
  // Longitudinal layers overlap in the transverse view.
  const layers: {
    r: number
    a: number
    z: number
    col: number
    wide: number
    high: number
    deep: number
    light: number
  }[] = []
  for (const [r, n, col] of [
    [0.615, 90, 0x2acea6],
    [0.98, 64, 0xd8c657],
  ]) {
    for (let j = -5; j <= 5; j++)
      for (let k = 0; k < n; k++) {
        if (Math.abs(j) !== 5 && k % 6 && rand() > 0.115) continue
        const a = (k * TAU) / n
        const d = Math.abs(j) === 5
        const hit = rand() < signal(a) * 0.59
        layers.push({
          r,
          a,
          z: j * 0.168,
          col,
          wide: ((r * TAU) / n) * (d ? 0.77 : 0.61),
          high: hit ? 0.023 : 0.006,
          deep: hit ? 0.056 : d ? 0.02 : 0.012,
          light: hit ? between(0.28, 0.72) : d ? 0.18 : 0.092,
        })
      }
  }
  const barrel = new T.InstancedMesh(unit, new T.MeshBasicMaterial({ ...luminous }), layers.length)
  layers.forEach(({ r, a, z, col, wide, high, deep, light }, i) => {
    bar.position.copy(radial(r, a, z))
    bar.rotation.z = a
    bar.scale.set(high, wide, deep)
    bar.updateMatrix()
    barrel.setMatrixAt(i, bar.matrix)
    barrel.setColorAt(i, hue(col).multiplyScalar(light))
  })
  bands.add(barrel)
  // Batch the traces and endpoints separately.
  const count = tracks.length
  function buffer(n: number) {
    const g = geometry(new Float32Array(n * 3), new Float32Array(n * 4))
    const p = g.getAttribute('position') as T.BufferAttribute,
      c = g.getAttribute('color') as T.BufferAttribute
    p.setUsage(T.DynamicDrawUsage)
    c.setUsage(T.DynamicDrawUsage)
    return {
      g,
      p,
      c,
      flush() {
        p.needsUpdate = true
        c.needsUpdate = true
      },
    }
  }
  const stroke = buffer(count * steps * 2),
    heads = buffer(count)
  const traces = new T.LineSegments(
    stroke.g,
    new T.LineBasicMaterial({ ...luminous, vertexColors: true }),
  )
  const dots = new T.Points(
    heads.g,
    new T.PointsMaterial({ ...luminous, vertexColors: true, map: fx.aura, size: 0.175 * focal }),
  )
  traces.frustumCulled = false
  dots.frustumCulled = false
  event.add(traces, dots)
  // The few energetic branches have a fine bright centre and wider falloff.
  const accents = tracks.filter((o) => o.hot || isEndpoint(o.hit))
  // A hovered fork adds one bright core along its stem and each arm.
  const ribbons = buffer((accents.length + 3) * steps * 6)
  const mesh = new T.Mesh(
    ribbons.g,
    new T.MeshBasicMaterial({ ...luminous, vertexColors: true, side: T.DoubleSide }),
  )
  mesh.material.forceSinglePass = true
  mesh.frustumCulled = false
  event.add(mesh)
  const burn = annihilated ? dissolve(event, fanMesh, traces, dots, mesh, tracks) : null
  const eyeDirection = new T.Vector3(),
    tangent = new T.Vector3()
  function ribbon(track: Track, slot: number, r: number, brightness: number) {
    const { curve, active, c } = track
    let start = slot * steps * 6
    const lit = slot >= accents.length ? white : c
    for (let j = 0; j < steps; j++) {
      const a = curve[j],
        b = j === active - 1 ? track.point : curve[j + 1]
      tangent.subVectors(b, a).cross(eyeDirection).normalize().multiplyScalar(r)
      const v = j < active ? brightness * (0.35 + (0.65 * j) / steps) : 0
      for (let k = 0; k < 6; k++) {
        const p = k === 0 || k === 1 || k === 3 ? a : b
        const f = k === 0 || k === 3 || k === 5 ? 1 : -1
        ribbons.p.setXYZ(start, p.x - f * tangent.x, p.y - f * tangent.y, p.z - f * tangent.z)
        ribbons.c.setXYZW(start++, lit.r, lit.g, lit.b, v)
      }
    }
  }
  function sprite(map: T.Texture, color: T.ColorRepresentation) {
    const m = new T.Sprite(new T.SpriteMaterial({ ...luminous, map, color }))
    event.add(m)
    return m
  }
  const core = sprite(fx.aura, 0xf4f8ff),
    haze = sprite(fx.aura, annihilated ? 0xff7226 : solo ? 0xff945b : 0x60aefd)
  const flash = sprite(fx.glint, 0xecfcff),
    tip = sprite(fx.aura, 0xcafdff)
  const matrix = new T.Matrix4(),
    v = new T.Vector3()
  let focalPixels = 0
  function projectedRadius(node: T.Object3D) {
    v.copy(node.position).applyMatrix4(event.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
    return (node.scale.x * focalPixels) / -v.z
  }
  function update(frame: DetectorFrame) {
    const { orbit, w, h, hover = null, origin = null, margin = 0 } = frame
    const t = clamp(frame.t)
    // Reuse settled tracks and their projected hit areas, never the rendered particles.
    // The orbit mutates in place, so compare against the camera's last copy.
    if (
      t === 1 &&
      settled?.w === w &&
      settled.h === h &&
      settled.margin === frame.margin &&
      settled.hover === frame.hover &&
      camera.quaternion.equals(orbit)
    )
      return
    settled = t === 1 ? frame : null
    const pull = smooth(t / 0.51),
      dark = smooth(t / 0.166)
    camera.aspect = w / h
    camera.quaternion.copy(orbit)
    eyeDirection.set(0, 0, 1).applyQuaternion(orbit)
    // Pull away once at entry. Dragging only rotates the eye about the event.
    const distance = ((0.98 * focal + (radius - 0.98 * focal) * pull) * h) / (h - margin * pull)
    camera.position.copy(eyeDirection).multiplyScalar(distance)
    camera.updateProjectionMatrix()
    focalPixels = (h * camera.projectionMatrix.elements[5]) / 2
    // Start on the projected impact point.
    camera.projectionMatrix.elements[8] = -(origin?.x || 0) * (1 - pull)
    camera.projectionMatrix.elements[9] = -(origin?.y || 0) * (1 - pull) - (margin * pull) / h
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    camera.updateMatrixWorld(true)
    shutter.visible = !!origin && dark < 1
    shutter.material.opacity = dark
    scene.background = shutter.visible ? null : night
    barrel.material.opacity = 0.43 * smooth(t / 0.47)
    barrel.visible = barrel.material.opacity > 0.001
    event.updateMatrixWorld(true)
    matrix
      .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      .multiply(event.matrixWorld)
    function project(p: T.Vector3, dest: T.Vector2) {
      v.copy(p).applyMatrix4(matrix)
      dest.set((1 + v.x) * w * 0.5, (1 - v.y) * h * 0.5)
    }
    burn?.(t)
    const picking = isEndpoint(hover)
    bands.scale.setScalar(0.44 + 0.56 * smooth(t / 0.53))
    const dim = annihilated ? 1 - 0.66 * smooth((t - 0.44) / 0.39) : 1
    readout.material.opacity = (picking ? 0.61 : 0.91) * smooth((t - 0.145) / 0.38) * dim
    barrel.material.opacity *= picking ? 0.63 : 1
    jets.scale.setScalar(0.012 + 0.988 * smooth(t / (annihilated ? 0.33 : 0.62)))
    fanMesh.material.opacity =
      (picking ? 0.39 : 0.86) * smooth(t / 0.13) * (1 - 0.1 * smooth((t - 0.62) / 0.38))
    const shock = 1 - smooth(t / 0.29)
    core.scale.setScalar(0.042 + shock * 0.17)
    core.material.opacity = 0.98
    haze.scale.setScalar(0.41 + shock * 0.39)
    haze.material.opacity = 0.19 + 0.69 * shock
    flash.scale.set(0.16 + shock * 0.49, 0.12 + shock * 0.26, 1)
    flash.material.opacity = 0.57 + 0.43 * shock
    tip.visible = false
    if (portal) {
      const opening = smooth(t / 0.53)
      for (const light of [core, haze, flash]) {
        light.visible = opening < 1
        light.material.opacity *= 1 - opening
      }
      project(start, center)
      hitRadius = portal.place(h, bands.scale.x, dark, hover === centerHit)
    }
    if (annihilated) {
      traces.visible = dots.visible = mesh.visible = t < 1
      if (t === 1) return
    }
    let extra = accents.length
    for (const [i, g] of groups.entries())
      if (g.marker && g.splitAt != null) {
        g.marker.visible = !g.result.visible && t > g.splitAt - 0.018
        const size = hover?.product === i ? 0.054 : 0.037
        g.marker.scale.setScalar(size * smooth((t - g.splitAt + 0.018) / 0.07))
        g.marker.quaternion.copy(camera.quaternion)
        g.result.quaternion.copy(camera.quaternion)
      }
    for (const o of tracks) {
      const { curve, id, hot, stem, c, life, delay, point, projected } = o
      const stable = isEndpoint(o.hit)
      const u = clamp((t - delay) / (life - delay))
      const progress = stable ? 1 - (1 - u) ** 1.55 : 1 - (1 - u) ** 2
      if (gate && o.hit.gate) gate.progress = progress
      const fade = stable && !stem ? 1 : 1 - smooth((t - life * 0.78) / 0.24)
      const bright = hover === o.hit
      const f = progress * steps
      const n = Math.ceil(f)
      o.active = n
      point.copy(curve[Math.max(0, n - 1)]).lerp(curve[n], f - Math.max(0, n - 1))
      project(point, projected[n])
      heads.p.setXYZ(id, point.x, point.y, point.z)
      heads.c.setXYZW(
        id,
        c.r,
        c.g,
        c.b,
        Math.min(u * 18, 1) * fade * (hot ? 1 : stable ? 0.22 : 0.44),
      )
      const intensity = o.alpha * (bright || stable ? 1 : (picking ? 0.39 : 0.75) + 0.25 * fade)
      for (let j = 0; j < n; j++) {
        const a = curve[j],
          b = j === n - 1 ? point : curve[j + 1]
        project(a, projected[j])
        const row = (id * steps + j) * 2
        const weight = intensity * (0.52 + (0.48 * (j + 1)) / n)
        stroke.p.setXYZ(row, a.x, a.y, a.z)
        stroke.p.setXYZ(row + 1, b.x, b.y, b.z)
        stroke.c.setXYZW(row, c.r, c.g, c.b, weight)
        stroke.c.setXYZW(row + 1, c.r, c.g, c.b, weight)
      }
      if (n < steps) stroke.c.array.fill(0, (id * steps + n) * 8, (id + 1) * steps * 8)
      if (stable && o.tip && o.spark) {
        o.tip.visible = u > 0
        o.tip.position.copy(point)
        o.tip.quaternion.copy(camera.quaternion)
        o.tip.scale.setScalar((0.043 + 0.035 * smooth(u / 0.75)) * smooth(u / 0.18))
        o.tip.userData.highlight?.(bright)
        o.spark.visible = bright && !!o.tip.userData.key
        if (o.spark.visible) {
          o.spark.position.copy(point)
          o.spark.scale.set(0.24, 0.32, 1)
          o.spark.material.rotation = Math.PI * 0.26
          o.spark.material.opacity = 0.55
        }
      }
      if (bright && n) {
        ribbon(o, extra++, stable ? 0.0035 : 0.0023, stable ? 0.78 : 0.56)
      }
      if (bright && !stable) {
        tip.visible = true
        tip.position.copy(point)
        tip.scale.setScalar(0.075)
        tip.material.opacity = 0.62
      }
    }
    accents.forEach((o, j) => {
      const marked = isEndpoint(o.hit) && hover === o.hit
      const r = marked ? 0.009 : o.stem ? 0.0036 : o.hot ? 0.0026 : 0.0058
      const gain = marked ? 0.93 : o.stem ? 0.72 : o.hot ? (picking ? 0.29 : 0.48) : 0.82
      ribbon(o, j, r, gain)
    })
    ribbons.g.setDrawRange(0, extra * steps * 6)
    stroke.flush()
    heads.flush()
    ribbons.flush()
  }
  const results = tracks.filter((track) => isEndpoint(track.hit))
  const debris = tracks.filter((track) => !isEndpoint(track.hit))
  // A fork is a single product, but frame whichever arm the player picked.
  let pointed: Track | null = null
  function closest(candidates: Track[], x: number, y: number) {
    let best = Infinity,
      found: Track | null = null
    for (const track of candidates) {
      const { active: n, projected: p, hit, reach } = track
      const stable = isEndpoint(hit)
      if (n < 2) continue
      const end = p[n],
        dist = Math.hypot(x - end.x, y - end.y)
      let score = dist < reach ? dist * (stable ? 0.3 : 0.63) - (stable ? 5 : 2) : Infinity
      for (let j = 0; j < n; j++) {
        const a = p[j],
          b = p[j + 1],
          dx = b.x - a.x,
          dy = b.y - a.y
        const t = clamp(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1))
        const q = Math.hypot(x - a.x - dx * t, y - a.y - dy * t)
        if (q < (stable ? 10 : 5)) score = Math.min(score, q)
      }
      if (score < best) {
        best = score
        found = track
      }
    }
    return found
  }
  function hit(x: number, y: number): DetectorHit | null {
    if (portal && Math.hypot(x - center.x, y - center.y) <= hitRadius) return centerHit
    if (!results.length) return null
    // A crossing fragment cannot steal a hit from a product.
    pointed = closest(results, x, y) ?? closest(debris, x, y)
    return pointed?.hit ?? null
  }
  function target(selected: DetectorHit | null) {
    if (!selected) return null
    if (selected === centerHit) return { x: center.x, y: center.y, r: hitRadius, outlineOnly: true }
    if (!pointed || pointed.hit !== selected || pointed.active < 2) return null
    const { x, y } = pointed.projected[pointed.active]
    const node = pointed.tip ?? (selected.product == null ? null : groups[selected.product]?.marker)
    const r = node ? Math.max(pointed.reach, projectedRadius(node)) : pointed.reach
    return { x, y, r, outlineOnly: selected.gate }
  }
  function draw(renderer: T.WebGLRenderer, collapse = 0) {
    if (portal) portal.draw(renderer, scene, camera, 0, collapse)
    else renderer.render(scene, camera)
  }
  function dispose() {
    portal?.dispose()
    scene.traverse((o) => {
      if (o instanceof T.Mesh || o instanceof T.Line || o instanceof T.Points) o.geometry.dispose()
      if ('material' in o && o.material instanceof T.Material) o.material.dispose()
      if (o instanceof T.InstancedMesh) o.dispose()
    })
    scene.clear()
  }
  return { scene, camera, update, draw, lens: portal?.draw, animated, hit, target, dispose, resolve }
}
