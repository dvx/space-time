import * as T from 'three'
import { top } from '@logic/formula'
import { between, pick, positive, type DetectorProduct, type planEvent } from './detector-layout'
import {
  addHalo,
  addSprite,
  clamp,
  dynamicBuffer,
  hue,
  luminous,
  OUTER_RING,
  radial,
  smooth,
  TAU,
  TRACK_STEPS,
} from './detector-shell'
import { nucleus, tint, type assets } from './orbits'
import { makeModel, type ParticleModel } from './nucleus'
import { spirit } from './spirit'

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

export type Emitter = ReturnType<typeof nucleus>

export interface Track {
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

export interface EventGroup {
  result: Emitter
  splitAt?: number
  marker?: T.Group
  model?: ParticleModel
}

const white = new T.Color(0xffffff)
const start = new T.Vector3()

interface TrackSystemOptions {
  event: T.Group
  fx: ReturnType<typeof assets>
  plan: ReturnType<typeof planEvent>
  outgoing: (DetectorProduct & { index: number })[]
  solo: boolean
  focal: number
  radius: number
  gate?: DetectorGate
}

export function buildTrackSystem({
  event,
  fx,
  plan,
  outgoing,
  solo,
  focal,
  radius,
  gate,
}: TrackSystemOptions) {
  const { bearing, paths, constituents, jetAxes } = plan
  const rand = Math.random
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
    const o: Track = {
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
  function addFragment(
    angle: number,
    bend: number,
    length: number,
    pitch: number,
    color: number,
    alpha: number,
    kind: 'fragment' | 'hot' = 'fragment',
  ) {
    const curve: T.Vector3[] = []
    const depthWave = between(-0.04, 0.04)
    for (let j = 0; j <= TRACK_STEPS; j++) {
      const u = j / TRACK_STEPS
      const r = length * (Math.abs(bend) < 0.01 ? u : Math.sin(u * bend) / bend)
      curve.push(
        radial(r, angle + bend * u, length * pitch * u + Math.sin(Math.PI * u) * depthWave),
      )
    }
    register(curve, color, alpha, kind, between(0.37, 0.86), rand() * 0.115)
  }

  for (const [angle, width, c, length, lean] of jetAxes) {
    const n = Math.round((solo ? 16 : 23) * between(0.7, 1.32))
    for (let i = 0; i < n; i++) {
      const drift = (rand() + rand() - 1) * width
      addFragment(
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
    addFragment(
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
    addFragment(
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
  addFragment(
    streakAngle,
    between(-0.1, 0.1),
    between(0.91, 1.035),
    between(-0.6, -0.16),
    0xff4935,
    0.95,
    'hot',
  )
  addFragment(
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
    track.spark = addSprite(event, fx.glint, 0xe2faff)
    track.spark.visible = false
  }

  function emitter(key: string, virtual = false) {
    const node = new T.Group()
    const shape = key ? nucleus(positive(key), fx, virtual) : spirit(fx.aura, true)
    if (!key) shape.scale.setScalar(2.18)
    node.add(shape)
    if (top(key) === '~') addHalo(node, fx.aura, focal)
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
    return Array.from({ length: TRACK_STEPS + 1 }, (_, j) => {
      const u = j / TRACK_STEPS
      return from
        .clone()
        .lerp(to, u)
        .addScaledVector(side, 4 * u * (1 - u))
    })
  }

  // Give the gate the same track, picking and light as a product without
  // putting it in the list of outcomes that can enter the player's proof.
  if (gate) {
    const gap = TAU / Math.max(1, paths.length)
    const angle = bearing + gap * (Math.floor(rand() * paths.length) + between(0.35, 0.65))
    const depth = between(0.16, 0.56) * (rand() < 0.5 ? 1 : -1)
    const end = gate.end.copy(radial(OUTER_RING, angle, depth))
    const path = bridge(start, end, between(-0.035, 0.035), between(-0.09, 0.09))
    const track = register(path, 0x97d7ff, 0.99, 'product', 1, 0.018, gateHit)
    event.add(gate.tip)
    attachTip(track, gate.tip)
  }

  outgoing.forEach(({ key, virtual, index }, i) => {
    const pair = constituents[i]
    const fork = pair.length === 2
    const { angle, ends, dir, flip } = paths[i]
    const distance = between(0.295, 0.445)
    const vertex = fork ? radial(distance, angle, between(0.135, 0.3) * dir) : start
    const splitAt = fork ? distance * 0.85 : 0.018
    // Every part of a fork returns the same hit, even when two products share an arm color.
    const hit = { product: index }
    const g: EventGroup = { result: emitter(key, virtual) }
    if (fork) {
      const symmetry = positive(key).endsWith('=')
      const stem = register(
        bridge(start, vertex, between(-0.03, 0.03), between(-0.055, 0.055)),
        top(key) === '~' ? 0xffca5c : symmetry ? tint('=') : 0xb0e9ff,
        0.82,
        'stem',
        splitAt,
        0.013,
        hit,
      )
      const mark = new T.Group()
      if (symmetry) {
        // Both ordered Symmetries and both Bonds can share this event.
        // Show the actual two loops at the fork, in the target's orientation.
        const model = makeModel(key, fx)
        model.open(1)
        model.root.scale.setScalar(1 / model.radius)
        // Dim the tracks directly behind the cores, especially on hover.
        const shade = addSprite(mark, fx.aura, 0x000000)
        shade.material.blending = T.NormalBlending
        shade.scale.setScalar(5.6)
        shade.renderOrder = 1
        model.root.traverse((node) => {
          node.layers.set(0)
          node.renderOrder = 2
        })
        mark.add(model.root)
        g.model = model
        stem.reach = 26
      } else {
        mark.add(addSprite(event, fx.aura, stem.c), addSprite(event, fx.glint, 0xd9f7ff))
        mark.children[0].scale.setScalar(2.35)
        mark.children[1].scale.set(3.4, 1.9, 1)
        if (top(key) === '~') addHalo(mark, fx.aura, focal)
      }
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

  // Batch the traces and endpoints separately.
  const count = tracks.length
  const stroke = dynamicBuffer(count * TRACK_STEPS * 2)
  const heads = dynamicBuffer(count)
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
  const ribbons = dynamicBuffer((accents.length + 3) * TRACK_STEPS * 6)
  const mesh = new T.Mesh(
    ribbons.g,
    new T.MeshBasicMaterial({ ...luminous, vertexColors: true, side: T.DoubleSide }),
  )
  mesh.material.forceSinglePass = true
  mesh.frustumCulled = false
  event.add(mesh)

  const tip = addSprite(event, fx.aura, 0xcafdff)
  const tangent = new T.Vector3()

  function ribbon(
    track: Track,
    slot: number,
    r: number,
    brightness: number,
    eyeDirection: T.Vector3,
  ) {
    const { curve, active, c } = track
    let idx = slot * TRACK_STEPS * 6
    const lit = slot >= accents.length ? white : c
    for (let j = 0; j < TRACK_STEPS; j++) {
      const a = curve[j]
      const b = j === active - 1 ? track.point : curve[j + 1]
      tangent.subVectors(b, a).cross(eyeDirection).normalize().multiplyScalar(r)
      const v = j < active ? brightness * (0.35 + (0.65 * j) / TRACK_STEPS) : 0
      for (let k = 0; k < 6; k++) {
        const p = k === 0 || k === 1 || k === 3 ? a : b
        const f = k === 0 || k === 3 || k === 5 ? 1 : -1
        ribbons.p.setXYZ(idx, p.x - f * tangent.x, p.y - f * tangent.y, p.z - f * tangent.z)
        ribbons.c.setXYZW(idx++, lit.r, lit.g, lit.b, v)
      }
    }
  }


  function updateTracks(
    t: number,
    hover: DetectorHit | null,
    picking: boolean,
    camera: T.PerspectiveCamera,
    eyeDirection: T.Vector3,
    project: (p: T.Vector3, dest: T.Vector2) => void,
  ) {
    tip.visible = false
    let extra = accents.length
    for (const [i, g] of groups.entries())
      if (g.marker && g.splitAt != null) {
        g.marker.visible = !g.result.visible && t > g.splitAt - 0.018
        const size = hover?.product === i ? 0.054 : 0.037
        const reveal = smooth((t - g.splitAt + 0.018) / 0.07)
        g.marker.scale.setScalar(size * reveal * (g.model ? 1.6 : 1))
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
      const f = progress * TRACK_STEPS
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
        const a = curve[j]
        const b = j === n - 1 ? point : curve[j + 1]
        project(a, projected[j])
        const row = (id * TRACK_STEPS + j) * 2
        const weight = intensity * (0.52 + (0.48 * (j + 1)) / n)
        stroke.p.setXYZ(row, a.x, a.y, a.z)
        stroke.p.setXYZ(row + 1, b.x, b.y, b.z)
        stroke.c.setXYZW(row, c.r, c.g, c.b, weight)
        stroke.c.setXYZW(row + 1, c.r, c.g, c.b, weight)
      }
      if (n < TRACK_STEPS)
        stroke.c.array.fill(0, (id * TRACK_STEPS + n) * 8, (id + 1) * TRACK_STEPS * 8)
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
        ribbon(o, extra++, stable ? 0.0035 : 0.0023, stable ? 0.78 : 0.56, eyeDirection)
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
      ribbon(o, j, r, gain, eyeDirection)
    })
    ribbons.g.setDrawRange(0, extra * TRACK_STEPS * 6)
    stroke.flush()
    heads.flush()
    ribbons.flush()
  }

  const results = tracks.filter((track) => isEndpoint(track.hit))
  const debris = tracks.filter((track) => !isEndpoint(track.hit))
  // A fork is a single product, but frame whichever arm the player picked.
  let pointed: Track | null = null

  function closest(candidates: Track[], x: number, y: number) {
    let best = Infinity
    let found: Track | null = null
    for (const track of candidates) {
      const { active: n, projected: p, hit, reach } = track
      const stable = isEndpoint(hit)
      if (n < 2) continue
      const end = p[n]
      const dist = Math.hypot(x - end.x, y - end.y)
      let score = dist < reach ? dist * (stable ? 0.3 : 0.63) - (stable ? 5 : 2) : Infinity
      for (let j = 0; j < n; j++) {
        const a = p[j]
        const b = p[j + 1]
        const dx = b.x - a.x
        const dy = b.y - a.y
        const u = clamp(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1))
        const q = Math.hypot(x - a.x - dx * u, y - a.y - dy * u)
        if (q < (stable ? 10 : 5)) score = Math.min(score, q)
      }
      if (score < best) {
        best = score
        found = track
      }
    }
    return found
  }

  function pickTrack(x: number, y: number): DetectorHit | null {
    if (!results.length) return null
    // A crossing fragment cannot steal a hit from a product.
    pointed = closest(results, x, y) ?? closest(debris, x, y)
    return pointed?.hit ?? null
  }

  function targetTrack(
    selected: DetectorHit,
    projectedRadius: (node: T.Object3D) => number,
  ) {
    if (!pointed || pointed.hit !== selected || pointed.active < 2) return null
    const { x, y } = pointed.projected[pointed.active]
    const node = pointed.tip ?? (selected.product == null ? null : groups[selected.product]?.marker)
    const r = node ? Math.max(pointed.reach, projectedRadius(node)) : pointed.reach
    return { x, y, r, outlineOnly: selected.gate }
  }

  function hideTip() {
    tip.visible = false
  }

  return {
    tracks,
    groups,
    traces,
    dots,
    mesh,
    updateTracks,
    pickTrack,
    targetTrack,
    hideTip,
  }
}

