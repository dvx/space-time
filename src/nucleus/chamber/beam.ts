import * as T from 'three'
import { pos } from '@render/orbits'
import { bend as bendWidth, type Frame } from '../scopes'

const degree = Math.PI / 180
const pitch = pos(degree).distanceTo(pos(0))
const glow = {
  transparent: true,
  depthWrite: false,
  toneMapped: false,
  blending: T.AdditiveBlending,
}

// The orbit turns at a depth of 2.2 and passes behind the column at 4.4.
export function fadeBehindColumn(group: T.Object3D) {
  group.traverse((object) => {
    if (!(object instanceof T.Line || object instanceof T.InstancedMesh)) return
    const material: T.Material = Array.isArray(object.material)
      ? object.material[0]
      : object.material
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `diffuseColor.a *= 1.0 - smoothstep(2.1, 4.3, 1.0 / gl_FragCoord.w);
         #include <opaque_fragment>`,
      )
    }
  })
}

export function beam(frame: Frame) {
  const base = frame.parent === null
  const root = new T.Group()
  // Keep earlier joins when the same track is used for another result.
  const capacity = Math.max(2, frame.returns.length * 2)
  const vertices = new T.BufferAttribute(new Float32Array(3 * (1024 + 144 * capacity)), 3)
  const colors = new T.BufferAttribute(new Float32Array(3 * vertices.count), 3)
  const geometry = new T.BufferGeometry()
    .setAttribute('position', vertices)
    .setAttribute('color', colors)
  const stroke = new T.LineBasicMaterial({ ...glow, vertexColors: true })
  const line = new T.Line(geometry, [stroke])
  const dots = new T.InstancedMesh(
    new T.SphereGeometry(base ? 0.0026 : 0.0028, 6, 5),
    new T.MeshBasicMaterial(glow),
    416 + 24 * capacity,
  )
  line.frustumCulled = dots.frustumCulled = false
  root.add(line, dots)
  fadeBehindColumn(root)
  const matrix = new T.Matrix4()
  const curve = new T.CubicBezierCurve3()
  const point = new T.Vector3()
  const parent = new T.Color(),
    own = new T.Color(),
    tint = new T.Color()
  const flash = new T.Color(3, 3, 3)
  let count = 0,
    beads = 0
  let previous = ''

  function add(p: T.Vector3, bead: boolean) {
    colors.setXYZ(count, tint.r, tint.g, tint.b)
    vertices.setXYZ(count++, p.x, p.y, p.z)
    if (bead) {
      dots.setColorAt(beads, tint)
      dots.setMatrixAt(beads++, matrix.makeTranslation(p.x, p.y, p.z))
    }
  }

  // Both tangents follow their orbit. The parent owns the junction dot.
  function bend(
    start: number,
    rise: number,
    ownDr: number,
    parentDr: number,
    returning: boolean,
    pulse: number,
  ) {
    const a = start * degree,
      b = (start + bendWidth) * degree
    const handle = (pitch * bendWidth) / 3
    pos(a, returning ? 0 : rise, curve.v0, 0.15, returning ? ownDr : parentDr)
    pos(b, returning ? rise : 0, curve.v3, 0.15, returning ? parentDr : ownDr)
    curve.v1.set(Math.cos(a), 0, -Math.sin(a)).multiplyScalar(handle).add(curve.v0)
    curve.v2.set(-Math.cos(b), 0, Math.sin(b)).multiplyScalar(handle).add(curve.v3)
    curve.updateArcLengths()
    const n = 6 * Math.round(curve.getLength() / pitch)
    for (let i = 0; i <= n; i++) {
      const u = i / n
      const distance = returning ? 1 - u : u
      tint.lerpColors(parent, own, T.MathUtils.smoothstep(distance, 0, 0.8))
      if (returning && pulse !== -1) {
        tint.lerp(flash, 1 - T.MathUtils.smoothstep(Math.abs(pulse - u), 0, 0.32))
      }
      add(curve.getPointAt(u, point), distance !== 0 && i % 6 === 0)
    }
  }

  function draw(
    rise: number,
    ownDr: number,
    parentDr: number,
    upstream: string,
    color: string,
    highlighted: boolean,
    pulse: number,
  ) {
    stroke.opacity = highlighted ? 0.48 : base ? 0.16 : 0.24
    dots.material.opacity = highlighted ? 0.96 : base ? 0.38 : 0.63
    const { start, head, end, returns } = frame
    const fadeAt = Math.max(140, head - start)
    const key = [
      start,
      fadeAt,
      end,
      returns.length,
      rise,
      ownDr,
      parentDr,
      upstream,
      color,
      pulse,
    ].join('/')
    if (key === previous) return
    previous = key
    parent.set(upstream)
    own.set(color)
    root.rotation.y = start * degree
    count = beads = 0
    if (!base) bend(0, rise, ownDr, parentDr, false, -1)
    const join = end === null ? null : end - start - bendWidth
    const lap = base ? 360 : 360 + bendWidth
    const limit = base ? lap : Math.min(lap, join ?? fadeAt + 130)
    for (let i = base ? 0 : bendWidth * 2 + 1; i < limit * 2; i++) {
      const angle = i / 2
      tint.copy(own)
      // Fade the far end of an unfinished lap before it reaches its own fork.
      if (!base && end === null && angle > fadeAt) {
        const intensity = 1 - T.MathUtils.smoothstep(angle, fadeAt, fadeAt + 130)
        tint.multiplyScalar(intensity * intensity)
      }
      add(pos(angle * degree, 0, point, 0.15, ownDr), i % 2 === 0)
    }
    geometry.clearGroups()
    if (limit === lap) add(pos(lap * degree, 0, point, 0.15, ownDr), false)
    // Draw each lap once. A later return starts on the same circle.
    if (join !== null && join > lap) geometry.addGroup(0, count, 0)
    const first = geometry.groups.length ? count : 0
    if (join !== null) bend(join, rise, ownDr, parentDr, true, pulse)
    geometry.addGroup(first, count - first, 0)
    for (const past of returns) {
      if (past.end === end) continue
      const offset = count
      bend(past.end - start - bendWidth, rise, ownDr, parentDr, true, -1)
      geometry.addGroup(offset, count - offset, 0)
    }
    geometry.setDrawRange(0, count)
    vertices.needsUpdate = colors.needsUpdate = true
    dots.count = beads
    dots.instanceMatrix.needsUpdate = true
    if (dots.instanceColor) dots.instanceColor.needsUpdate = true
  }

  function dispose() {
    geometry.dispose()
    stroke.dispose()
    dots.dispose()
    dots.geometry.dispose()
    dots.material.dispose()
    root.removeFromParent()
  }
  return { root, draw, dispose, vertices, geometry, capacity }
}
