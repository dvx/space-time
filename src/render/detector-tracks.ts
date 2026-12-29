import * as T from 'three'
import { top } from '@logic/formula'
import {
  between,
  isEndpoint,
  pick,
  positive,
  type DetectorHit,
  type DetectorProduct,
  type planEvent,
} from './detector-layout'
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
import { spirit } from './spirit'

export interface DetectorGate {
  tip: T.Group
  end: T.Vector3
  progress: number
}

export const gateHit: DetectorHit = { product: null, gate: true }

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
  midpoint?: { node: Emitter; index: number }
  tip?: Emitter
  spark?: T.Sprite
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
  const emitters: Emitter[] = []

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
      reach: kind === 'product' ? 28 : 9,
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

  function constituent(key: string, virtual = false) {
    const node = emitter(key, virtual)
    // Keep the smaller samples subordinate to the end result, even when
    // the result is an unresolved cloud. Clouds emit light per grain.
    node.traverse((part) => {
      if (part instanceof T.Sprite || part instanceof T.Points) part.material.opacity *= 0.47
      if (part instanceof T.Mesh && part.geometry instanceof T.InstancedBufferGeometry)
        part.geometry.instanceCount *= 0.5
    })
    return node
  }

  function bridge(from: T.Vector3, to: T.Vector3, bend: number, lift: number) {
    const side = new T.Vector3(from.y - to.y, to.x - from.x, 0).normalize().multiplyScalar(bend)
    side.z = lift
    const control = from.clone().lerp(to, 0.5).addScaledVector(side, 2)
    return new T.QuadraticBezierCurve3(from, control, to).getPoints(TRACK_STEPS)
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
    const { angle, spread, dir, flip } = paths[i]
    const depth = between(0.16, 0.52) * dir
    // Keep the single product in the gap between the two readout bands.
    const end = radial(between(0.762, 0.854) * (1 - depth / radius), angle, depth)
    const hit = { product: index }
    const result = emitter(key, virtual)
    emitters[index] = result
    if (!spread) {
      const path = bridge(start, end, -flip * dir * between(0.012, 0.067), between(-0.09, 0.09))
      attachTip(register(path, armColor(pair[0]), 0.99, 'product', 1, 0.018, hit), result)
      return
    }

    const splitAt = between(0.17, 0.34)
    const vertex = radial(splitAt * 0.88, angle + between(-1, 1) * spread, depth * splitAt)
    register(
      bridge(start, vertex, between(-0.035, 0.035), between(-0.055, 0.055)),
      top(key) === '~' ? 0xffca5c : 0xb0e9ff,
      0.82,
      'stem',
      splitAt,
      0.013,
      hit,
    )
    // Both beams share their ends. Vary the launch and return tangents once
    // per collision, keeping the wider bends on opposite sides of the chord.
    const across = radial(1, angle + Math.PI / 2)
    const drift = between(-0.48, 0.48)
    for (const [j, child] of pair.entries()) {
      const side = (j === 0 ? -1 : 1) * flip
      const bow = (side + drift) * Math.sin(spread) * between(0.44, 0.65)
      const skew = between(-0.78, 0.78)
      const launch = vertex.clone().lerp(end, between(-0.12, 0.35))
      const approach = vertex.clone().lerp(end, between(0.4, 1.04))
      launch.addScaledVector(across, bow * (1 + skew))
      approach.addScaledVector(across, bow * (1 - skew))
      launch.z += side * between(-0.08, 0.32)
      approach.z += side * between(-0.08, 0.32)
      const arc = new T.CubicBezierCurve3(vertex, launch, approach, end)
      const path = arc.getSpacedPoints(TRACK_STEPS)
      const arm = register(path, armColor(child), 0.92, 'product', 0.9, splitAt, hit)
      // Use the arc midpoint unless the bend would hide it in the detector band.
      let sample = TRACK_STEPS / 2
      const limit = between(0.44, 0.49)
      while (sample > 1 && Math.hypot(path[sample].x, path[sample].y) > limit) sample--
      const node = constituent(child, virtual)
      node.position.copy(path[sample])
      arm.midpoint = { node, index: sample }
      if (j === 0) attachTip(arm, result)
    }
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
  const delta = new T.Vector3()

  // Cut both the trace and its hover glow around the camera-facing sample.
  // Keep the continuous curve for picking, including the sample itself.
  function beamOpacity(track: Track, p: T.Vector3, eyeDirection: T.Vector3) {
    if (!track.midpoint) return 1
    const distance = delta
      .subVectors(p, track.midpoint.node.position)
      .projectOnPlane(eyeDirection)
      .length()
    return T.MathUtils.smoothstep(distance, 0.034, 0.048)
  }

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
      const from = v * beamOpacity(track, a, eyeDirection)
      const to = v * beamOpacity(track, b, eyeDirection)
      for (let k = 0; k < 6; k++) {
        const p = k === 0 || k === 1 || k === 3 ? a : b
        const f = k === 0 || k === 3 || k === 5 ? 1 : -1
        ribbons.p.setXYZ(idx, p.x - f * tangent.x, p.y - f * tangent.y, p.z - f * tangent.z)
        ribbons.c.setXYZW(idx++, lit.r, lit.g, lit.b, p === a ? from : to)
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
      const head = Math.min(u * 18, 1) * fade * (hot ? 1 : stable ? 0.22 : 0.44)
      heads.c.setXYZW(id, c.r, c.g, c.b, head * beamOpacity(o, point, eyeDirection))
      const intensity = o.alpha * (bright || stable ? 1 : (picking ? 0.39 : 0.75) + 0.25 * fade)
      for (let j = 0; j < n; j++) {
        const a = curve[j]
        const b = j === n - 1 ? point : curve[j + 1]
        project(a, projected[j])
        const row = (id * TRACK_STEPS + j) * 2
        const weight = intensity * (0.52 + (0.48 * (j + 1)) / n)
        stroke.p.setXYZ(row, a.x, a.y, a.z)
        stroke.p.setXYZ(row + 1, b.x, b.y, b.z)
        stroke.c.setXYZW(row, c.r, c.g, c.b, weight * beamOpacity(o, a, eyeDirection))
        stroke.c.setXYZW(row + 1, c.r, c.g, c.b, weight * beamOpacity(o, b, eyeDirection))
      }
      if (n < TRACK_STEPS)
        stroke.c.array.fill(0, (id * TRACK_STEPS + n) * 8, (id + 1) * TRACK_STEPS * 8)
      if (o.midpoint) {
        const { node, index } = o.midpoint
        const arrival = progress - index / TRACK_STEPS + 0.07
        node.visible = arrival > 0
        node.scale.setScalar(0.044 * smooth(arrival / 0.1))
        node.quaternion.copy(camera.quaternion)
      }
      if (stable && o.tip && o.spark) {
        const size = o.midpoint
          ? 0.078 * smooth((t - life) / (1 - life))
          : (0.043 + 0.035 * smooth(u / 0.75)) * smooth(u / 0.18)
        o.tip.visible = size > 0
        o.tip.position.copy(point)
        o.tip.quaternion.copy(camera.quaternion)
        o.tip.scale.setScalar(size)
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
  // The stem and both arms share a hit. Only the recombined tip owns its frame.
  const targets = new Map<DetectorHit, Track>()
  for (const track of tracks)
    if (track.tip || !isEndpoint(track.hit)) targets.set(track.hit, track)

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
      if (track.midpoint && n >= track.midpoint.index) {
        const point = p[track.midpoint.index]
        const d = Math.hypot(x - point.x, y - point.y)
        if (d < 14) score = Math.min(score, d * 0.3 - 3)
      }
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
    const pointed = closest(results, x, y) ?? closest(debris, x, y)
    return pointed?.hit ?? null
  }

  function targetTrack(
    selected: DetectorHit,
    projectedRadius: (node: T.Object3D) => number,
  ) {
    const pointed = targets.get(selected)
    if (!pointed || pointed.active < 2) return null
    const { x, y } = pointed.projected[pointed.active]
    const node = pointed.tip
    const r = node ? Math.max(pointed.reach, projectedRadius(node)) : pointed.reach
    return { x, y, r, outlineOnly: selected.gate }
  }

  function hideTip() {
    tip.visible = false
  }

  return {
    tracks,
    emitters,
    traces,
    dots,
    mesh,
    updateTracks,
    pickTrack,
    targetTrack,
    hideTip,
  }
}

