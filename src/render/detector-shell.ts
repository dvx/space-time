import * as T from 'three'
import { between, pick, type planEvent } from './detector-layout'
import { isEndpoint, type DetectorHit } from './detector-tracks'

export const TAU = Math.PI * 2
export const OUTER_RING = 0.952
export const TRACK_STEPS = 36

export const clamp = (x: number) => Math.min(1, Math.max(0, x))
export const smooth = (x: number) => {
  x = clamp(x)
  return x * x * (3 - 2 * x)
}
export const radial = (r: number, a: number, z = 0) =>
  new T.Vector3(r * Math.cos(a), r * Math.sin(a), z)
export const hue = (c: T.ColorRepresentation) => new T.Color(c)

export const luminous = {
  transparent: true,
  depthWrite: false,
  depthTest: false,
  blending: T.AdditiveBlending,
  toneMapped: false,
} as const

export function geometry(xyz: ArrayLike<number>, rgba: ArrayLike<number>) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(rgba, 4))
  return g
}

export function dynamicBuffer(n: number) {
  const g = geometry(new Float32Array(n * 3), new Float32Array(n * 4))
  const p = g.getAttribute('position') as T.BufferAttribute
  const c = g.getAttribute('color') as T.BufferAttribute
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

export function addSprite(parent: T.Object3D, map: T.Texture, color: T.ColorRepresentation) {
  const m = new T.Sprite(new T.SpriteMaterial({ ...luminous, map, color }))
  parent.add(m)
  return m
}

// Gold points mark outer inversions.
export function addHalo(parent: T.Object3D, aura: T.Texture, focal: number) {
  const points: number[] = []
  const colors: number[] = []
  for (let j = 0; j < 142; j++) {
    const a = j * 2.399963
    const r = 1.04 + 0.083 * Math.sin(19 * j) + 0.04 * Math.cos(3 * j)
    points.push(...radial(r, a, 0.12 * Math.cos(j * 1.62)).toArray())
    colors.push(1, 0.55 + 0.26 * Math.cos(j * 1.93), 0.08, 0.57 + 0.41 * Math.sin(j * 7.33))
  }
  const cloud = new T.Points(
    geometry(points, colors),
    new T.PointsMaterial({
      ...luminous,
      vertexColors: true,
      map: aura,
      size: 0.032,
    }),
  )
  // Three's point diameter does not inherit the parent's scale.
  cloud.onBeforeRender = () => {
    cloud.material.size = parent.scale.x * 0.47 * focal
  }
  parent.add(cloud)
}

type Plan = ReturnType<typeof planEvent>

export function buildVeil(jetAxes: Plan['jetAxes']) {
  const veilXYZ: number[] = []
  const veilRGBA: number[] = []
  // Closed cone sections around each 3D jet axis, visible edge-on as well as end-on.
  function fan(a: number, width: number, r: number, color: number, lean: number, alpha: number) {
    const c = hue(color)
    const end = radial(r, a, r * lean)
    const side = radial(1, a + Math.PI / 2)
    const vertical = end.clone().normalize().cross(side)
    const edge = (u: number) =>
      end
        .clone()
        .addScaledVector(side, r * width * Math.cos(u))
        .addScaledVector(vertical, r * width * Math.sin(u))
    for (let i = 0; i < 42; i++) {
      const u = (TAU * i) / 42
      const v = (TAU * (i + 1)) / 42
      const x = edge(u)
      const y = edge(v)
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
  const fanMesh = new T.Mesh(
    geometry(veilXYZ, veilRGBA),
    new T.MeshBasicMaterial({ ...luminous, vertexColors: true, side: T.DoubleSide }),
  )
  fanMesh.material.forceSinglePass = true
  return fanMesh
}

interface Cell {
  r: number
  a: number
  width: number
  height: number
  depth: number
  z: number
  color: T.Color
}

export function buildChamberBands(
  signal: Plan['signal'],
  tracks: { curve: T.Vector3[]; hot: boolean; hit: DetectorHit }[],
) {
  const rand = Math.random
  const cells: Cell[] = []
  const startAngle = rand() * TAU
  const sectors = pick([5, 6, 7, 8, 9])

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
    [OUTER_RING, 60, 0.02, 0.06, 0xe7d75b],
    [1.009, 94, 0.009, 0.04, 0xf6d86b],
  ]) {
    const step = TAU / n
    const base = rand() * TAU
    const outer = r > 0.8
    for (let i = 0; i < n; i++) {
      const a = i * step + base
      const hit = signal(a)
      const gate =
        0.5 + 0.5 * Math.sin(a * sectors + startAngle + 8 * r) * Math.cos(a * 4 - startAngle)
      const active = rand() < hit * 0.88 + gate * (outer ? 0.31 : 0.47)
      if (!active && rand() < (outer ? 0.68 : 0.4)) continue
      const gain = active ? between(0.22, 0.83) + hit * 0.34 : 0.035
      cell(r, a, r * step * between(0.7, 0.97), thick * (active ? 1 : 0.35), 0.032, z, color, gain)
      if (active && hit > 0.32) {
        const count = Math.round(hit * between(1, outer ? 3 : 5))
        const rise = thick + 0.006
        for (let j = 0; j < count; j++)
          cell(
            r - (j + 1) * rise,
            a,
            r * step * 0.89,
            thick,
            0.04,
            z + 0.016 * j,
            color,
            gain * between(0.36, 1.14),
          )
      }
    }
  }
  // Small returns in sparse sectors of the chamber.
  for (let i = 0; i < 75; i++) {
    const a = TAU * rand()
    const len = 0.009 + rand() ** 3 * 0.2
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

  const unit = new T.BoxGeometry()
  const bar = new T.Object3D()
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

  return { readout, barrel }
}

