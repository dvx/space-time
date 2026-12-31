import * as T from 'three'
import { toCreasedNormals, mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js'

import { houseLevel, vesselLighting } from './vessel-lighting'

// Keep one full-resolution rendering path throughout each session.
function slowLighting(renderer: T.WebGLRenderer) {
  const gl = renderer.getContext(),
    ext = gl.getExtension('WEBGL_debug_renderer_info')
  return (
    !ext ||
    /swiftshader|llvmpipe|software|swrast|lavapipe|virgl|subzero|generic renderer/i.test(
      gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
    )
  )
}

// The workbench and the orbital station use the same finish, even before
// the player's first visit to the tokamak.
export function loadSteel(manager?: T.LoadingManager) {
  const reader = new T.TextureLoader(manager).setPath('/assets/Metal059A_1K-JPG_')
  const steel = reader.load('Color.jpg')
  steel.colorSpace = T.SRGBColorSpace
  const steelNormal = reader.load('NormalGL.jpg')
  for (const map of [steel, steelNormal]) map.wrapS = map.wrapT = T.RepeatWrapping
  return { steel, steelNormal }
}

// The central column occludes circulating beams through depth testing.
export async function installVessel(
  scene: T.Scene,
  renderer: T.WebGLRenderer,
  shared?: { steel?: T.Texture; steelNormal?: T.Texture },
) {
  const reader = new T.TextureLoader()
  const files = Promise.all([
    new GLTFLoader().loadAsync('/assets/paramak.glb'),
    new RGBELoader().loadAsync('/assets/studio_small_08_1k.hdr'),
    reader.loadAsync('/assets/fx/circle_05.png'),
    ...['MetalPlates003', 'MetalPlates002', 'Metal051A', 'Metal059A'].flatMap((n) =>
      ['Color', 'NormalGL', 'Roughness'].map((t) => {
        if (n === 'Metal059A') {
          if (t === 'Color' && shared?.steel) return shared.steel
          if (t === 'NormalGL' && shared?.steelNormal) return shared.steelNormal
        }
        return reader.loadAsync('/assets/' + n + '_1K-JPG_' + t + '.jpg')
      }),
    ),
  ] as const)
  const [file, environment, falloff, ...textures] = await files
  const soft = slowLighting(renderer)
  scene.background = new T.Color(0x04080c)
  environment.mapping = T.EquirectangularReflectionMapping
  scene.environment = soft ? null : environment
  scene.environmentRotation.y = 2.71
  scene.environmentIntensity = 0.058 * houseLevel
  textures.forEach((tex, i) => {
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    tex.anisotropy = soft ? 1 : 4
    if (!(i % 3)) tex.colorSpace = T.SRGBColorSpace
    tex.needsUpdate = true
  })
  // Keep each material in one draw call. SwiftShader uses a less expensive
  // specular model on the same plates, retaining their pitted normal maps.
  const steel = (i: number, tint: number, roughness: number, metalness = 0.8) => {
    const base = {
      map: textures[i],
      normalMap: textures[i + 1],
      side: T.DoubleSide as T.Side,
      normalScale: new T.Vector2(0.86, 0.86),
      color: tint,
      roughness,
    }
    if (soft) {
      const color = new T.Color(tint).multiplyScalar(i === 0 ? 0.47 : 0.57)
      return new T.MeshPhongMaterial({
        map: base.map,
        normalMap: base.normalMap,
        normalScale: base.normalScale,
        side: base.side,
        color,
        emissive: 0x05090e,
        emissiveIntensity: houseLevel,
        specular: i === 6 ? 0xb7cadc : i === 0 ? 0x526476 : 0x58616c,
        shininess: i === 6 ? 65 : i === 0 ? 22 : 32,
      })
    }
    return new T.MeshStandardMaterial({ ...base, roughnessMap: textures[i + 2], metalness })
  }
  const wall = steel(0, 0xb8c5d0, 0.94, 0.69),
    vent = steel(3, 0x879aa8, 0.95, 0.7),
    edge = steel(6, 0xbac6d6, 0.86),
    iron = steel(9, 0x536578, 1)
  const porcelain = new T.MeshPhongMaterial({
    color: 0x121720,
    specular: 0x546070,
    shininess: 40,
    side: T.DoubleSide,
  })
  const lamp = new T.MeshBasicMaterial({ color: 0x95b1c2, side: T.DoubleSide })
  const strip = new T.MeshBasicMaterial({ color: 0x5989ab, side: T.DoubleSide })
  lamp.color.multiplyScalar(houseLevel)
  strip.color.multiplyScalar(houseLevel)
  // Use the Paramak coil's own panel divisions. The luminous face sits in a
  // dark bezel. A thin jacket samples the middle of Kenney's radial glow.
  const lights = new T.MeshBasicMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    color: 0xaedaf6,
  })
  const spill = new T.MeshBasicMaterial({
    side: T.DoubleSide,
    map: falloff,
    color: 0x6cb7f7,
    opacity: 0.13,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  spill.forceSinglePass = true
  const batches = new Map<T.Material, T.BufferGeometry[]>(),
    scanBatches = new Map<T.Material, T.BufferGeometry[]>()
  // The source STEP export tessellates a sub-pixel bevel into many rows of
  // triangles at each edge. In software mode weld those rows to the exact
  // adjacent coil corners before pruning collapsed triangles. Leave the
  // original geometry and its full sampling density in the point-cloud view.
  function coilLOD(g: T.BufferGeometry, fit: number[]) {
    const out = g.clone(),
      v = out.attributes.position,
      uv = out.attributes.uv
    const [inR, outR, y0, y1] = fit
    for (let i = 0; i < v.count; i++) {
      const a = Math.atan2(v.getZ(i), v.getX(i))
      const y = v.getY(i),
        r = Math.hypot(v.getX(i), v.getZ(i))
      const R = r < (inR + outR) / 2 ? inR : outR,
        Y = Math.abs(y - y0) < Math.abs(y - y1) ? y0 : y1
      v.setXYZ(i, R * Math.cos(a), Y, R * Math.sin(a))
      uv.setY(i, Y * 1.2 + R * 0.64)
    }
    const p = new T.Vector3(),
      b = new T.Vector3(),
      c = new T.Vector3()
    let count = 0
    for (let i = 0; i < v.count; i += 3) {
      p.fromBufferAttribute(v, i)
      b.fromBufferAttribute(v, i + 1).sub(p)
      c.fromBufferAttribute(v, i + 2).sub(p)
      const n = b.cross(c)
      if (n.lengthSq() < 1e-13) continue
      // The camera stays between the top and bottom bands. It can only
      // see the near cap and walls, never the outward end of either band.
      if (Math.abs(n.y) > 1e-8 && Math.abs(y0) > 1 && Math.abs(p.y - y1) < 1e-5) continue
      for (let j = 0; j < 3; j++) {
        v.setXYZ(count, v.getX(i + j), v.getY(i + j), v.getZ(i + j))
        uv.setXY(count, uv.getX(i + j), uv.getY(i + j))
        count++
      }
    }
    for (const [name, attr] of Object.entries(out.attributes)) {
      out.setAttribute(
        name,
        new T.BufferAttribute(attr.array.slice(0, count * attr.itemSize), attr.itemSize),
      )
    }
    out.computeVertexNormals()
    return out
  }
  // Model is supplied as a half section. Retain its D-shaped first wall and
  // divertors. Close each shell by rotating a copy of the same component.
  const get = (id: number): T.BufferGeometry => {
    const part = file.scene.children.find((o) => o.name.startsWith(String(id).padStart(2, '0')))
    if (!(part instanceof T.Mesh)) throw new Error('Missing vessel component ' + id)
    return part.geometry
  }
  function mount(id: number, mat: T.Material, fit: number[] | null = null, offset = 0) {
    const src = get(id),
      g = src.index ? src.toNonIndexed() : src.clone(),
      v = g.getAttribute('position')
    const uvs = new Float32Array(v.count * 2)
    let lo = Infinity,
      hi = -Infinity,
      bot = Infinity,
      top = -Infinity
    if (fit)
      for (let i = 0; i < v.count; i++) {
        const r = Math.hypot(v.getX(i), v.getZ(i)),
          y = v.getY(i)
        lo = Math.min(lo, r)
        hi = Math.max(hi, r)
        bot = Math.min(bot, y)
        top = Math.max(top, y)
      }
    for (let i = 0; i < v.count; i++) {
      let x = v.getX(i),
        y = v.getY(i),
        z = v.getZ(i)
      let r = Math.hypot(x, z),
        a = Math.atan2(z, x)
      if (fit) {
        r = fit[0] + ((r - lo) / (hi - lo)) * (fit[1] - fit[0])
        y = fit[2] + ((y - bot) / (top - bot)) * (fit[3] - fit[2])
      } else {
        r /= 100
        y /= 100
      }
      x = r * Math.cos(a)
      z = r * Math.sin(a)
      // Flatten the first wall's tiny cut-edge bevels onto the join plane.
      // Otherwise they tilt the normals across an entire panel on each side.
      if (id === 11 && Math.abs(z) < 0.001) z = 0
      v.setXYZ(i, x, y, z)
      let u = (a / Math.PI) * (id === 11 ? 9 : 12),
        vv = id === 11 ? (Math.atan2(y, r - 3.15) / Math.PI) * 6 : y * 1.2 + r * 0.64
      if (i % 3) {
        const first = 2 * (i - (i % 3))
        if (Math.abs(u - uvs[first]) > 8) u -= Math.sign(u - uvs[first]) * (id === 11 ? 18 : 24)
        if (id === 11 && Math.abs(vv - uvs[first + 1]) > 6)
          vv -= Math.sign(vv - uvs[first + 1]) * 12
      }
      uvs[i * 2] = u
      uvs[i * 2 + 1] = vv
    }
    g.setAttribute('uv', new T.BufferAttribute(uvs, 2))
    if (fit) g.computeVertexNormals()

    const lighter = soft && fit && id <= 4 ? coilLOD(g, fit) : null
    if (mat === spill || mat === lights) {
      for (const surface of lighter ? [g, lighter] : [g]) {
        const p = surface.attributes.position,
          uv = surface.attributes.uv
        if (mat === spill && fit) {
          for (let j = 0; j < p.count; j++)
            uv.setXY(j, 0.5, (p.getY(j) - fit[2]) / (fit[3] - fit[2]))
        } else {
          const tint = new T.BufferAttribute(new Float32Array(3 * p.count), 3)
          for (let j = 0; j < p.count; j += 3) {
            const x = p.getX(j) + p.getX(j + 1) + p.getX(j + 2)
            const z = p.getZ(j) + p.getZ(j + 1) + p.getZ(j + 2)
            const panel = Math.floor((Math.abs(Math.atan2(z, x)) * 63) / Math.PI)
            const gain = panel % 7 === 3 ? 0.07 : 1
            for (let k = j; k < j + 3; k++) tint.setXYZ(k, gain, gain, gain)
          }
          surface.setAttribute('color', tint)
        }
      }
    }
    for (let i = 0; i < 2; i++) {
      const half = i === 0 ? g.clone() : g
      half.rotateY(i * Math.PI + offset)
      if (!batches.has(mat)) batches.set(mat, [])
      if (soft) {
        if (!scanBatches.has(mat)) scanBatches.set(mat, [])
        scanBatches.get(mat)!.push(half)
        // Both the blanket and the central shield lie outside the first
        // wall: neither can be seen by a camera inside the vacuum vessel.
        if (id === 12 || id === 10) continue
      }
      batches.get(mat)!.push(lighter ? lighter.clone().rotateY(i * Math.PI + offset) : half)
    }
  }
  mount(11, wall)
  mount(12, iron)
  mount(13, edge)
  mount(14, edge)
  mount(10, iron)
  // Secondary bands are fitted copies of the imported poloidal coils and cases.
  for (const sign of [-1, 1]) {
    const band = (id: number, mat: T.Material, r1: number, r2: number, y1: number, y2: number) =>
      mount(id, mat, [r1, r2, sign * y1, sign * y2])
    // The view sits just above the equator and looks down toward the
    // center. Seat each ring independently against the curved first wall.
    const y = sign > 0 ? 1.195 : 0.965,
      r = sign > 0 ? 1.984 : 1.962
    band(2, porcelain, r - 0.05, r, y - 0.033, y + 0.033)
    band(1, edge, r - 0.015, r + 0.006, y + 0.018, y + 0.033)
    band(1, edge, r - 0.015, r + 0.006, y - 0.033, y - 0.018)
    band(1, lights, r - 0.002, r + 0.004, y - 0.0055, y + 0.0055)
    band(1, spill, r + 0.008, r + 0.011, y - 0.094, y + 0.094)
    band(3, iron, 1.85, 1.96, 1.36, 1.61)
    band(2, edge, 1.935, 1.98, 1.47, 1.52)
    band(6, vent, 1.98, 2.34, 1.84, 2.1)
    band(2, iron, 2.06, 2.3, 1.99, 2.14)
    band(1, strip, 2.17, 2.25, 2.131, 2.148)
    band(1, iron, 2.48, 2.56, 2.22, 2.37)
    band(3, vent, 3.28, 3.66, 1.98, 2.24)
    band(4, edge, 3.7, 3.81, 1.91, 1.96)
    band(4, porcelain, 4.69, 4.8, 0.5, 0.65)
    band(4, edge, 4.656, 4.72, 0.47, 0.516)
    band(2, lamp, 4.675, 4.73, 0.42, 0.446)
    band(1, vent, 4.69, 4.72, 0.28, 0.415)
    band(1, edge, 4.66, 4.75, 0.21, 0.26)
  }
  mount(1, vent, [4.675, 4.8, -0.3, 0.3])
  mount(18, iron, [4.64, 4.85, -0.74, 0.74], Math.PI / 16)

  const rig = new T.Group(),
    survey = new T.Group()
  const { bands, lighting, wireRing, power, setMode, updateMode } = vesselLighting(scene, lights, spill)
  rig.name = 'Paramak steelwork'
  survey.name = 'Survey points'
  for (const [mat, halves] of batches) {
    const merged = mergeGeometries(halves)
    // Smooth the first wall across both joins so a passing highlight stays continuous.
    if (mat === wall) toCreasedNormals(merged, 0.5)
    merged.computeBoundingSphere()
    const mesh = new T.Mesh(merged, mat)
    if (mat === wall) mesh.name = 'Paramak first wall'
    const accent = mat === lamp || mat === strip || mat === lights
    if (accent || mat === spill) wireRing(mesh as T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>)
    else rig.add(mesh)
    const points = new T.PointsMaterial({
      size: accent ? 0.015 : 0.009,
      color: accent ? 0xff9852 : mat === wall ? 0x82e8fa : 0x4c889e,
      transparent: true,
      opacity: accent ? 0.64 : 0.26,
      blending: T.AdditiveBlending,
      depthWrite: false,
    })
    const scanShape = soft ? mergeGeometries(scanBatches.get(mat)!) : merged
    survey.add(new T.Points(scanShape, points))
    for (const half of halves) half.dispose()
  }
  survey.visible = false
  scene.add(rig, bands, survey, lighting)
  return {
    soft,
    steelwork: rig,
    power,
    setMode,
    updateMode,
    scan(on: boolean) {
      survey.visible = on
      rig.visible = bands.visible = !on
    },
    dispose() {
      scene.remove(rig, bands, survey, lighting)
      for (const m of [...rig.children, ...bands.children]) {
        if (m instanceof T.Mesh) {
          m.geometry.dispose()
          m.material.dispose()
        }
      }
      for (const m of survey.children) {
        if (m instanceof T.Points) {
          if (soft) m.geometry.dispose()
          m.material.dispose()
        }
      }
      for (const t of textures) {
        if (t !== shared?.steel && t !== shared?.steelNormal) t.dispose()
      }
      if (scene.environment === environment) scene.environment = null
      falloff.dispose()
      environment.dispose()
    },
  }
}
