import type { Textures } from '@render/orbits'
import type { FieldInput } from './field'
export type WorkbenchTextures = Textures & { steel?: T.Texture }
interface TraySlot {
  f: string
  x: number
  y: number
  hit: number
}
import * as T from 'three'
import { seamArcs } from './seams'
import { magneticField } from './field'

const apothem = Math.sqrt(3) / 2
// Use the broad middle of the field as a forgiving drop zone. Exact
// particle silhouettes always win over this whole-model fallback.
export function insideField(x: number, y: number, w: number, h: number, r: number) {
  return ((x - w * 0.5) / (r * 1.16)) ** 2 + ((y - h * 0.391) / (r * 0.88)) ** 2 <= 1
}

export function workbench(fx: WorkbenchTextures) {
  const scene = new T.Scene(),
    bed = new T.Group()
  scene.add(bed)
  scene.background = new T.Color(0x030303)
  const materials = new Set<T.Material>(),
    geometry = new Set<T.BufferGeometry>()
  function stock<G extends T.BufferGeometry>(g: G) {
    geometry.add(g)
    return g
  }
  const face = stock(new T.CircleGeometry(1, 6)),
    square = stock(new T.PlaneGeometry())
  const foil = stock(new T.RingGeometry(0.978, 1, 6))
  const bevel = stock(new T.RingGeometry(0.91, 1, 6, 1))
  // Raise the inner lip and let the light catch the edge facing the operator.
  const p = bevel.attributes.position,
    colors = []
  for (let i = 0; i < p.count; i++) {
    const v = 0.43 - 0.35 * p.getY(i) + 0.15 * p.getX(i)
    colors.push(v, v, v)
    if (i < 7) p.setZ(i, 0.018)
  }
  bevel.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  function finish(color: number, map?: T.Texture, other: T.MeshBasicMaterialParameters = {}) {
    const m = new T.MeshBasicMaterial({ color, map: map || null, ...other })
    materials.add(m)
    return m
  }
  const dark = finish(0x040404)
  // Counter the warm cast of Metal059A so unlit tiles stay neutral.
  const steel = finish(0x53575d, fx.steel, { vertexColors: true })
  const black = finish(0x101113, fx.steel)
  const slot = finish(0x303030)
  const brass = finish(0xc69863, fx.steel)
  const edge = finish(0x5f9a93)
  const tab = finish(0x63cfbb)
  const line = finish(0x1b1b1b)
  function add(
    parent: T.Object3D,
    g: T.BufferGeometry,
    material: T.MeshBasicMaterial,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
  ) {
    const o = new T.Mesh(g, material)
    o.position.set(x, y, z)
    o.scale.set(w, h, Math.min(w, h))
    parent.add(o)
    return o
  }
  const tiles = stock(new T.CircleGeometry(0.981, 6))
  let field: T.InstancedMesh | undefined,
    fieldSize = ''
  function layTiles(w: number, h: number, r: number) {
    const id = w + ' ' + h
    if (fieldSize === id) return
    if (field) {
      bed.remove(field)
      field.dispose()
    }
    fieldSize = id
    const step = r / 5,
      across = Math.ceil(w / (3 * step)) + 1,
      down = Math.ceil((0.65 * h) / (2 * apothem * step)) + 1
    field = new T.InstancedMesh(tiles, black, (across * 2 + 1) * (down * 2 + 1))
    const matrix = new T.Matrix4(),
      ink = new T.Color()
    let i = 0
    for (let u = -across; u <= across; u++)
      for (let v = -down; v <= down; v++) {
        const x = u * 1.5 * step,
          y = (v + 0.5 * (u & 1)) * 2 * step * apothem
        const d = Math.hypot(x / (h * 0.83), y / (h * 0.6))
        const brightness =
          Math.exp(-1.8 * d * d) *
          (0.97 + 0.08 * Math.cos(68 * u + 113 * v)) *
          (0.24 + 0.76 * T.MathUtils.smoothstep(d, 0.05, 0.56))
        field.setMatrixAt(i, matrix.makeScale(step, step, step).setPosition(x, y, 0))
        field.setColorAt(i++, ink.setScalar(0.45 + 2.12 * brightness))
      }
    bed.add(field)
  }
  const magnet = magneticField(scene, fx)
  const seams = seamArcs(bed, fx)
  const wells: ReturnType<typeof holder>[] = []
  function holder() {
    const seat = new T.Group()
    bed.add(seat)
    add(seat, face, dark, 0, 0, 0, 1.03)
    add(seat, bevel, steel, 0, 0, 0.005, 1)
    add(seat, face, dark, 0, 0, 0.026, 0.928)
    add(seat, face, black, 0, 0, 0.027, 0.854)
    const ring = add(seat, foil, slot, 0, 0, 0.033, 0.888)
    const contact = add(seat, square, edge, 0, -0.781, 0.035, 0.36, 0.026)
    return { seat, ring, contact }
  }
  const lip = add(bed, square, edge, 0, 0, 1, 1, 2)
  const gutter = add(bed, square, line, 0, 0, 1, 1, 5)
  const local = new T.Vector3()
  function draw(
    renderer: T.WebGLRenderer,
    eye: T.PerspectiveCamera,
    w: number,
    h: number,
    r: number,
    tray: TraySlot[],
    hot: unknown,
    signal: FieldInput,
    now: number,
    still: boolean,
  ) {
    const depth = 3.25,
      unit = (2 * depth) / (h * eye.projectionMatrix.elements[5])
    bed.scale.setScalar(unit)
    bed.position.copy(local.set(0, h * 0.109 * unit, -depth).applyMatrix4(eye.matrixWorld))
    bed.quaternion.copy(eye.quaternion)
    layTiles(w, h, r)
    lip.scale.x = gutter.scale.x = w + 2
    lip.position.y = h * 0.391 - 1
    gutter.position.y = lip.position.y - 4
    seams.draw(now, w, h, r / 5, still || signal.dragging)
    magnet.draw(eye, w, h, r, now, still, signal)
    const accepts = signal.valid
    const waiting = signal.dragging && !signal.invalid && !accepts
    edge.color.setHex(accepts ? 0x52edc7 : waiting ? 0x397971 : 0x393939)
    tab.color.setHex(accepts ? 0xddfff3 : waiting ? 0x87e8ca : 0x4eb7aa)
    while (wells.length < tray.length) wells.push(holder())
    for (const [i, { seat, ring, contact }] of wells.entries()) {
      const part = tray[i]
      seat.visible = !!part?.hit
      if (!seat.visible) continue
      seat.position.set(part.x - w * 0.5, h * 0.391 - part.y, 1)
      seat.scale.setScalar(part.hit * 1.09)
      ring.material = part === hot ? tab : slot
      contact.material = part.f === '~' ? brass : part === hot ? tab : edge
    }
    const mask = eye.layers.mask
    eye.layers.enable(1)
    renderer.render(scene, eye)
    eye.layers.mask = mask
  }
  function dispose() {
    seams.dispose()
    magnet.dispose()
    field?.dispose()
    for (const mat of materials) mat.dispose()
    for (const geo of geometry) geo.dispose()
  }
  return { scene, draw, dispose, release: magnet.release }
}
