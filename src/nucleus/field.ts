import type { Textures } from '@render/orbits'
import * as T from 'three'

export interface FieldInput {
  // Omit flow for normal SYNTH, use zero for unassigned metaparticles.
  flow?: number
  center?: { x: number; y: number }
  mouse: { x: number; y: number }
  dragging: boolean
  valid: boolean
  invalid: boolean
  empty: boolean
  attachment: T.Vector3 | null
}

// A dipole's field lines have r = L sin²(theta). In the Synth they form
// two loose sprays of open arcs. The gaps keep shells and orbits legible.
// See sources.txt for the dipole geometry and Three.js attractor example.
const tau = 2 * Math.PI
const smooth = T.MathUtils.smoothstep
const fraction = (n: number) => n - Math.floor(n)
const mint = new T.Color(0x55f0b1),
  vermilion = new T.Color(0xff3626)
const poles = new T.Color(0x70e7d7),
  outer = new T.Color(0x5399ea)
const common = {
  transparent: true,
  vertexColors: true,
  blending: T.AdditiveBlending,
  depthWrite: false,
  toneMapped: false,
}

function buffer<M extends T.Material>(group: T.Group, n: number, material: M, isLine = false) {
  const g = new T.BufferGeometry()
  const pos = new T.BufferAttribute(new Float32Array(3 * n), 3).setUsage(T.DynamicDrawUsage)
  const rgba = new T.BufferAttribute(new Float32Array(4 * n), 4).setUsage(T.DynamicDrawUsage)
  g.setAttribute('position', pos)
  g.setAttribute('color', rgba)
  const cloud = isLine ? new T.LineSegments(g, material) : new T.Points(g, material)
  cloud.frustumCulled = false
  group.add(cloud)
  return {
    pos,
    rgba,
    material,
    update() {
      pos.needsUpdate = rgba.needsUpdate = true
    },
  }
}

export function magneticField(scene: T.Scene, fx: Textures, compact = false) {
  const strands = compact ? 28 : 54,
    steps = compact ? 36 : 56,
    followers = compact ? 20 : 39
  const count = strands * followers
  const arcColor = new T.Color(),
    beadColor = new T.Color()
  const root = new T.Group()
  root.name = 'Synth magnetic field'
  scene.add(root)
  const arcs = buffer(root, 2 * steps * strands, new T.LineBasicMaterial(common), true)
  const dust = buffer(root, count, new T.PointsMaterial({ ...common, map: fx.aura }))
  const sparks = buffer(root, count, new T.PointsMaterial({ ...common, map: fx.aura }))
  // Leave the layout in place while the operator edits the model.
  let seed = 853
  const rand = () => {
    seed = (1664525 * seed + 1013904223) >>> 0
    return seed / 4294967296
  }
  const paths = Array.from({ length: strands }, (_, i) => {
    const phase = rand() * tau,
      length = 0.87 + 0.81 * rand()
    return {
      phase,
      length,
      azimuth: i * 2.399963,
      rate: 0.054 + 0.041 * rand(),
      tint: poles.clone().lerp(outer, (length - 0.87) * 0.96),
      gain: 0.35 + rand() * 0.65,
    }
  })
  const beads = Array.from({ length: count }, (_, i) => {
    const haze = i % 4 === 0
    const spread = haze ? 0.22 : 0.012 + rand() * 0.042
    return {
      offset: rand(),
      dx: (rand() - rand()) * spread,
      dy: (rand() - rand()) * spread,
      brightness: (haze ? 0.4 : 1) * (0.09 + rand() ** 3 * 0.83),
      speed: rand() * 0.5 + 0.75,
      phase: rand() * tau,
      offset3: new T.Vector3(),
      velocity: new T.Vector3(),
    }
  })
  const cursor = new T.Vector3(),
    focus = new T.Vector3(),
    dir = new T.Vector3(),
    spin = new T.Vector3()
  const local = new T.Vector3(),
    axis = new T.Vector3(0.12, 0.37, 0.92).normalize()
  const line = new Float32Array((steps + 1) * 4)
  let last: number | null = null,
    travel = 0,
    time = 0,
    pull = 0,
    catchLight = 0,
    pulse = 1,
    reverse = false
  function release(removing: boolean) {
    pulse = 0
    reverse = removing
  }
  // Adapt Three.js Attractors Particles to WebGL2. Integrate offsets from
  // the stream, with a spring back to it after the hand lets go.
  function attract(
    bead: (typeof beads)[number],
    x: number,
    y: number,
    z: number,
    dt: number,
    damping: number,
  ) {
    const { offset3: q, velocity: v } = bead
    dir.set(focus.x - x - q.x, focus.y - y - q.y, focus.z - z - q.z)
    const d2 = dir.lengthSq() + 0.055
    const force = (3.7 * pull) / (d2 * (1 + d2 * 4))
    spin.crossVectors(axis, dir)
    v.addScaledVector(dir, (force * dt) / Math.sqrt(d2))
      .addScaledVector(spin, 2.75 * force * dt)
      .addScaledVector(q, -48 * dt)
      .clampLength(0, 3.6)
      .multiplyScalar(damping)
    q.addScaledVector(v, dt)
  }
  function draw(
    eye: T.PerspectiveCamera,
    w: number,
    h: number,
    r: number,
    now: number,
    still: boolean,
    input: FieldInput,
  ) {
    const { mouse, dragging, valid, empty, attachment, invalid } = input
    const dt = still ? 0 : Math.min(0.05, Math.max(0, (now - (last ?? now)) * 0.001))
    last = now
    time += dt
    const analysis = input.flow !== undefined
    const flow = input.flow || 1
    // Preserve particle positions when the direction reverses.
    travel += dt * flow
    pulse = still ? 1 : Math.min(1, pulse + dt * 1.9)
    const depth = 1.94,
      unit = (2 * depth) / (h * eye.projectionMatrix.elements[5])
    root.scale.setScalar(unit * r)
    const cx = input.center?.x ?? w * 0.5,
      cy = input.center?.y ?? h * 0.391
    root.position.copy(
      local.set((cx - w * 0.5) * unit, (h * 0.5 - cy) * unit, -depth).applyMatrix4(eye.matrixWorld),
    )
    root.quaternion.copy(eye.quaternion)
    // Only the dust moves under the pointer. The underlying part being
    // picked stays in place, including small satellites inside a compound.
    cursor.set((mouse.x - cx) / r, (cy - mouse.y) / r, 0.06)
    const distance = cursor.length()
    const strength = invalid
      ? 0
      : valid
        ? 1
        : dragging
          ? 1 - smooth(distance, 1.32, 2.25)
          : 0.08 * (1 - smooth(distance, 0.1, 1.25))
    if (attachment) cursor.copy(attachment)
    cursor.clampLength(0, 1.8)
    const response = still ? 1 : 1 - Math.exp(-dt * 18)
    focus.lerp(cursor, response)
    pull += (strength - pull) * response
    catchLight += ((valid ? 1 : 0) - catchLight) * response
    const ripple = Math.sin(pulse * Math.PI),
      wake = reverse ? 1 - pulse : pulse
    const damping = Math.pow(0.9, dt * 60)
    const brightness =
      (compact ? 3.65 : empty ? 1.72 : analysis ? 2.04 : 1.38) + pull * 0.65 + catchLight * 0.3
    const highlight = flow < 0 ? mint : vermilion
    const speed = analysis ? 1.95 : 1
    const angle = 0.1 + 0.052 * Math.sin(time * 0.39)
    const co = Math.cos(angle),
      si = Math.sin(angle)
    dust.material.size = unit * r * 0.032 * eye.projectionMatrix.elements[5]
    sparks.material.size = unit * r * 0.085 * eye.projectionMatrix.elements[5]
    for (let i = 0; i < strands; i++) {
      const path = paths[i]
      arcColor.copy(path.tint).lerp(highlight, input.flow ? 0.96 : 0)
      beadColor.copy(path.tint).lerp(highlight, input.flow ? 0.98 : 0)
      const crest = still ? 0.5 : fraction(travel * 0.39 + 0.5 + 0.026 * Math.sin(path.phase))
      const az = path.azimuth + 0.17 * Math.sin(time * 0.31 + path.phase) + time * 0.043
      const u = Math.cos(az),
        v = Math.sin(az)
      const reach = path.length * (1 + 0.025 * Math.sin(time * 0.94 + path.phase))
      const level = (0.32 + 0.68 * Math.abs(u)) * (0.78 + 0.22 * v) * path.gain
      for (let k = 0; k <= steps; k++) {
        const t = k / steps,
          theta = 0.34 + t * (Math.PI - 0.68)
        const s = Math.sin(theta),
          radius = reach * s * s
        const wave = Math.exp(-90 * (t - wake) ** 2) * ripple
        const side = radius * s * (1 + 0.044 * wave)
        const dx = side * u
        const dy = radius * Math.cos(theta) * 1.24 + 0.1 * side * v
        let x = co * dx - si * dy,
          y = si * dx + co * dy,
          z = side * v * 0.48
        const d2 = (focus.x - x) ** 2 + (focus.y - y) ** 2
        const bend = (pull * 0.52) / (1 + 4.8 * d2)
        x += (focus.x - x) * bend
        y += (focus.y - y) * bend
        z += (focus.z - z) * bend
        const fade = smooth(t, 0.015, 0.2) * (1 - smooth(t, 0.8, 0.985))
        const peak = input.flow ? Math.exp(-330 * (t - crest) ** 2) : 0
        const energy = fade * level * (brightness + 3.5 * wave + 1.8 * bend + 3.15 * peak)
        const j = k * 4
        line[j] = x
        line[j + 1] = y
        line[j + 2] = z
        line[j + 3] = energy
        const flicker = Math.sin(time * 1.55 + path.phase + t * 9)
        const a = energy * (analysis ? 0.186 + 0.079 * flicker : 0.086 + 0.069 * flicker)
        const n = (i * steps + k) * 2
        if (k) {
          arcs.pos.setXYZ(n - 1, x, y, z)
          arcs.rgba.setXYZW(n - 1, arcColor.r, arcColor.g, arcColor.b, a)
        }
        if (k < steps) {
          arcs.pos.setXYZ(n, x, y, z)
          arcs.rgba.setXYZW(n, arcColor.r, arcColor.g, arcColor.b, a)
        }
      }
      for (let j = 0; j < followers; j++) {
        const id = i * followers + j,
          b = beads[id]
        const progress = fraction(b.offset + travel * path.rate * b.speed * speed)
        const t = progress * steps
        const k = Math.floor(t),
          f = t - k,
          m = k * 4
        let x = line[m] * (1 - f) + line[m + 4] * f + b.dx
        let y = line[m + 1] * (1 - f) + line[m + 5] * f + b.dy
        let z = line[m + 2] * (1 - f) + line[m + 6] * f
        const a = (line[m + 3] * (1 - f) + line[m + 7] * f) * b.brightness
        if (!still) attract(b, x, y, z, dt, damping)
        x += b.offset3.x
        y += b.offset3.y
        z += b.offset3.z
        const glow = a * (0.86 + 0.26 * Math.sin(b.phase + time * 2.8) + b.velocity.length() * 0.47)
        dust.pos.setXYZ(id, x, y, z)
        sparks.pos.setXYZ(id, x, y, z)
        const { r: red, g, b: blue } = beadColor
        if (analysis) {
          const pole = input.flow ? smooth(flow * (progress - 0.5), -0.06, 0.18) : 0
          dust.rgba.setXYZW(id, red + 0.03, g + 0.03, blue + 0.04, glow * (1 + pole * 0.42))
          sparks.rgba.setXYZW(id, red, g, blue, (0.23 + 0.3 * pole) * glow)
        } else {
          dust.rgba.setXYZW(id, red + 0.15, g + 0.08, blue + 0.11, glow)
          sparks.rgba.setXYZW(id, red, g, blue, 0.18 * glow)
        }
      }
    }
    arcs.update()
    dust.update()
    sparks.update()
  }
  function dispose() {
    root.removeFromParent()
    for (const o of root.children) {
      if (o instanceof T.Points || o instanceof T.LineSegments) {
        o.geometry.dispose()
        o.material.dispose()
      }
    }
  }
  return {
    draw,
    release,
    dispose,
    visible(value: boolean) {
      root.visible = value
    },
  }
}
