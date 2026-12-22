import * as T from 'three'
import { ImprovedNoise } from 'three/examples/jsm/math/ImprovedNoise.js'
import type { Textures } from '@render/orbits'
import { magneticField, type FieldInput } from './field'

export type WorkbenchTextures = Textures & { steel?: T.Texture }

const footerHeight = 46
const shelfTop = (height: number) => (height - footerHeight) * 0.75

// Reserve a line below each particle for its label.
export function shelfCenter(height: number) {
  return (shelfTop(height) + height - footerHeight) * 0.5 - 14
}

// Use the broad middle of the field as a forgiving drop zone. Exact
// particle silhouettes always win over this whole-model fallback.
export function insideField(x: number, y: number, w: number, h: number, r: number) {
  return ((x - w * 0.5) / (r * 1.16)) ** 2 + ((y - h * 0.391) / (r * 0.88)) ** 2 <= 1
}

const apothem = Math.sqrt(3) / 2
const radius = 0.981
const thickness = 0.04

// Cut the same face and UVs as the intact hex, without overlapping bevels.
function sector(tile: T.CircleGeometry, index: number) {
  const vertices = tile.getAttribute('position')
  const corner = (i: number) => new T.Vector2(vertices.getX(i + 1), vertices.getY(i + 1))
  const a = corner(index),
    b = corner(index + 1)
  const center = a
    .clone()
    .add(b)
    .multiplyScalar(1 / 3)
  const shape = new T.Shape([new T.Vector2(), a, b])
  const chip = new T.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false })
  const { position, uv } = chip.attributes
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, 0.5 + position.getX(i) / (2 * radius), 0.5 + position.getY(i) / (2 * radius))
  }
  chip.translate(-center.x, -center.y, -thickness / 2)
  return { center, chip }
}

export function workbench(fx: WorkbenchTextures) {
  const scene = new T.Scene(),
    bed = new T.Group()
  scene.add(bed)
  scene.background = new T.Color(0x000000)
  const materials = new Set<T.Material>(),
    geometry = new Set<T.BufferGeometry>()
  function stock<G extends T.BufferGeometry>(g: G) {
    geometry.add(g)
    return g
  }
  const square = stock(new T.PlaneGeometry())
  function finish(color: number, map?: T.Texture, other: T.MeshBasicMaterialParameters = {}) {
    const m = new T.MeshBasicMaterial({ color, map: map || null, ...other })
    materials.add(m)
    return m
  }
  const black = finish(0x161618, fx.steel)
  const noise = new ImprovedNoise()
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
  const tiles = stock(new T.CircleGeometry(radius, 6))
  const faces = stock(tiles.clone())
  const returning = finish(0x161618, fx.steel, {
    transparent: true,
    vertexColors: true,
    depthWrite: false,
  })
  const sectors = Array.from({ length: 6 }, (_, i) => sector(tiles, i))
  for (const { chip } of sectors) stock(chip)
  const splitEdge = finish(0x363539)
  const pieces: {
    x: number
    y: number
    size: number
    flux: number
    offset: number
    period: number
    seed: number
  }[] = []
  let rimTiles: T.InstancedMesh | undefined
  let fragments: T.InstancedMesh[] = []
  const position = new T.Vector3(),
    scale = new T.Vector3(),
    spin = new T.Quaternion()
  const rotation = new T.Euler(),
    matrix = new T.Matrix4(),
    ink = new T.Color()
  const smooth = T.MathUtils.smoothstep
  let time = 0,
    last = 0
  function tumble(now: number, still: boolean) {
    if (!rimTiles) return
    // Keep the tile cycle independent of the faster particle motion.
    if (last && !still) time += Math.min(0.1, (now - last) / 1000) / 6
    last = now
    const colors = faces.getAttribute('color')
    let broken = 0
    for (const [i, p] of pieces.entries()) {
      const age = (time + p.offset) % p.period
      const fall = 1.9 + p.seed * 1.8
      const phase = Math.max(0, (age - p.period + fall) / fall)
      colors.setW(i, phase > 0 ? 0 : smooth(age, 0, 1.9))
      if (phase === 0) continue
      for (let j = 0; j < 6; j++) {
        const { center } = sectors[j]
        const seed = Math.sin(p.offset * 7 + j * 11.4)
        const f = phase * (1 + 0.33 * seed * (1 - phase))
        // All chips follow the same narrowing path at a given depth.
        const pull = f * f
        const distance = 1 - 0.89 * pull
        const turn = smooth(f, 0.26, 0.95)
        position.set(
          distance * (p.x + p.size * center.x),
          distance * (p.y + p.size * center.y),
          -p.size * (thickness / 2 + 3 * f + 5 * pull),
        )
        rotation.set(turn * (3.6 + seed * 4), turn * (2 - 5 * seed), turn * seed * 4)
        spin.setFromEuler(rotation)
        // Open a gap inside each sector before the chip starts rotating.
        scale.setScalar(p.size * distance * (1 - 0.65 * smooth(f, 0, 0.38)))
        fragments[j].setMatrixAt(broken, matrix.compose(position, spin, scale))
        const glint = Math.sin(f * Math.PI) * (1.2 + 0.7 * seed)
        fragments[j].setColorAt(
          broken,
          ink.setScalar((p.flux + glint) * (1 - smooth(f, 0.48, 0.91))),
        )
      }
      broken++
    }
    colors.needsUpdate = true
    for (const batch of fragments) {
      batch.count = broken
      batch.instanceMatrix.needsUpdate = true
      if (batch.instanceColor) batch.instanceColor.needsUpdate = true
    }
  }
  let field: T.InstancedMesh | undefined,
    fieldSize = ''
  function clearTiles() {
    for (const batch of [field, rimTiles, ...fragments]) {
      if (!batch) continue
      bed.remove(batch)
      batch.dispose()
    }
    pieces.length = 0
  }
  function layTiles(w: number, h: number, r: number) {
    const id = w + ' ' + h
    if (fieldSize === id) return
    clearTiles()
    fieldSize = id
    const step = r / 5,
      across = Math.ceil(w / (3 * step)) + 1,
      down = Math.ceil((0.65 * h) / (2 * apothem * step)) + 1
    field = new T.InstancedMesh(tiles, black, (across * 2 + 1) * (down * 2 + 1))
    let i = 0
    for (let u = -across; u <= across; u++)
      for (let v = -down; v <= down; v++) {
        const x = u * 1.5 * step,
          y = (v + 0.5 * (u & 1)) * 2 * step * apothem
        const d = Math.hypot(x / (r * 1.97), y / (r * 1.21))
        const n = noise.noise((x / step) * 0.52, (y / step) * 0.52, 6)
        const rim = d + 0.19 * n
        if (rim < 0.68) continue
        const spread = smooth(rim, 0.6, 1.03)
        const edge = Math.hypot(x / (w * 0.55), y / (h * 0.8))
        const flux = (1 - 0.8 * smooth(edge, 0.45, 1.18)) * (1.18 + 0.26 * n) * spread
        const size = step
        if (rim < 1.1) {
          const seed = 0.5 + 0.5 * Math.sin(96 * u + 113 * v)
          const period = 6.7 + seed * 3.4
          const offset = period * (0.5 + 0.5 * Math.cos(58 * u - 27 * v))
          pieces.push({ x, y, size, flux, seed, period, offset })
          continue
        }
        matrix.makeScale(size, size, size).setPosition(x, y, 0)
        field.setMatrixAt(i, matrix)
        field.setColorAt(i++, ink.setScalar(flux))
      }
    field.count = i
    let colors = faces.getAttribute('color')
    if (!colors || colors.count !== pieces.length) {
      if (colors) faces.dispose()
      colors = new T.InstancedBufferAttribute(new Float32Array(pieces.length * 4), 4).setUsage(
        T.DynamicDrawUsage,
      )
      faces.setAttribute('color', colors)
    }
    rimTiles = new T.InstancedMesh(faces, returning, pieces.length)
    for (const [index, p] of pieces.entries()) {
      matrix.makeScale(step, step, step).setPosition(p.x, p.y, 0)
      rimTiles.setMatrixAt(index, matrix)
      colors.setXYZW(index, p.flux, p.flux, p.flux, 0)
    }
    fragments = sectors.map(({ chip }) => {
      const batch = new T.InstancedMesh(chip, [black, splitEdge], pieces.length)
      batch.frustumCulled = false
      batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
      return batch
    })
    bed.add(field, rimTiles, ...fragments)
  }
  const magnet = magneticField(scene, fx)
  const shelf = add(bed, square, finish(0x0d0d0d), 0, 0, 3, 1)
  const lip = add(bed, square, finish(0x272727), 0, 0, 4, 1)
  const local = new T.Vector3()
  function draw(
    renderer: T.WebGLRenderer,
    eye: T.PerspectiveCamera,
    w: number,
    h: number,
    r: number,
    signal: FieldInput,
    now: number,
    still: boolean,
    magnetRadius = r,
  ) {
    const depth = 3.25,
      unit = (2 * depth) / (h * eye.projectionMatrix.elements[5])
    bed.scale.setScalar(unit)
    bed.position.copy(local.set(0, h * 0.109 * unit, -depth).applyMatrix4(eye.matrixWorld))
    bed.quaternion.copy(eye.quaternion)
    layTiles(w, h, r)
    tumble(now, still)
    const boundary = shelfTop(h)
    lip.scale.x = shelf.scale.x = w + 4
    lip.position.y = h * 0.391 - boundary
    shelf.scale.y = h - boundary + 8
    shelf.position.y = lip.position.y - shelf.scale.y * 0.5
    magnet.draw(eye, w, h, magnetRadius, now, still, signal)
    const mask = eye.layers.mask
    eye.layers.enable(1)
    renderer.render(scene, eye)
    eye.layers.mask = mask
  }
  function dispose() {
    magnet.dispose()
    clearTiles()
    for (const mat of materials) mat.dispose()
    for (const geo of geometry) geo.dispose()
  }
  return { scene, draw, dispose, release: magnet.release }
}
