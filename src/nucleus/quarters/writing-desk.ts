import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { FlakesTexture } from 'three/addons/textures/FlakesTexture.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { deskShadows, propShadows } from './desk-shadows'
import { coffeeSteam } from './steam'
import { holoPad } from './holo-pad'

const coasterRadius = 0.062
const coasterHeight = 0.005

function vineLeaves(material: T.MeshStandardMaterial) {
  material.roughness = 0.47
  material.onBeforeCompile = (shader) => {
    // Let the window light and the warm cabin strips illuminate the back
    // of the leaf. Only the diffuse term passes through to the front.
    const lighting = T.ShaderChunk.lights_physical_pars_fragment
      .replace(
        'reflectedLight.directDiffuse += irradiance',
        /* glsl */ `
          reflectedLight.directDiffuse += BRDF_Lambert(leafTransmission)
            * directLight.color * saturate(-dot(geometryNormal, directLight.direction));
          $&`,
      )
      .replace(
        'reflectedLight.directSpecular += lightColor',
        /* glsl */ `
          reflectedLight.directDiffuse += lightColor * leafTransmission
            * LTC_Evaluate(-normal, viewDir, position, mat3(1.0), rectCoords);
          // Keep the amber strip highlights pale green on the leaf surface.
          $& * vec3(0.44, 1.0, 1.2)`,
      )
    // A softer mip of the cutout estimates where the leaf thins toward its edge.
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <lights_physical_pars_fragment>', 'vec3 leafTransmission;\n' + lighting)
      .replace(
        '#include <lights_physical_fragment>',
        /* glsl */ `
          #include <lights_physical_fragment>
          // A waxy leaf reflects more light along its curves.
          material.specularColor *= 1.5;
        `,
      )
      .replace(
        '#include <alphatest_fragment>',
        /* glsl */ `
          float leafEdge = 1.0 - smoothstep(0.5, 1.0, texture2D(map, vMapUv, 1.5).a);
          vec3 paleGreen = diffuseColor.g * vec3(0.15, 1.15, 0.42);
          leafTransmission = mix(diffuseColor.rgb, paleGreen, 0.8) * mix(0.08, 0.75, leafEdge);
          #include <alphatest_fragment>
        `,
      )
  }
}

function glaze() {
  const wrap = document.createElement('canvas')
  wrap.width = 512
  wrap.height = 192
  const paint = wrap.getContext('2d')!
  const tint = paint.createLinearGradient(0, 0, 0, wrap.height)
  tint.addColorStop(0, '#dfc59e')
  tint.addColorStop(0.04, '#fff8e9')
  tint.addColorStop(0.75, '#fdfbf6')
  tint.addColorStop(0.96, '#e4d2b4')
  tint.addColorStop(1, '#93714e')
  paint.fillStyle = tint
  paint.fillRect(0, 0, wrap.width, wrap.height)
  paint.fillStyle = '#445e67'
  paint.fillRect(0, 13, wrap.width, 3)
  const insignia = document.querySelector('#insignia path')?.getAttribute('d')
  if (insignia) {
    // The outside of the cup is unwrapped clockwise from the handle.
    paint.translate(409, 90)
    paint.scale(-2.3, 2.3)
    paint.translate(-24, -20)
    paint.fillStyle = '#ff4123'
    paint.fill(new Path2D(insignia))
  }
  const map = new T.CanvasTexture(wrap)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

function pageEdges(geometry: T.BufferGeometry) {
  // The page block has no UVs. Follow the changing thickness of the
  // leaves from the bottom of the stack up to each side of the spread.
  const { position } = geometry.attributes
  const uv = new T.BufferAttribute(new Float32Array(position.count * 2), 2)
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, 0.5, position.getY(i) > 0.0035 ? 1 : 0)
  }
  geometry.setAttribute('uv', uv)
  const paper = document.createElement('canvas')
  paper.width = 4
  paper.height = 32
  const ink = paper.getContext('2d')!
  ink.fillStyle = '#fff'
  ink.fillRect(0, 0, 4, 32)
  ink.fillStyle = '#47301988'
  for (const y of [2, 4, 8, 13, 17, 20, 22, 26, 29, 30]) ink.fillRect(0, y, 4, 1)
  return new T.CanvasTexture(paper)
}

const indicatorColors = { cyan: 0x50ceff, green: 0x62ef96, amber: 0xffac53 }

function projectorLights(projector: T.Group, active: keyof typeof indicatorColors) {
  const facing = 0.65
  const spill = new T.PointLight(indicatorColors[active], 0, 0.14)
  spill.position.setFromCylindricalCoords(1.08, facing, 0)
  projector.add(spill)
  const lens = new T.SphereGeometry(0.032, 12, 8)
  function indicator(angle: number, color: number) {
    const material = new T.MeshBasicMaterial({ color, toneMapped: false })
    material.color.multiplyScalar(0.045)
    const lamp = new T.Mesh(lens, material)
    lamp.position.setFromCylindricalCoords(0.887, facing + angle, -0.045)
    projector.add(lamp)
    return material
  }
  const lamps = {
    cyan: indicator(-0.15, indicatorColors.cyan),
    green: indicator(0, indicatorColors.green),
    amber: indicator(0.15, indicatorColors.amber),
  }
  return (time: number) => {
    const pulse = 0.5 + 0.5 * Math.cos((time * Math.PI * 2) / 5.5)
    lamps[active].color.copy(spill.color).multiplyScalar(0.15 + 0.36 * pulse)
    spill.intensity = 0.0003 + 0.0011 * pulse
  }
}

// The loose plan shows the whole array. Two observing runs occupy the
// facing pages of the notebook, leaving the outer margin for the pen.
function drawing(bound: boolean, stain?: HTMLImageElement) {
  const page = document.createElement('canvas')
  page.width = 1024
  page.height = 720
  const ink = page.getContext('2d')!
  ink.fillStyle = bound ? '#f0dfba' : '#d5d9df'
  ink.fillRect(0, 0, 1024, 720)
  ink.strokeStyle = '#30495e'
  function line(x: number, y: number, dx: number, dy: number) {
    ink.beginPath()
    ink.moveTo(x, y)
    ink.lineTo(x + dx, y + dy)
    ink.stroke()
  }
  function track(x: number, y: number, r: number, ratio: number, tilt: number) {
    ink.beginPath()
    ink.ellipse(x, y, r, r * ratio, tilt, 0, 2 * Math.PI)
    ink.stroke()
  }
  ink.globalAlpha = 0.13
  for (let y = 64; y < 690; y += 24) line(38, y, 948, 0)
  if (bound) {
    const binding = ink.createLinearGradient(454, 0, 570, 0)
    binding.addColorStop(0, 'transparent')
    binding.addColorStop(0.5, '#3d250f')
    binding.addColorStop(1, 'transparent')
    ink.fillStyle = binding
    ink.fillRect(454, 0, 116, 720)
  } else {
    for (let x = 40; x < 990; x += 24) line(x, 40, 0, 640)
    ink.globalAlpha = 0.86
    ink.lineWidth = 1.8
    ink.strokeRect(40, 40, 944, 640)
    for (const r of [82, 169, 172, 203, 212]) track(343, 346, r, 1, 0)
    for (let i = 0; i < 32; i++) {
      const a = (i * Math.PI) / 16
      const x = Math.cos(a),
        y = Math.sin(a)
      line(343 + 165 * x, 346 + 165 * y, 58 * x, 58 * y)
      track(343 + 188 * x, 346 + 188 * y, 6, 1, 0)
    }
    line(84, 346, 510, 0)
    line(343, 84, 0, 524)
    for (const angle of [-0.22, 0.94]) track(343, 346, 254, 0.42, angle)
  }
  ink.lineWidth = 2.9
  ink.globalAlpha = 0.82
  for (const x of bound ? [68, 558] : [639]) {
    const width = bound ? 360 : 300
    const y = x < 100 ? 220 : 352
    line(x, y, width, 0)
    line(x, y - 84, 0, 151)
    ink.beginPath()
    for (let i = 0; i < width; i++) {
      const r = i / width
      const signal = Math.sin((x < 100 ? 32 : 49) * r) * Math.exp(-55 * (r - 0.38) ** 2)
      ink.lineTo(x + i, y - 66 * signal + 3 * Math.sin(i * 0.73))
    }
    ink.stroke()
    if (x < 100) track(x + 138, y, 78, 0.78, -0.12)
    for (const row of [0, 1, 2, 4, 5]) {
      const baseline = (x < 100 ? 424 : 115) + row * 24
      const length = width * (0.65 + 0.29 * Math.sin(x + row * 2))
      for (let i = 0; i < length; i += 4) {
        if (i % 46 < 9) continue
        const curl = Math.sin(i * 1.18 + row)
        line(x + i, baseline + curl * 3, 4 + curl, -5 - 5 * curl)
      }
    }
  }
  if (stain) {
    // The ring fills about a third of the PNG. Match the mug's 71 mm foot
    // and let the upper and right edges of the sheet clip the stain.
    ink.translate(925, 101)
    ink.rotate(0.94)
    ink.globalAlpha = 0.64
    ink.drawImage(stain, -370, -370, 740, 740)
  }
  const map = new T.CanvasTexture(page)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  map.flipY = !bound
  return map
}

function bentwoodRail() {
  const radius = 0.42
  const halfArc = Math.asin(0.178 / radius)
  // Keep the section slim so the gaps remain visible from above the desk.
  const bevel = 0.0015
  const inner = radius - 0.014 + bevel
  const outer = radius + 0.014 - bevel
  const edge = 0.0075 - bevel
  const turn = Math.PI / 2
  const section = new T.Path()
  section.absarc(inner, -edge, bevel, 2 * turn, 3 * turn)
  section.absarc(outer, -edge, bevel, -turn, 0)
  section.absarc(outer, edge, bevel, 0, turn)
  section.absarc(inner, edge, bevel, turn, 2 * turn)
  section.closePath()
  const profile = section.getPoints(2)
  const rail = new T.LatheGeometry(profile, 48, -halfArc, 2 * halfArc)
  // Unwrap the grain by distance around the section and along the bend.
  const across = [0]
  for (let i = 1; i < profile.length; i++) {
    across.push(across[i - 1] + profile[i].distanceTo(profile[i - 1]))
  }
  const { uv } = rail.attributes
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, across[i % profile.length], uv.getX(i) * 2 * halfArc * radius)
  }
  // Center the arch between the legs with both ends at the same height.
  return rail
    .rotateX(-Math.PI / 2)
    .translate(0, -radius * Math.cos(halfArc), 0)
    .rotateY(-Math.PI / 2)
}

export function writingDesk(
  renderer: T.WebGLRenderer,
  manager: T.LoadingManager,
  flange: T.MeshStandardMaterial,
  aluminum: T.MeshStandardMaterial,
  woodGrain: T.Texture,
  refresh: () => void,
) {
  const group = new T.Group()
  // Satin panels keep a broad highlight without the hull's worn finish.
  const satin = aluminum.clone()
  satin.roughnessMap = null
  satin.roughness = 0.44
  satin.metalness = 0.78
  satin.normalMap = aluminum.normalMap!.clone()
  satin.normalMap.repeat.set(0.16, 2.4)
  satin.normalScale.set(0.25, 1.5)
  // Fine bead blasting breaks up the highlights on the raised inserts.
  const insert = satin.clone()
  const grain = new T.CanvasTexture(new FlakesTexture(256, 256))
  grain.wrapS = grain.wrapT = T.RepeatWrapping
  grain.anisotropy = 4
  grain.repeat.set(6, 5)
  insert.normalMap = grain
  insert.normalScale.set(0.09, 0.15)
  insert.map = aluminum.map!.clone()
  insert.map.repeat.set(0.22, 2.4)
  const top = insert.clone()
  top.color.setHex(0x8092a9)
  top.roughness = 0.5
  top.metalness = 0.37
  function slab(
    w: number,
    h: number,
    d: number,
    finish: T.Material,
    x: number,
    y: number,
    z: number,
    radius = 0.012,
  ) {
    const panel = new T.Mesh(new RoundedBoxGeometry(w, h, d, 3, radius), finish)
    panel.position.set(x, y, z)
    group.add(panel)
    return panel
  }
  // A flush writing insert sits inside a cast frame. Split the light
  // guide at the ends where the two removable equipment bays slide in.
  const rubber = new T.MeshStandardMaterial({ color: 0x101728, roughness: 0.79 })
  const enamel = new T.MeshStandardMaterial({ color: 0xb1becf, metalness: 0.28, roughness: 0.4 })
  const wood = new T.MeshStandardMaterial({ map: woodGrain, roughness: 0.52 })
  wood.color.setRGB(1.8, 2.4, 2.6)
  const rail = bentwoodRail()
  const trimWidth = 0.028
  const trimLength = 0.61
  const panels: T.BufferGeometry[] = []
  const lightGuide = new T.MeshBasicMaterial({ color: 0x81caeb, toneMapped: false })
  // Center the desk on the window and leave a 4 cm rim outside each bay.
  const width = 2.44
  const bayStart = 0.435
  const bayWidth = width / 2 - bayStart - 0.04
  const shell = slab(width, 0.1, 0.564, flange, 0, -0.032, 0.305, 0.046)
  shell.scale.y = 0.52
  slab(width - 0.02, 0.022, 0.55, rubber, 0, -0.06, 0.305)
  slab(width - 0.03, 0.021, 0.544, aluminum, 0, -0.076, 0.305)
  slab(0.85, 0.013, 0.515, rubber, 0, -0.009, 0.306)
  slab(0.84, 0.014, 0.505, top, 0, -0.007, 0.306)
  slab(0.76, 0.0025, 0.004, lightGuide, 0, -0.058, 0.581, 0.001)
  for (const side of [-1, 1]) {
    const bay = side * (bayStart + bayWidth / 2)
    slab(bayWidth, 0.013, 0.505, rubber, bay, -0.01, 0.306)
    slab(bayWidth - 0.01, 0.014, 0.495, insert, bay, -0.007, 0.306)
    slab(bayWidth - 0.1, 0.003, 0.004, lightGuide, bay, -0.058, 0.581, 0.001)
    // A pair of legs mounts to a rail just outside the writing insert.
    const x = side * (bayStart + 0.06)
    slab(0.1, 0.034, 0.45, aluminum, x, -0.102, 0.305)
    for (const z of [0.135, 0.475]) {
      slab(0.064, 0.7, 0.064, enamel, x, -0.46, z)
      slab(0.076, 0.054, 0.076, satin, x, -0.141, z, 0.008)
      slab(0.073, 0.009, 0.073, rubber, x, -0.17, z, 0.004)
      // Center a strip on each face, leaving the metal corners exposed.
      for (let face = 0; face < 4; face++) {
        const panel = new RoundedBoxGeometry(trimWidth, trimLength, 0.003, 2, 0.0015)
        const { uv } = panel.attributes
        for (let i = 0; i < uv.count; i++) {
          uv.setXY(i, (panels.length + uv.getX(i)) * trimWidth, uv.getY(i) * trimLength)
        }
        panel
          .translate(0, 0, 0.0315)
          .rotateY((face * Math.PI) / 2)
          .translate(x, -0.478, z)
        panels.push(panel)
      }
    }
    // Space the three bows 50 mm apart, center to center.
    const bows = new T.InstancedMesh(rail, wood, 3)
    bows.position.set(x, -0.357, 0.305)
    for (let i = 0; i < bows.count; i++) {
      bows.setMatrixAt(i, new T.Matrix4().makeTranslation(0, -i * 0.05, 0))
    }
    group.add(bows)
  }
  group.add(new T.Mesh(mergeGeometries(panels), wood))
  // Only the projector bay needs a grille.
  const vents = new T.InstancedMesh(
    new RoundedBoxGeometry(0.122, 0.004, 0.0045, 1, 0.002),
    rubber,
    8,
  )
  for (let i = 0; i < vents.count; i++) {
    vents.setMatrixAt(
      i,
      new T.Matrix4().makeTranslation(-bayStart - 0.09, -0.001, 0.385 + i * 0.0095),
    )
  }
  group.add(vents)

  const projector = new T.Group()
  projector.scale.setScalar(0.08)
  projector.position.set(-0.565, 0.3833 * projector.scale.y, 0.23)
  group.add(projector)
  const updateLights = projectorLights(projector, 'green')
  updateLights(0)
  const vine = new T.Group()
  vine.scale.setScalar(0.58)
  vine.position.set(-0.776, -0.002, 0.121)
  const succulent = new T.Group()
  succulent.scale.setScalar(0.36)
  succulent.position.set(-0.774, -0.001, 0.234)
  succulent.rotation.y = 2.6
  group.add(vine, succulent)
  const pad = holoPad(satin, rubber)
  pad.position.set(0.588, 0, 0.256)
  pad.rotation.y = -0.18
  group.add(pad)

  let disposed = false
  const plans = drawing(false)
  const sheets = [
    [-0.256, 0.274, -0.15],
    [-0.248, 0.343, 0.27],
    [-0.217, 0.321, -0.018],
  ]
  for (const [i, [x, z, yaw]] of sheets.entries()) {
    const paper = new T.PlaneGeometry(0.317, 0.224, 20, 16)
    const vertices = paper.attributes.position
    for (let j = 0; j < vertices.count; j++) {
      const corner = Math.max(0, Math.abs(vertices.getX(j)) + vertices.getY(j) - 0.205)
      if (i === 2) vertices.setZ(j, corner * corner * 2.2)
    }
    paper.computeVertexNormals()
    const sheet = new T.Mesh(
      paper.rotateX(-Math.PI / 2),
      new T.MeshStandardMaterial({
        map: i === 1 ? null : plans,
        color: i === 1 ? 0xc2c0b3 : 0xffffff,
        roughness: 0.95,
        side: T.DoubleSide,
      }),
    )
    sheet.rotation.y = yaw
    sheet.position.set(x, 0.0006 + i * 0.0008, z)
    if (i === 2) {
      new T.ImageLoader(manager).load('/assets/quarters/coffee-ring.png', (stain) => {
        if (!disposed) sheet.material.map = drawing(false, stain)
      })
    }
    group.add(sheet)
  }
  const book = new T.Group()
  book.position.set(0.12, 0, 0.379)
  book.rotation.y = -0.175
  group.add(book)
  const cup = new T.Group()
  cup.position.set(0.271, coasterHeight, 0.195)
  cup.rotation.y = -0.1
  group.add(cup)
  const coaster = new T.Mesh(
    new T.CylinderGeometry(coasterRadius, coasterRadius - 0.002, coasterHeight, 64),
    rubber,
  )
  coaster.position.y = -coasterHeight / 2
  const lip = new T.Mesh(new T.TorusGeometry(coasterRadius - 0.0015, 0.0015, 10, 64), satin)
  lip.rotation.x = -Math.PI / 2
  cup.add(coaster, lip)
  const coffee = new T.Mesh(
    new T.CircleGeometry(0.0374, 48),
    new T.MeshStandardMaterial({
      color: 0x211207,
      roughness: 0.32,
      metalness: 0.04,
    }),
  )
  coffee.rotation.x = -Math.PI / 2
  coffee.position.y = 0.083
  cup.add(coffee)

  function light(part: T.Object3D) {
    part.layers.enable(1)
    if (part instanceof T.Mesh && !part.material.transparent)
      part.castShadow = part.receiveShadow = true
  }
  group.traverse(light)
  group.add(deskShadows(book, sheets, pad))
  const updateShadows = propShadows(
    [insert, top],
    [
      { object: cup, foot: coasterRadius, radius: 0.042, height: 0.1 },
      { object: projector, foot: 0.83, radius: 0.88, height: 0.76 },
      // The curved feet meet the desktop at different heights in model space.
      { object: vine, radius: 0.0565, height: 0.155 },
      { object: succulent, radius: 0.0558, height: 0.155 },
    ],
  )
  const models = new GLTFLoader(manager).setPath('/assets/quarters/')
  function load(name: string, parent: T.Group) {
    models.load(name + '.glb', ({ scene }) => {
      if (disposed) return
      scene.traverse((part) => {
        light(part)
        if (!(part instanceof T.Mesh)) return
        if (part.material.name === 'pages') {
          part.material.map = drawing(true)
          part.material.color.setHex(0xffffff)
        }
        if (part.material.name === 'edges') part.material.map = pageEdges(part.geometry)
        if (name === 'vine') vineLeaves(part.material)
        if (name === 'haworthia' && part.material.name === 'Backlit leaves') {
          part.material.color.setRGB(0.27, 0.52, 0.59)
          part.material.emissive.setRGB(0.028, 0.08, 0.072)
        }
        if (name === 'projector') {
          part.material.emissiveMap = part.material.map
          part.material.emissive.setHex(0x356fbc)
        }
        if (name === 'mug') {
          part.material.map = glaze()
          part.material.roughnessMap = aluminum.roughnessMap
          part.material.roughness = 0.75
          part.material.normalMap = flange.normalMap
          part.material.normalScale.setScalar(0.16)
        }
      })
      // Both pots share the same ceramic, soil and geometry.
      if (name === 'haworthia') vine.add(scene.getObjectByName('Planter')!.clone())
      if (name === 'pen') {
        // Both tapered ends should touch the curve of the right page.
        scene.position.set(0.075, 0.017, 0)
        scene.rotation.set(0, 1.92, 0.01)
      }
      parent.add(scene)
      refresh()
    })
  }
  load('mug', cup)
  load('notebook', book)
  load('pen', book)
  load('projector', projector)
  load('haworthia', succulent)
  load('vine', vine)
  const vapour = coffeeSteam(renderer)
  vapour.steam.position.y = coffee.position.y
  cup.add(vapour.steam)
  return {
    group,
    update(ray: T.Raycaster | undefined, time: number, dt: number) {
      if (updateShadows()) refresh()
      updateLights(time)
      vapour.update(ray, dt)
    },
    dispose() {
      disposed = true
      vapour.dispose()
    },
  }
}
