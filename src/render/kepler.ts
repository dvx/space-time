import * as T from 'three'
import { flybyBlur } from './flyby-blur'
import { repairSwarm } from './repair-swarm'
import { simplexNoise } from './phase'
import nebulaFragment from './shaders/nebula.frag.glsl?raw'
import shieldFragment from './shaders/impact-shield.frag.glsl?raw'
import wakeVertex from './shaders/drive-wake.vert.glsl?raw'
import wakeFragment from './shaders/drive-wake.frag.glsl?raw'
import { Stars } from '@pmndrs/vanilla'
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { CopyShader } from 'three/addons/shaders/CopyShader.js'
import { Lensflare, LensflareElement } from 'three/addons/objects/Lensflare.js'
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'
import { getFresnelMat } from './getFresnelMat'
import { emission, glow, mist } from './plasma'
import { LightningStrike } from '../vendor/LightningStrike.js'
import type { Textures } from './orbits'

const stops = { offer: 0, beam: 0.24, planet: 1, flight: 1 }
export type KeplerView = keyof typeof stops

// Motion cues on the original welcome and engine timeline, in milliseconds.
export const approachMs = { enter: 650, pass: 3900, crossing: 6950, burn: 12460, fade: 13850, end: 15250 }

// The chime starts as the hull clears the electrified rail. The Japanese
// announcement starts 880 ms into the welcome recording.
export const beamMs = 23520
export const welcomeMs = beamMs + 5150

// Ease down to a low pass over the glass. Only the launch effects switch
// to the original engine clock at ignition. The camera keeps gliding.
const cruise = approachMs.burn - approachMs.enter
const originalBeamMs = 27520
const originalWelcomeMs = 26500
const cruiseRate = cruise / (cruise + originalWelcomeMs)
const slowdown = 0.3
export function approachTime(audioMs: number) {
  if (audioMs <= approachMs.enter) return audioMs
  if (audioMs >= welcomeMs + approachMs.burn) return audioMs - welcomeMs
  // Retime the approach and mirror pass separately, matching speed at the rail.
  const inbound = T.MathUtils.smoothstep(audioMs, approachMs.enter, beamMs)
  const skim = T.MathUtils.smoothstep(audioMs, beamMs, welcomeMs + approachMs.burn)
  const railShift = originalBeamMs - beamMs
  const glideMs = audioMs + railShift * inbound - (railShift + welcomeMs - originalWelcomeMs) * skim
  const progress = (glideMs - approachMs.enter) / (cruise + originalWelcomeMs)
  const glide = progress + slowdown * progress * (1 - progress)
  return approachMs.enter + cruise * glide
}

// One pullback across the three pages. Interpolate distance logarithmically
// so the foreground rail doesn't rush past in the first few frames.
const radius = 1.045
// One globe radius is one scene unit. The Moon is about 60 Earth radii away.
const ringScale = 15 / radius
const close = new T.Vector3(905, 766, 2.18)
const orbitAngle = T.MathUtils.degToRad(27)
const station = new T.Vector3(460, -89, 4.36)
const wide = new T.Vector3(325, -15, 2.4 * ringScale)
const arrival = new T.Vector3(265, -30, 2.03 * ringScale)

// The sky and the glass share one bake. The glass samples the softer mip levels.
function bakeNebula(renderer: T.WebGLRenderer, target: T.WebGLRenderTarget, sky: T.Color) {
  const material = new T.ShaderMaterial({
    uniforms: { sky: { value: sky.clone().convertLinearToSRGB() } },
    vertexShader: CopyShader.vertexShader,
    fragmentShader: simplexNoise + nebulaFragment,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  })
  const quad = new FullScreenQuad(material)
  const previous = renderer.getRenderTarget()
  try {
    renderer.setRenderTarget(target)
    quad.render(renderer)
  } finally {
    renderer.setRenderTarget(previous)
    quad.dispose()
    material.dispose()
  }
}

function serviceCage(pipeRadius: number, bendRadius: number, halfStep: number, sections: number,
  housing: T.MeshStandardMaterial) {
  const span = bendRadius * Math.sin(halfStep)
  // Build one flat of the octagon, then instance it around the bore.
  // The corner rails sit on the intersections of adjacent flats.
  const sides = 8
  const face = pipeRadius * Math.cos(Math.PI / sides)
  const halfWidth = pipeRadius * Math.sin(Math.PI / sides)
  const steel = 0xffffff
  const edge = 0xccd4db
  const graphite = 0x9da5ad
  const parts: T.BufferGeometry[] = []
  function plate(x: number, y: number, z: number, width: number, length: number, depth: number,
    finish: number, angle = 0, marking?: 'collar' | 'rail') {
    const part = new T.BoxGeometry(width, length, depth)
    const paint = addPart(part, finish)
    const { color, normal, uv } = part.attributes
    // Match the feed's tile density across each pair of box faces.
    const tile = 2 * Math.PI * pipeRadius
    for (let i = 0; i < uv.count; i++) {
      // The open frame screens the faces inside the bore from the sky.
      // Store their exposure once, before instancing the eight flats.
      const exposure = 0.62 + 0.38 * normal.getZ(i)
      color.setXYZ(i, color.getX(i) * exposure, color.getY(i) * exposure, color.getZ(i) * exposure)
      // The top of the stencil holds the collar stripes, the bottom the
      // dashed line along the rail. Only coat the outward face of each.
      if (normal.getZ(i) > 0) {
        if (marking === 'collar') paint.setXY(i, uv.getX(i), (96 + 160 * uv.getY(i)) / 256)
        if (marking === 'rail') paint.setXY(i, uv.getY(i), (32 + 12 * uv.getX(i)) / 256)
      }
      const u = i < 8 ? depth : width
      const v = i >= 8 && i < 16 ? depth : length
      uv.setXY(i, uv.getX(i) * u / tile, uv.getY(i) * v / tile)
    }
    part.rotateZ(angle)
    part.translate(x, y, z)
  }
  function addPart(part: T.BufferGeometry, finish: number) {
    const tint = new T.Color(finish)
    const colors = new T.BufferAttribute(new Float32Array(part.attributes.position.count * 3), 3)
    for (let i = 0; i < colors.count; i++) colors.setXYZ(i, tint.r, tint.g, tint.b)
    part.setAttribute('color', colors)
    // Unmarked fittings sample the transparent corner of the stencil.
    const paint = new T.BufferAttribute(new Float32Array(colors.count * 2), 2)
    part.setAttribute('stencilUv', paint)
    parts.push(part)
    return paint
  }

  plate(halfWidth, 0, face, 0.095, 2 * span, 0.11, graphite)
  plate(halfWidth, 0, face + 0.06, 0.045, 2 * span, 0.025, edge, 0, 'rail')
  // A pair of recessed lines passes through the webs of the split collars.
  for (const x of [-0.11, 0.11]) {
    plate(x, 0, 0.93, 0.055, 2 * span, 0.055, steel)
  }
  for (const side of [-1, 1]) {
    const end = side * span
    const hub = side * 1.36
    for (const y of [end - side * 0.09, hub]) {
      const striped = y === hub ? side > 0 : side < 0
      plate(0, y, face, 2 * halfWidth, 0.18, 0.14, graphite, 0, striped ? 'collar' : undefined)
      plate(0, y, 0.94, 0.46, 0.19, 0.16, steel)
      for (const sign of [-1, 1]) {
        plate(0, y + sign * 0.085, face + 0.07, 2 * halfWidth, 0.034, 0.06, edge)
        plate(sign * 0.19, y, 1.14, 0.056, 0.13, 0.35, steel)
        plate(sign * 0.41, y, face + 0.1, 0.075, 0.095, 0.045, steel)
      }
    }
    // Slotted equipment trays alternate with open triangular truss bays.
    const tray = side * 2.8
    plate(0, tray, face - 0.035, 2 * halfWidth, 0.105, 0.09, steel)
    for (const sign of [-1, 1]) {
      plate(sign * 0.34, tray, face, 0.065, 0.88, 0.085, steel)
      plate(sign * 0.49, hub, face, 0.16, 0.42, 0.19, graphite)
      plate(sign * 0.49, hub, face + 0.1, 0.095, 0.25, 0.03, steel)
    }
    for (let i = -3; i <= 3; i++) {
      plate(0, tray + i * 0.125, face + 0.04, 0.68, 0.045, 0.055, i === 0 ? edge : steel)
    }
    const run = Math.abs(end - hub)
    // Seat the diagonal just inside the corner rails and the split collars.
    plate(0, (end + hub) / 2, face - 0.075, 0.055, Math.hypot(run, 2 * halfWidth), 0.06,
      steel, side * Math.atan2(2 * halfWidth, run))
    plate(0, side * 1.03, face + 0.13, 2 * halfWidth, 0.04, 0.04, edge)
    plate(halfWidth, side * 1.03, face + 0.06, 0.07, 0.08, 0.18, graphite)
  }
  // Bow the two harnesses out from their clamps, clear of the collar lips.
  for (const x of [0.26, 0.32]) {
    const harness = new T.CatmullRomCurve3([
      new T.Vector3(x, -1.36, face + 0.08),
      new T.Vector3(x - 0.12, -0.7, face + 0.33),
      new T.Vector3(x - 0.23, 0.34, face + 0.36),
      new T.Vector3(x - 0.15, 1.36, face + 0.08),
    ])
    addPart(new T.TubeGeometry(harness, 16, 0.018, 6), x === 0.26 ? graphite : steel)
  }
  plate(-0.32, 0, face, 0.065, 2.72, 0.075, graphite)
  plate(-0.32, 0, face + 0.05, 0.026, 2.72, 0.025, edge)
  plate(-0.32, 0, face + 0.055, 0.26, 0.52, 0.14, graphite)
  plate(-0.32, 0, face + 0.13, 0.18, 0.39, 0.025, steel)
  for (const y of [-0.12, 0, 0.12]) {
    plate(-0.32, y, face + 0.15, 0.13, 0.055, 0.025, graphite)
  }

  const frameMetal = housing.clone()
  frameMetal.color.setHex(0xabc0d5)
  frameMetal.vertexColors = true
  const cage = new T.InstancedMesh(mergeGeometries(parts), frameMetal, sides * sections)
  // Each module follows a chord so the end collars meet along the curve.
  const center = bendRadius * Math.cos(halfStep)
  const flat = new T.Matrix4()
  for (let section = 0; section < sections; section++) {
    const angle = (2 * section + 1 - sections) * halfStep
    const joint = new T.Matrix4().makeRotationZ(angle)
    joint.setPosition(center * Math.cos(angle) - bendRadius, center * Math.sin(angle), 0)
    for (let i = 0; i < sides; i++) {
      flat.makeRotationY((i + 0.5) * 2 * Math.PI / sides)
      cage.setMatrixAt(section * sides + i, flat.premultiply(joint))
    }
  }
  return cage
}

// Lensflare requires square maps for the engines. Crop the empty space
// above and below the two beam streaks.
function anamorphicFlare(source: 'engine' | 'beam' | 'counter') {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = source === 'engine' ? 512 : 128
  const ctx = canvas.getContext('2d')!
  ctx.translate(canvas.width / 2, canvas.height / 2)
  ctx.globalCompositeOperation = 'lighter'
  function band(y: number, width: number, height: number, color: string) {
    ctx.save()
    ctx.translate(0, y)
    ctx.scale(width, height)
    const light = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    light.addColorStop(0, color)
    light.addColorStop(1, 'transparent')
    ctx.fillStyle = light
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
  }
  if (source === 'counter') {
    band(0, 256, 4, '#ffe278d6')
    band(0, 128, 9, '#ffca40a6')
    band(0, 62, 25, '#ffb23872')
    band(0, 36, 5, '#fff3c6')
  } else if (source === 'beam') {
    band(0, 64, 64, '#ff412375')
    band(0, 28, 28, '#ff4123d0')
    band(0, 216, 9, '#ff2a1675')
    band(0, 256, 2, '#ff4123')
    band(0, 110, 2, '#ff6746')
    band(0, 19, 19, '#ff6945ab')
    band(0, 14, 14, '#fff0dc')
    band(0, 8, 8, '#ffffff')
    band(0, 23, 2, '#ffffff')
  } else {
    band(0, 190, 38, '#215aff50')
    band(0, 244, 8, '#337bff66')
    band(0, 256, 1.6, '#65caffff')
    band(0, 88, 2, '#edffff')
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}

export function kepler(fx: Textures, steelMap: T.Texture | undefined, ready: () => void) {
  const bands = anamorphicFlare('engine')
  const scene = new T.Scene()
  const openingFov = 35
  const wideNear = 0.04
  const camera = new T.PerspectiveCamera(openingFov, 1, wideNear, 120)
  let disposed = false
  const manager = new T.LoadingManager(() => {
    if (!disposed) ready()
  })
  const loader = new T.TextureLoader(manager).setPath('/assets/kepler/')
  const terrain = loader.load('2k_mercury.jpg')
  const weather = loader.load('2k_earth_clouds.jpg')
  terrain.colorSpace = T.SRGBColorSpace
  scene.background = new T.Color(0x02060d)
  const noise = new ImprovedNoise()
  const dust = new T.WebGLRenderTarget(4096, 1024, {
    colorSpace: T.SRGBColorSpace,
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  const bandOffset = new T.Vector3(0, -15, -70)
  const band = new T.Mesh(
    new T.PlaneGeometry(124, 31),
    new T.MeshBasicMaterial({ map: dust.texture, depthWrite: false, toneMapped: false }),
  )
  band.rotation.z = -0.38
  scene.add(band)
  // Map a reflected sky direction to the same camera-relative plane as the visible dust.
  const dustProjection = new T.Matrix3()
    .makeScale(-bandOffset.z, -bandOffset.z)
    .translate(-bandOffset.x, -bandOffset.y)
    .rotate(band.rotation.z)
    .scale(1 / band.geometry.parameters.width, 1 / band.geometry.parameters.height)
    .translate(0.5, 0.5)
  // Keep the sky steady through the flyby. The default star shader pulses if animated.
  const stars = new T.Group()
  scene.add(stars)
  for (const [factor, count] of [
    [1, 5800],
    [1.45, 2900],
    [2.5, 720],
    [4.5, 110],
  ]) {
    stars.add(new Stars({ radius: 44, depth: 10, count, factor, fade: true, saturation: 0.12 }))
  }
  const sky = new T.HemisphereLight(0xa6c5ff, 0x354f65, 0.21)
  scene.add(sky)
  const sun = new T.DirectionalLight(0xdcfaff, 4.1)
  // Frame the sun just above the apparent edge of the unit sphere on slide 4.
  const limb = 1 / Math.sqrt(close.z ** 2 - 1)
  const horizon = new T.Vector3(-2, 4, 0).normalize()
  const tilt = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), orbitAngle)
  const sunrise = horizon
    .clone()
    .multiplyScalar(limb + 0.03)
    .setZ(-1)
    .applyQuaternion(tilt)
  // Let the upper atmosphere catch the light while the surface is still dark.
  const dawn = horizon.multiplyScalar(0.76).setZ(-1).applyQuaternion(tilt)
  const flare = emission(scene, fx, 0xffac5d, 0.48).body
  const projectedSun = new T.Vector3()
  mist(flare, bands, 0xffffff, 6, 1)
  mist(flare, fx.aura, 0xffe4b7, 4, 1).scale.y = 0.038
  const glare = flare.children.map((sprite) => {
    sprite.renderOrder = 2
    const material = (sprite as T.Sprite).material
    material.depthTest = false
    return { material, opacity: material.opacity }
  })
  sun.castShadow = true
  // Keep the shadow map tight around Kepler but deep enough to reach the ring.
  sun.shadow.camera = new T.OrthographicCamera(-1.1, 1.1, 1.1, -1.1, 0.5, 2 * ringScale)
  sun.shadow.radius = 4
  sun.shadow.autoUpdate = false
  scene.add(sun, sun.target)

  const world = new T.Group()
  world.rotation.set(-0.31, 0, 0.445, 'ZXY')
  const panelUp = new T.Vector3(0, 1, 0).applyQuaternion(world.quaternion)
  // Light the station's front while keeping a crescent of Kepler in shadow.
  const daylight = new T.Vector3(1, -0.02, 0.88).applyQuaternion(world.quaternion).setLength(5)
  scene.add(world)
  // Local fill preserves the night-side weather without lighting the eclipsed rail.
  const fill = new T.PointLight(0x9ecbff, 18, 6)
  fill.position.set(1.8, 1.4, 3)
  scene.add(fill)
  const globe = new T.SphereGeometry(1, 160, 96)
  const ground = new T.Mesh(
    globe,
    new T.MeshPhongMaterial({
      color: 0x7997cc,
      map: terrain,
      bumpMap: terrain,
      bumpScale: 0.003,
      specular: 0x0a0c10,
      shininess: 12,
    }),
  )
  const clouds = new T.Mesh(
    globe,
    new T.MeshLambertMaterial({
      color: 0xfff2ec,
      alphaMap: weather,
      transparent: true,
      depthWrite: false,
    }),
  )
  ground.castShadow = true
  clouds.scale.setScalar(1.005)
  const atmosphereRadius = 1.024
  const rim = getFresnelMat(atmosphereRadius)
  const air = new T.Mesh(globe, rim)
  air.scale.setScalar(atmosphereRadius)
  air.renderOrder = 1
  // At the chase camera's near plane, the distant shells can round to the
  // same depth as the terrain. Bias both overlays forward by two depth units.
  for (const layer of [clouds.material, rim]) {
    layer.polygonOffset = true
    layer.polygonOffsetUnits = -2
  }
  // Kepler spins about its own axis, inclined to the collider's orbit.
  const planet = new T.Group()
  planet.rotation.z = -0.24
  planet.add(ground, clouds, air)
  world.add(planet)

  // Keep all channels registered at the grazing angle of the close pass.
  function surface(prefix: string, extension: string, across = 1) {
    function load(channel: string) {
      const texture = loader.load(prefix + '_' + channel + extension)
      texture.wrapS = texture.wrapT = T.RepeatWrapping
      texture.repeat.x = across
      texture.anisotropy = 16
      return texture
    }
    const ambientCG = prefix.endsWith('_1K-JPG')
    const map = load(ambientCG ? 'Color' : 'basecolor')
    map.colorSpace = T.SRGBColorSpace
    return {
      map,
      normalMap: load(ambientCG ? 'NormalGL' : 'normal'),
      roughnessMap: load(ambientCG ? 'Roughness' : 'roughness'),
    }
  }
  const plating = surface('Sci_fi_Metal_Panel_007', '.png')
  const vents = surface('Sci_fi_Metal_Panel_004', '.jpg', 8)
  const lights = loader.load('Sci_fi_Metal_Panel_004_emissive.jpg')
  lights.wrapS = lights.wrapT = T.RepeatWrapping
  lights.repeat.copy(vents.map.repeat)
  lights.anisotropy = vents.map.anisotropy
  lights.colorSpace = T.SRGBColorSpace
  const solar = surface('SolarPanel003_1K-JPG', '.jpg')
  const studio = new RGBELoader(manager).load('/assets/studio_small_08_1k.hdr')
  studio.mapping = T.EquirectangularReflectionMapping
  // Sample the larger plates separately to vary the finish across groups of bays.
  const patina = loader.load('MetalPlates008_1K-JPG_Color.jpg')
  patina.wrapS = patina.wrapT = T.RepeatWrapping
  patina.anisotropy = plating.map.anisotropy
  const satin = {
    envMap: studio,
    envMapIntensity: 0.045,
    normalScale: new T.Vector2(0.76, 0.76),
    roughness: 0.56,
  }
  const housing = new T.MeshStandardMaterial({
    ...plating,
    ...satin,
    color: 0x809cb9,
    metalness: 0.8,
  })
  const track = new T.Group()
  track.rotation.x = Math.PI / 2
  track.scale.setScalar(ringScale)
  world.add(track)
  function rail<M extends T.Material>(r: number, thickness: number, material: M, segments = 512) {
    // Keep the long silhouette smooth. The thin service pipes need fewer
    // faces around their cross-section than the main pressure hull.
    const sides = thickness === tube ? 24 : thickness >= 0.0015 ? 12 : 8
    const geometry = new T.TorusGeometry(r, thickness, sides, segments)
    // The two UV axes wrap the orbit and the tube respectively. Round to a
    // full tile at the join, including on the much thinner coolant lines.
    const uv = geometry.attributes.uv
    const repeats = Math.round(r / thickness)
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * repeats)
    const hoop = new T.Mesh(geometry, material)
    track.add(hoop)
    return hoop
  }
  const tube = 0.0055
  const hull = rail(radius, tube, housing)
  hull.receiveShadow = true
  const pipes = surface('Sci-fi_Pipes_001', '.jpg')
  for (const map of Object.values(pipes)) map.rotation = Math.PI / 2
  const copper = new T.MeshStandardMaterial({
    ...pipes,
    ...satin,
    color: 0xffaa67,
    metalness: 0.58,
  })
  const conduitRadius = 0.0009
  const conduit = rail(radius + tube, conduitRadius, copper.clone())
  conduit.receiveShadow = true
  const pipeRadius = 0.00065
  for (const sign of [-1, 1]) {
    const line = rail(radius, pipeRadius, copper)
    line.position.z = sign * tube
    line.receiveShadow = true
  }
  const unit = new T.Object3D()
  const collar = new T.MeshStandardMaterial({
    ...vents,
    ...satin,
    emissiveMap: lights,
    emissive: 0x6bc3e3,
    color: 0x657e99,
    metalness: 0.78,
  })
  // Turn the vent sleeve back into the pressure hull at both ends. The
  // shallow bevel catches a highlight on each side of the recessed grille.
  const profile = [
    new T.Vector2(0.0048, -0.0025),
    new T.Vector2(0.0059, -0.0025),
    new T.Vector2(0.0061, -0.0023),
    new T.Vector2(0.0061, -0.002),
    new T.Vector2(0.006, -0.0018),
    new T.Vector2(0.006, 0.0018),
    new T.Vector2(0.0061, 0.002),
    new T.Vector2(0.0061, 0.0023),
    new T.Vector2(0.0059, 0.0025),
    new T.Vector2(0.0048, 0.0025),
  ]
  const sleeve = new T.LatheGeometry(profile, 32)
  // LatheGeometry gives every segment equal texture space. Reserve the
  // middle three quarters for the long slats and the ends for the lips.
  const sleeveUV = sleeve.attributes.uv
  for (let i = 0; i < sleeveUV.count; i++) {
    const point = i % profile.length
    const lip = Math.min(point, profile.length - 1 - point) / 32
    sleeveUV.setY(i, profile[point].y < 0 ? lip : 1 - lip)
  }
  const stations = new T.InstancedMesh(sleeve, collar, 144)
  const beacon = new T.InstancedBufferAttribute(new Float32Array(stations.count), 1)
  sleeve.setAttribute('beacon', beacon)
  stations.receiveShadow = true
  for (let i = 0; i < stations.count; i++) {
    unit.rotation.z = (i * 2 * Math.PI) / stations.count
    unit.position.set(radius, 0, 0).applyQuaternion(unit.quaternion)
    unit.scale.setScalar(i % 12 === 0 ? 1.14 : 1)
    unit.updateMatrix()
    stations.setMatrixAt(i, unit.matrix)
  }
  track.add(stations)
  const shell = new T.MeshStandardMaterial({
    map: steelMap,
    color: 0x40516b,
    metalness: 0.49,
    roughness: 0.42,
  })
  const truss = new T.MeshStandardMaterial({
    ...surface('MetalPlates015B_1K-JPG', '.jpg', 8),
    color: 0x536984,
    roughness: 0.74,
    metalness: 0.46,
  })
  const cells = new T.MeshStandardMaterial({
    ...solar,
    color: 0x384d80,
    metalness: 0.42,
    roughness: 0.4,
  })

  // Keep the planet opaque so it still hides the far rail in the schematic.
  const schematic = rim.uniforms.schematic
  const grid = new T.LineSegments(
    new T.EdgesGeometry(new T.SphereGeometry(1.003, 72, 36), 0.5),
    new T.LineBasicMaterial({ ...glow, color: 0xff5427 }),
  )
  ground.add(grid)
  const outline = new T.MeshBasicMaterial({
    ...glow, color: 0xff8b39, wireframe: true, side: T.FrontSide,
  })
  const wires = new T.Group()
  for (const part of track.children) {
    if (!(part instanceof T.Mesh)) continue
    const wire = part.clone(false)
    wire.material = outline
    wire.receiveShadow = false
    wires.add(wire)
  }
  track.add(wires)

  // The studio reflection and panel glow would otherwise fill the eclipse.
  // Use the same shadow map as the direct light, leaving the beacons independent.
  const shadeHull: T.Material['onBeforeCompile'] = (shader) => {
    shader.uniforms.schematic = schematic
    shader.fragmentShader = 'uniform float schematic;\n' + shader.fragmentShader
      .replace('#include <shadowmap_pars_fragment>', '$&\n#include <shadowmask_pars_fragment>')
      .replace('#include <opaque_fragment>', `
        outgoingLight *= mix(0.06, 1.0, getShadowMask());
        outgoingLight = mix(outgoingLight, vec3(0.008, 0.002, 0.002), schematic);
        $&
      `)
  }
  for (const material of [ground.material, shell, truss]) material.onBeforeCompile = shadeHull

  // The three pipes share one front, peak and trailing edge in station coordinates.
  const beamSweep = new T.Vector3(0, 1, 2)
  const signalRed = new T.Color(0xff4123) // Gammatomics insignia on the title screen.
  const beamColor = new T.Color(0)
  const counterBeam = new T.Vector2()
  const beamLight = `
    uniform vec3 beamSweep;
    uniform vec3 beamColor;
    uniform vec2 counterBeam;
    vec3 beamAt(float station) {
      float rise = smoothstep(beamSweep.x, beamSweep.y, station);
      float fade = smoothstep(beamSweep.y, beamSweep.z, station);
      return beamColor * rise * (1.0 - fade);
    }
  `

  // Keep the texture's local variation above a satin roughness floor. Feed
  // Kepler's cool bounce into the standard material's indirect lighting.
  const shadeMetal: T.Material['onBeforeCompile'] = (shader, renderer) => {
    shadeHull(shader, renderer)
    shader.uniforms.arrayNormal = { value: panelUp }
    shader.uniforms.beamSweep = { value: beamSweep }
    shader.uniforms.beamColor = { value: beamColor }
    shader.uniforms.counterBeam = { value: counterBeam }
    shader.fragmentShader = beamLight + 'uniform vec3 arrayNormal;\n' + shader.fragmentShader
      .replace('#include <roughnessmap_fragment>', `
        $&
        roughnessFactor = clamp(roughnessFactor + 0.25, 0.34, 0.74);
      `)
      .replace('#include <lights_fragment_maps>', `
        $&
        vec3 toKepler = normalize(viewMatrix[3].xyz + vViewPosition);
        vec3 planetLight = vec3(0.07, 0.13, 0.23);
        iblIrradiance += planetLight * saturate(dot(normal, toKepler));
        vec3 reflected = reflect(-geometryViewDir, normal);
        radiance += planetLight * smoothstep(0.55, 1.0, dot(reflected, toKepler));
        // Approximate the bank as a broad light that spreads on rougher plates.
        vec3 up = mat3(viewMatrix) * arrayNormal;
        float bank = pow(saturate(dot(reflected, up)), mix(24.0, 4.0, material.roughness));
        radiance += vec3(3.6, 5.2, 7.4) * bank * pow2(1.0 - material.roughness);
      `)
  }
  // The quarter-turn on the pipe maps puts distance around the ring on -V.
  // Convert each pipe's tile spacing back to the common collar spacing.
  const sideTiles = Math.round(radius / pipeRadius)
  const crownTiles = Math.round((radius + tube) / conduitRadius)
  for (const [material, tiles] of [
    [copper, sideTiles],
    [conduit.material, crownTiles],
  ] as const) {
    material.onBeforeCompile = (shader, renderer) => {
      shadeMetal(shader, renderer)
      shader.uniforms.baysPerTile = { value: stations.count / tiles }
      shader.fragmentShader = 'uniform float baysPerTile;\n' + shader.fragmentShader
        .replace('#include <map_fragment>', `
          $&
          vec3 pipe = sampledDiffuseColor.rgb;
          diffuseColor.rgb = diffuse * mix(vec3(luminance(pipe)), pipe, 0.52);
          // Only the paired orange bands carry the signal. Retain their
          // fractional coverage when the texture recedes into its mipmaps.
          float notch = saturate(1.5 * (pipe.r - pipe.g));
          vec3 signal = beamAt(-vMapUv.y * baysPerTile);
          // Heat the centers to near white only at the crest, leaving a red wake.
          float heat = pow2(pow2(pow2(signal.r)) * notch);
          totalEmissiveRadiance += 2.2 * signal * notch + vec3(1.0, 0.74, 0.62) * heat;
        `)
    }
  }

  // The landing signal runs through the existing illuminated vent slats.
  // One reflection shared by every glass instance.
  // Layer 1 excludes the station so the glass never reflects itself.
  const mirror = new Reflector(undefined, { textureWidth: 1280, textureHeight: 720, multisample: 0 })
  const mirrorTarget = mirror.getRenderTarget()
  mirrorTarget.depthTexture = new T.DepthTexture(mirrorTarget.width, mirrorTarget.height)
  const mirrorInverse = new T.Matrix4()
  mirror.camera.layers.set(1)
  planet.traverse((part) => part.layers.enable(1))
  fill.layers.enable(1)
  sky.layers.enable(1)
  sun.layers.enable(1)
  const mirrorProjection = new T.Matrix4()
  const mirrorGain = { value: 0 }
  const savedClear = new T.Color()

  // Each six-collar bay extends a different number of rows toward Kepler.
  const bayRows = [
    18, 24, 15, 12, 21, 27, 24, 30, 21, 24, 15, 18,
    24, 21, 12, 15, 9, 18, 15, 24, 27, 18, 21, 15,
  ]
  const extraRows = 10
  const pitch = 0.009
  const rowGap = 0.0008
  // Keep the step between rows shallow so the reflected ship stays in frame.
  const panelTilt = T.MathUtils.degToRad(-0.5)
  const slope = Math.sin(panelTilt)
  const panelDepth = 0.00012
  // Leave a wider slot between pairs of rows so the starfield breaks
  // through as the camera skims the glass.
  const bankGap = 0.0024
  const outerRadius = radius - 0.032
  const sector = (2 * Math.PI) / stations.count
  const stride = stations.count / bayRows.length

  // Crossfade between the notch pairs nearest the crest. Anchor the core
  // to the leading strip of paint, since the gap resolves on the close pass.
  const beamBands = anamorphicFlare('beam')
  const notchCenter = 0.52
  function beamFlares(r: number, z: number, tiles: number, width: number) {
    const streaks = [0, 1].map(() => {
      const streak = mist(track, beamBands, 0xffffff, 1, 0)
      streak.material.sizeAttenuation = false
      streak.material.depthTest = false
      streak.frustumCulled = false
      return streak
    })
    return (size: number) => {
      const peak = beamSweep.y * tiles / stations.count - notchCenter
      const first = Math.floor(peak)
      const blend = T.MathUtils.smoothstep(peak - first, 0, 1)
      const span = width * size / ringScale
      for (let i = 0; i < streaks.length; i++) {
        const streak = streaks[i]
        streak.material.opacity = beamColor.r * (i ? blend : 1 - blend)
        streak.visible = streak.material.opacity > 0
        if (!streak.visible) continue
        const angle = (first + i + notchCenter) * (2 * Math.PI / tiles)
        streak.position.set(r * Math.cos(angle), r * Math.sin(angle), z)
        streak.scale.set(span, span * beamBands.image.height / beamBands.image.width, 1)
      }
    }
  }
  // The side pipes are half buried in the hull. Aim at the exposed quadrant.
  const beamRows = [
    beamFlares(radius + tube + conduitRadius, 0, crownTiles, 1),
    beamFlares(radius + pipeRadius * 0.5, tube + pipeRadius * 0.86, sideTiles, 0.6),
    beamFlares(radius + pipeRadius * 0.5, -tube - pipeRadius * 0.86, sideTiles, 0.6),
  ]

  // The lens sees the whole streak whenever it can see the source. Draw
  // it over the atmosphere and leave depth testing to the physical rail.
  const goldBands = anamorphicFlare('counter')
  const goldStreak = mist(track, goldBands, 0xffffff, 0.16, 0)
  goldStreak.scale.y *= goldBands.image.height / goldBands.image.width
  goldStreak.material.depthTest = false
  goldStreak.renderOrder = air.renderOrder + 1
  const goldSight = new T.Line3(camera.position)
  const limbPoint = new T.Vector3()
  const projectedGold = new T.Vector3()

  function sweepBeams(ms: number) {
    // Give red a head start without changing its speed through the flyover.
    const redMs = ms - 1000
    const bend = 22
    const spacing = stations.count / 6
    const travel = (bend + spacing) * redMs / beamMs
    const crest = collarStation + bend - travel + (travel > bend + 8 ? spacing : 0)
    const strength = T.MathUtils.smoothstep(ms, 0, 280)
      * (1 - T.MathUtils.smoothstep(ms, beamMs + 300, beamMs + 1500))
    beamSweep.set(crest - 0.68, crest, crest + 4.8)
    beamColor.copy(signalRed).multiplyScalar(strength)
    const streakSize = T.MathUtils.lerp(0.15, 0.42, T.MathUtils.smoothstep(redMs, 3500, 18000))
      + 0.4 * T.MathUtils.smoothstep(redMs, beamMs - 1600, beamMs)
    for (const row of beamRows) row(streakSize)

    // Time the clockwise pass separately. The gold light emerges from
    // behind Kepler between the lettering sweep and the ship crossing.
    counterBeam.set(88 + 1.7 * ms / 1000, strength)
    goldStreak.visible = strength > 0
    if (!goldStreak.visible) return
    const angle = counterBeam.x * sector
    goldStreak.position.set(outerRadius * Math.cos(angle), outerRadius * Math.sin(angle), 0)
    goldStreak.getWorldPosition(goldSight.end)

    // Fade across the thin air outside Kepler's solid limb. Once the
    // camera-to-tip segment touches the globe the entire flare is gone.
    const distance = goldSight.closestPointToPoint(origin, true, limbPoint).length()
    const transmission = T.MathUtils.smoothstep(distance, globe.parameters.radius, atmosphereRadius)
    const { x, y, z } = projectedGold.copy(goldSight.end).project(camera)
    goldStreak.visible = transmission > 0 && Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) <= 1
    goldStreak.material.opacity = 0.68 * strength * transmission
  }

  // Align the flyover with the deepest array bank.
  const bankAngle = (7 * stride + 2.5) * sector

  function stencilMap(width: number, height: number) {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 16
    map.premultiplyAlpha = true
    return map
  }

  // Premultiplied enamel covers the metal where the stencil survives. Keep the
  // normal map and let a little of the plate's recess shading show through.
  const enamel = `
    float relief = 0.54 + 0.46 * smoothstep(0.025, 0.18, sampledDiffuseColor.g);
    diffuseColor.rgb = diffuseColor.rgb * (1.0 - pigment.a) + pigment.rgb * (0.35 * relief);
    metalnessFactor *= 1.0 - pigment.a;
    roughnessFactor = mix(roughnessFactor, 0.64, pigment.a);
  `
  function coat(material: T.MeshStandardMaterial, map: T.CanvasTexture) {
    material.onBeforeCompile = (shader, renderer) => {
      shadeMetal(shader, renderer)
      shader.uniforms.stencil = { value: map }
      shader.vertexShader = 'attribute vec2 stencilUv; varying vec2 vStencilUv;\n' + shader.vertexShader
        .replace('#include <begin_vertex>', '$&\nvStencilUv = stencilUv;')
      shader.fragmentShader = 'uniform sampler2D stencil; varying vec2 vStencilUv;\n' + shader.fragmentShader
        .replace('#include <metalnessmap_fragment>', `
          $&
          vec4 pigment = texture2D(stencil, vStencilUv);
          ${enamel}
        `)
    }
  }

  // Register each stencil in station coordinates, independent of the metal
  // tiles. Wrap across the UV seam on the outer centerline of the torus.
  function paint(
    hoop: T.Mesh<T.TorusGeometry, T.MeshStandardMaterial>,
    center: number,
    bays: number,
    width: number,
    height = width / 4,
  ) {
    const map = stencilMap(width, height)
    const canvas = map.image
    map.wrapT = T.RepeatWrapping
    const uv = hoop.geometry.attributes.uv.clone()
    const repeats = Math.round(hoop.geometry.parameters.radius / hoop.geometry.parameters.tube)
    for (let i = 0; i < uv.count; i++) {
      const station = uv.getX(i) * stations.count / repeats
      uv.setXY(i, 0.5 + (center - station) / bays, 1.5 - uv.getY(i))
    }
    hoop.geometry.setAttribute('stencilUv', uv)
    coat(hoop.material, map)
    // Compensate for the different scales along the ring and around the tube.
    const { radius, tube } = hoop.geometry.parameters
    const aspect = (canvas.width * tube * stations.count) / (canvas.height * radius * bays)
    const ink = canvas.getContext('2d')!
    function frame(cx: number, cy: number, side: number) {
      ink.save()
      ink.translate(cx, cy)
      ink.scale(aspect, 1)
      ink.strokeStyle = ink.fillStyle
      ink.lineWidth = 3
      ink.strokeRect(-side / 2, -side / 2, side, side)
      ink.restore()
    }
    return { map, ink, frame }
  }

  // Keep the opening centered on the same station as it spans four segments.
  const collarStation = 44
  const repairAngle = (collarStation + 0.29) * sector
  const feed = rail(outerRadius, 0.0015, housing.clone(), stations.count * 5)
  const { tube: skin, tubularSegments } = feed.geometry.parameters
  const sections = 4
  const halfStep = Math.PI / tubularSegments
  const halfGap = sections * halfStep
  feed.geometry.rotateZ(repairAngle + halfGap)
  // TorusGeometry indexes one strip per side, ending each at the seam.
  const stripSize = tubularSegments * 6
  const indices = feed.geometry.getIndex()!
  feed.geometry.setIndex(Array.from(indices.array).filter((_, i) =>
    i % stripSize < stripSize - sections * 6))
  feed.receiveShadow = true
  // Leave room to the left for the insignia and the start of the wordmark.
  const stencilBays = 3.75
  const { map: stencil, ink, frame } = paint(hull, collarStation + 0.875, stencilBays, 6144, 1024)
  const letterU = 0.5 + 0.875 / stencilBays
  const letterCenter = stencil.image.width * letterU
  const { map: markings, ink: power, frame: powerFrame } = paint(feed, 0.14, 0.75, 2048)

  // Run the white core and cooling filament along the thin feed itself.
  // Its UV seam moved with the opening in the service cage.
  const paintedFeed = feed.material.onBeforeCompile
  feed.material.onBeforeCompile = (shader, renderer) => {
    paintedFeed(shader, renderer)
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `
      $&
      float bay = vMapUv.x * ${stations.count / Math.round(outerRadius / skin)} + ${(repairAngle + halfGap) / sector};
      float behind = counterBeam.x - bay;
      float core = exp2(-pow2(behind / max(0.065, 1.5 * fwidth(bay))));
      float tail = smoothstep(-0.14, 0.0, behind) * exp2(-2.7 * max(behind, 0.0));
      totalEmissiveRadiance += counterBeam.y * (vec3(2.2, 1.8, 1.2) * core + vec3(1.4, 0.72, 0.05) * tail);
    `)
  }

  // Both surfaces follow the same pipes. Measure their clearance in pipe
  // radii, fading out below pixel size. Keep the direct contact shadow
  // tighter than the occlusion of reflected light and leave the lamps alone.
  const fittingAO = `
    float crown = turn * ${2 * Math.PI * tube / conduitRadius};
    float side = abs(turn - 0.25) * ${2 * Math.PI * tube / pipeRadius};
    float pipes = (1.0 - smoothstep(1.0, 2.4, min(crown, side)))
      * (1.0 - smoothstep(0.02, 0.08, fwidth(turn)));
    float contact = max(pipes, joint);
    float visibility = 1.0 - 0.88 * contact;
    reflectedLight.indirectDiffuse *= visibility;
    reflectedLight.indirectSpecular *= computeSpecularOcclusion(
      saturate(dot(geometryNormal, geometryViewDir)), visibility, material.roughness);
    float shadow = 1.0 - 0.78 * contact * contact;
    reflectedLight.directDiffuse *= shadow;
    reflectedLight.directSpecular *= shadow;
    reflectedLight.indirectDiffuse += beamAt(bay) * 0.13 * exp2(-0.62 * min(crown, side));
    // The feed briefly lights the inward-facing plates and collar ridges.
    float behind = counterBeam.x - bay;
    float spill = smoothstep(-0.42, 0.0, behind) * (1.0 - smoothstep(0.0, 1.25, behind));
    spill *= smoothstep(0.28, 0.48, turn) * visibility * (0.5 + sampledDiffuseColor.g);
    reflectedLight.indirectDiffuse += vec3(0.62, 0.28, 0.02) * counterBeam.y * spill;
  `

  const paintedHull = housing.onBeforeCompile
  housing.onBeforeCompile = (shader, renderer) => {
    paintedHull(shader, renderer)
    shader.uniforms.patina = { value: patina }
    shader.fragmentShader = 'uniform sampler2D patina;\n' + shader.fragmentShader
      .replace('#include <roughnessmap_fragment>', `
        $&
        float wear = clamp(texture2D(patina, vMapUv * vec2(0.2, 1.0)).r - 0.54, -0.18, 0.18);
        roughnessFactor -= wear;
        diffuseColor.rgb *= 1.0 + wear * vec3(2.1, 1.7, 1.3);
      `)
      .replace('#include <aomap_fragment>', `
        float turn = min(vMapUv.y, 1.0 - vMapUv.y);
        float bay = vMapUv.x * ${stations.count / Math.round(radius / tube)};
        float seam = abs(fract(bay + 0.5) - 0.5);
        float joint = 0.9 * (1.0 - smoothstep(0.055, 0.112, seam))
          * (1.0 - smoothstep(0.03, 0.12, fwidth(bay)));
        ${fittingAO}
      `)
  }

  // The fittings are modeled in thousandths of a ring unit.
  const repair = serviceCage(1000 * skin, 1000 * outerRadius, halfStep, sections, housing)
  const safety = stencilMap(1024, 256)
  coat(repair.material, safety)
  repair.rotateZ(repairAngle)
  repair.translateX(outerRadius)
  repair.scale.setScalar(0.001)
  repair.receiveShadow = true
  feed.add(repair)
  const workOnCage = repairSwarm(repair, 1000 * outerRadius * Math.sin(halfStep), fx)

  // Bracket the full opening with work lights on the solid pipe.
  const floodFace = new T.MeshBasicMaterial({ color: 0xe4faff, toneMapped: false })
  const casing = new T.BoxGeometry(0.00054, 0.00145, 0.00042)
  const lens = new T.BoxGeometry(0.00034, 0.00032, 0.00004)
  for (const side of [-1, 1]) {
    const lamp = new T.Group()
    lamp.rotation.z = repairAngle + side * (halfGap + sector * 0.06)
    lamp.translateX(outerRadius)
    lamp.translateZ(-feed.geometry.parameters.tube)
    feed.add(lamp)
    lamp.add(new T.Mesh(casing, shell))
    for (let i = -1; i <= 1; i++) {
      const pane = new T.Mesh(lens, floodFace)
      pane.position.set(0, i * 0.00041, -0.00022)
      lamp.add(pane)
    }
    const wash = new T.SpotLight(0xb4deff, 0.075, 0.21, 0.58, 0.8)
    wash.position.set(0.00036, -side * 0.00074, -0.00051)
    wash.target.position.set(0, -side * 0.006, 0.0015)
    lamp.add(wash, wash.target)
    mist(lamp, fx.aura, 0x98cdff, 0.0026, 0.5).position.z = -0.00029
    mist(lamp, bands, 0xffffff, 0.014, 0.85).position.z = -0.00029
  }

  // Carry the hull lettering across the raised collars in station coordinates.
  collar.onBeforeCompile = (shader, renderer) => {
    shadeMetal(shader, renderer)
    shader.uniforms.stencil = { value: stencil }
    shader.vertexShader = 'attribute float beacon; varying float boost; varying vec3 platePosition;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', `
        $&
        boost = beacon;
        // Match paint's center - station direction. Each instance spans one collar.
        float station = float(gl_InstanceID) + atan(position.y, ${radius} + position.x) / ${sector};
        platePosition = vec3((${collarStation}.0 - station) / ${stencilBays}, position.xz);
      `)
    shader.fragmentShader = 'uniform sampler2D stencil; varying float boost; varying vec3 platePosition;\n' + shader.fragmentShader
      .replace('#include <emissivemap_fragment>', `
        $&
        totalEmissiveRadiance *= 1.0 + 3.0 * boost;
        float turnAngle = atan(platePosition.z, platePosition.y) / ${2 * Math.PI};
        if (abs(platePosition.x) < 0.5) {
          vec4 pigment = texture2D(stencil, vec2(${letterU} + platePosition.x, 0.5 - turnAngle));
          ${enamel}
        }
      `)
      .replace('#include <aomap_fragment>', `
        float turn = abs(turnAngle);
        float bay = ${collarStation}.0 - platePosition.x * ${stencilBays};
        // The recessed vent occupies the middle three quarters of the sleeve UVs.
        float lip = abs(vMapUv.y - 0.5);
        float joint = 0.72 * smoothstep(0.27, 0.375, lip) * (1.0 - smoothstep(0.375, 0.42, lip));
        ${fittingAO}
      `)
  }

  function weatherStencil(map: T.CanvasTexture, wear: HTMLImageElement) {
    const ink = map.image.getContext('2d')!
    ink.save()
    ink.resetTransform()
    ink.globalCompositeOperation = 'destination-out'
    const pattern = ink.createPattern(wear, 'repeat')!
    for (const [size, opacity] of [[160, 0.52], [64, 0.28]]) {
      ink.globalAlpha = opacity
      pattern.setTransform(new DOMMatrix().scale(size / wear.width, size / wear.height))
      ink.fillStyle = pattern
      ink.fillRect(0, 0, map.image.width, map.image.height)
    }
    ink.restore()
    map.needsUpdate = true
  }

  const insignia = new Path2D(document.querySelector('#insignia path')!.getAttribute('d')!)
  const white = '#ffffff'
  const amber = '#ec9b41'
  function stripes(ink: CanvasRenderingContext2D, x: number, y: number, count: number, color = amber) {
    ink.save()
    ink.translate(x, y)
    ink.transform(1, 0, -0.42, 1, 0, 0)
    ink.fillStyle = color
    for (let i = 0; i < count; i++) ink.fillRect(i * 44, 0, 23, 72)
    ink.restore()
  }

  // Compress the heavy Mincho type to fit the fixed-width equipment plates.
  function japanese(
    ink: CanvasRenderingContext2D,
    label: string,
    x: number,
    y: number,
    width: number,
    size: number,
  ) {
    ink.save()
    ink.font = `800 ${size}px Shippori`
    ink.letterSpacing = '0px'
    ink.lineWidth = size * 0.035
    ink.strokeStyle = ink.fillStyle
    ink.strokeText(label, x, y, width)
    ink.fillText(label, x, y, width)
    ink.restore()
  }

  const wear = new T.ImageLoader(manager).setPath('/assets/kepler/').loadAsync('stencil-wear.png')
  Promise.all([
    wear,
    document.fonts.load('700 270px Barlow'),
    document.fonts.load('800 88px Shippori', '主加速器排気口高電圧危険'),
  ]).then(([scratches]) => {
    if (disposed) return
    const caution = safety.image.getContext('2d')!
    const yellow = '#ffcf16'
    caution.save()
    caution.scale(2.7, 1.5)
    stripes(caution, 105, 17, 5, yellow)
    caution.restore()
    caution.fillStyle = yellow
    for (const start of [80, 696]) {
      for (let i = 0; i < 4; i++) caution.fillRect(start + i * 66, 208, 50, 20)
    }
    weatherStencil(safety, scratches)

    ink.fillStyle = '#fa672c'
    ink.save()
    ink.translate(620, 378)
    ink.scale(11, 7)
    ink.fill(insignia)
    ink.restore()
    ink.fillStyle = white
    ink.save()
    ink.font = '700 270px Barlow'
    ink.letterSpacing = '42px'
    const name = 'GAMMATOMICS'
    // Center the second and third Ms on collars 45 and 44.
    const middleM = name.indexOf('MM') + 1
    const lastM = name.lastIndexOf('M')
    const m = ink.measureText('M')
    const anchor = ink.measureText(name.slice(0, lastM)).width + (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2
    const span = ink.measureText(name.slice(middleM, lastM)).width
    const collarSpacing = stencil.image.width / stencilBays
    ink.translate(letterCenter, 607)
    ink.scale(collarSpacing / span, 1)
    ink.fillText(name, -anchor, 0)
    ink.restore()

    ink.translate(letterCenter - 2048, 0)
    // The two circulating beams travel in opposite directions.
    ink.font = '700 24px Barlow'
    ink.letterSpacing = '2px'
    ink.fillText('BEAM', 532, 336)
    ink.fillText('A', 606, 336)
    frame(613, 328, 32)
    ink.fillRect(636, 325, 342, 5)
    ink.fill(new Path2D('M972 315l34 13-34 13z'))
    ink.fillStyle = '#99d2df'
    ink.fillText('BEAM', 1012, 376)
    ink.fillText('B', 1086, 376)
    frame(1093, 368, 32)
    ink.fillRect(666, 365, 338, 5)
    ink.fill(new Path2D('M672 355l-34 13 34 13z'))

    ink.fillStyle = white
    ink.font = '700 31px Barlow'
    ink.letterSpacing = '3px'
    ink.fillText('SEC', 2318, 354)
    ink.fillText('044', 2384, 354)
    frame(2409, 343, 56)
    japanese(ink, '主加速器', 2470, 356, 138, 38)

    // Flank the exhaust grille on collar 44 with a keep-clear boundary.
    ink.save()
    ink.scale(0.6, 0.5)
    stripes(ink, 2960, 648, 5)
    stripes(ink, 3680, 648, 2)
    ink.restore()
    ink.fillStyle = amber
    japanese(ink, '排気口', 1616, 346, 112, 38)
    ink.font = '700 20px Barlow'
    ink.letterSpacing = '1.5px'
    ink.fillText('KEEP CLEAR', 1616, 373)
    ink.fillStyle = white
    ink.fillText('He-3 RETURN', 3070, 369)
    ink.fillRect(3200, 360, 56, 3)
    ink.fill(new Path2D('M3254 353l20 9-20 9z'))
    weatherStencil(stencil, scratches)

    power.fillStyle = white
    power.font = '700 24px Barlow'
    power.letterSpacing = '2px'
    power.fillText('PV', 244, 242)
    power.fillText('07', 282, 242)
    powerFrame(295, 234, 34)
    power.fillText('BUS', 1100, 242)
    power.fillText('02', 1153, 242)
    powerFrame(1167, 234, 34)
    // The array feeds the isolation switch at the striped break in the bus.
    power.fillStyle = amber
    power.fill(new Path2D('M518 211h17l-13 18h13l-29 27 8-21h-11z'))
    japanese(power, '高電圧危険', 548, 244, 106, 31)
    power.fillStyle = white
    power.font = '700 16px Barlow'
    power.fillText('ISOLATE', 1212, 242)
    power.fillRect(984, 231, 96, 3)
    power.fill(new Path2D('M1077 225l13 8-13 8z'))
    power.save()
    power.scale(0.25, 0.25)
    stripes(power, 3780, 896, 3)
    stripes(power, 5260, 896, 3)
    power.restore()
    weatherStencil(markings, scratches)
  })

  // A virtual blue horizon in the cover glass. Reflect the eye ray using
  // the cell normal map, so the sheen travels with the camera and breaks
  // along the cell edges without a second render of the station.
  cells.onBeforeCompile = (shader, renderer) => {
    shadeHull(shader, renderer)
    shader.uniforms.dustMap = { value: dust.texture }
    shader.uniforms.dustProjection = { value: dustProjection }
    shader.uniforms.mirrorImage = { value: mirrorTarget.texture }
    shader.uniforms.mirrorDepth = { value: mirrorTarget.depthTexture }
    shader.uniforms.mirrorInverse = { value: mirrorInverse }
    shader.uniforms.mirrorProjection = { value: mirrorProjection }
    shader.uniforms.mirrorGain = mirrorGain
    shader.vertexShader = `
      uniform mat4 mirrorProjection;
      varying vec3 glassClip;
      varying vec2 panelUv;
    ` + shader.vertexShader
      // Narrower banks toward the planet take fewer cells. Snap to complete
      // cells on the 8 × 8 sheet so the frame never slices through a cell.
      .replace('#include <uv_vertex>', `
        $&
        vec2 span = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz));
        vec2 cellCount = floor(span * 1000.0 + 0.5);
        vMapUv = vNormalMapUv = vRoughnessMapUv = uv * cellCount / 8.0;
        panelUv = uv;
      `)
      .replace('#include <project_vertex>', `$&
        glassClip = (mirrorProjection * modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyw;
      `)
    shader.fragmentShader = `
      uniform sampler2D dustMap;
      uniform mat3 dustProjection;
      uniform sampler2D mirrorImage;
      uniform sampler2D mirrorDepth;
      uniform mat4 mirrorInverse;
      uniform float mirrorGain;
      varying vec3 glassClip;
      varying vec2 panelUv;
    ` + shader.fragmentShader.replace('#include <lights_fragment_end>', `
      $&
      // Paired collector strips on the cell glass. Fade them before they
      // become subpixel lines at the far side of the bank.
      vec2 cell = vMapUv * 8.0;
      float width = max(fwidth(cell.y), 0.0001);
      float strip = abs(abs(fract(cell.y) - 0.5) - 0.25);
      float conductor = 1.0 - smoothstep(0.0, width + 0.002, strip);
      conductor *= 1.0 - smoothstep(0.012, 0.045, width);
      reflectedLight.indirectSpecular += vec3(0.009, 0.016, 0.026) * conductor * diffuseColor.b;
      vec3 eye = normalize(vViewPosition);
      vec3 reflected = inverseTransformDirection(reflect(-eye, normal), viewMatrix);
      float facing = clamp(dot(normal, eye), 0.0, 1.0);
      float grazing = pow(1.0 - facing, 3.0);
      float horizon = 1.0 - smoothstep(0.0, 0.105, abs(reflected.y + 0.17));
      float limb = 1.0 - smoothstep(0.012, 0.045, abs(reflected.y + 0.17));
      float glass = (0.08 + 0.92 * grazing) * (1.0 - roughnessFactor);
      vec3 sheen = vec3(0.008, 0.021, 0.058) * horizon + vec3(0.011, 0.026, 0.042) * limb;
      reflectedLight.indirectSpecular += sheen * glass * (0.4 + 8.0 * diffuseColor.b);
      if (mirrorGain > 0.0 && glassClip.z > 0.0) {
        vec2 uv = 0.5 + 0.5 * glassClip.xy / glassClip.z;
        uv += (normal.xy - nonPerturbedNormal.xy) * 0.002;
        float bounds = min(min(uv.x, uv.y), min(1.0 - uv.x, 1.0 - uv.y));
        float coverage = mirrorGain * smoothstep(0.0, 0.025, bounds);
        // The hull writes depth. Additive exhaust over empty space leaves the clear depth.
        float depth = texture2D(mirrorDepth, uv).r;
        vec4 hit = mirrorInverse * vec4(vec3(uv, depth) * 2.0 - 1.0, 1.0);
        float nearField = depth == 1.0 ? 1.0 : 1.0 - smoothstep(0.5, 2.0, -hit.z / hit.w);
        vec4 reflection = texture2D(mirrorImage, uv);
        if (depth == 1.0 && bounds > 0.0) {
          // Soften the distant sky with the dust mipmaps, separate from the bright drive.
          vec2 dustUv = (dustProjection * vec3(reflected.xy / max(-reflected.z, 0.001), 1.0)).xy;
          vec2 edge = abs(dustUv - 0.5);
          float fade = 1.0 - smoothstep(0.46, 0.5, max(edge.x, edge.y));
          vec3 wisps = textureLod(dustMap, dustUv, 4.0 + 2.0 * roughnessFactor).rgb;
          reflectedLight.indirectSpecular += wisps * (0.36 * glass * coverage * fade);
          // Filter the thin streaks, but keep empty sky texels dark so the
          // planet's limb can't bleed into the brighter exhaust pass.
          ivec2 texel = ivec2(uv * vec2(textureSize(mirrorImage, 0)));
          if (texelFetch(mirrorImage, texel, 0).a == 0.0) reflection = vec4(0.0);
          vec2 margin = min(panelUv, 1.0 - panelUv);
          reflection *= smoothstep(0.0, 0.055, margin.x) * smoothstep(0.0, 0.055, margin.y);
        }
        // Schlick Fresnel for cover glass, muted to keep the dark cells legible.
        float incidence = clamp(dot(nonPerturbedNormal, eye), 0.0, 1.0);
        float fresnel = 0.04 + 0.96 * pow(1.0 - incidence, 5.0);
        // The planet-facing edge is the top of each cell on the array's upper face.
        float row = cell.x;
        float falloff = 0.08 + 0.92 * smoothstep(0.0, 1.0, fract(row));
        // Blend to the average once several cells share a pixel.
        falloff = mix(falloff, 0.54, smoothstep(0.2, 1.0, fwidth(row)));
        float glassStrength = 0.26 * falloff * fresnel * (1.0 - roughnessFactor);
        float strength = coverage * mix(glassStrength, 0.58 + 0.32 * fresnel, nearField);
        reflectedLight.indirectDiffuse *= 1.0 - reflection.a * strength;
        reflectedLight.indirectSpecular *= 1.0 - reflection.a * strength;
        // Preserve the blue drive's highlights through the fast foreground blur.
        vec3 tint = mix(vec3(0.7, 0.81, 0.96), vec3(1.25, 1.55, 2.0), nearField);
        reflectedLight.indirectSpecular += reflection.rgb * tint * strength;
      }
    `)
  }

  // Leave open space between the collider and the array belt.
  // The truss map spans eight square tiles along the beam. Its end caps
  // only need one. Cut thin strips from the same sheet for the glass edges.
  const beamBox = new T.BoxGeometry(radius - outerRadius, 0.004, 0.004)
  const endUV = beamBox.attributes.uv
  for (let i = 0; i < endUV.count; i++) {
    if (beamBox.attributes.normal.getX(i)) endUV.setX(i, endUV.getX(i) / 8)
  }
  const supports = new T.InstancedMesh(beamBox, truss, bayRows.length)
  const panelBox = new T.BoxGeometry()
  const edgeUV = panelBox.attributes.uv
  for (let i = 0; i < edgeUV.count; i++) {
    const normal = panelBox.attributes.normal
    if (normal.getX(i)) edgeUV.setXY(i, edgeUV.getX(i) / 64, edgeUV.getY(i) * 4)
    if (normal.getY(i)) edgeUV.setXY(i, edgeUV.getX(i) / 8, edgeUV.getY(i) / 8)
  }
  panelBox.clearGroups()
  panelBox.addGroup(0, 24, 0)
  panelBox.addGroup(24, 12, 1)
  // Three.js culls a whole instance batch at once. Pair adjacent bays so
  // the close pass can skip the banks behind and to either side of the lens.
  const banks = []
  for (let i = 0; i < bayRows.length; i += 2) {
    const count = (bayRows[i] + bayRows[i + 1] + 2 * extraRows) * stride
    const panels = new T.InstancedMesh(panelBox, [truss, cells], count)
    const braces = new T.InstancedMesh(supports.geometry, shell, 3 * count)
    panels.count = braces.count = 0
    panels.receiveShadow = braces.receiveShadow = true
    banks.push({ panels, braces })
    track.add(panels, braces)
  }
  track.add(supports)
  supports.receiveShadow = true
  unit.scale.setScalar(1)
  for (let i = 0; i < supports.count; i++) {
    unit.rotation.z = i * stride * sector
    unit.position.set((radius + outerRadius) / 2, 0, 0).applyQuaternion(unit.quaternion)
    unit.updateMatrix()
    supports.setMatrixAt(i, unit.matrix)
  }
  // Tie the banks into the support structure. Vary the bolt positions
  // within each slot, but keep them fixed as the ring rotates.
  const random = T.MathUtils.seededRandom
  random(125)
  function brace(
    braces: T.InstancedMesh, angle: number, r: number, offset: number,
    radial: number, tangent: number, rise = 0, height = 0,
  ) {
    unit.rotation.set(0, 0, angle)
    unit.position.set(r, offset, height).applyQuaternion(unit.quaternion)
    unit.rotateZ(Math.atan2(tangent, radial))
    unit.rotateY(Math.atan2(rise, Math.hypot(radial, tangent)))
    unit.scale.set(Math.hypot(radial, tangent, rise) / (radius - outerRadius), 0.06, 0.025)
    unit.updateMatrix()
    braces.setMatrixAt(braces.count++, unit.matrix)
  }

  const glass = new T.Color()
  const guideCount = bayRows.reduce((sum, rows) => sum + Math.ceil((rows + extraRows) / 4), 0) * stride * 2
  const guides = new T.InstancedMesh(
    new T.SphereGeometry(0.000074, 10, 6),
    new T.MeshBasicMaterial({ toneMapped: false }),
    guideCount,
  )
  track.add(guides)
  const guideColor = new T.Color()
  const guideMatrix = new T.Matrix4()
  const corner = new T.Vector3()
  const inset = 0.0001
  const guideRows: number[] = []
  for (let i = 0; i < stations.count; i++) {
    const { panels, braces } = banks[Math.floor(i / (2 * stride))]
    const rows = bayRows[Math.floor(i / stride)] + extraRows
    const angle = (i + 0.5) * sector
    const adjacent = bayRows[Math.floor(((i + 1) % stations.count) / stride)] + extraRows
    for (let row = 0; row < rows; row++) {
      const gap = row % 2 === 0 ? rowGap : bankGap
      const r = outerRadius - (row + 0.5) * pitch + (gap - rowGap) / 2
      const width = (r - pitch / 2) * sector - 0.008
      unit.rotation.set(0, 0, angle)
      unit.position.set(r, 0, 0).applyQuaternion(unit.quaternion)
      unit.rotateY(panelTilt)
      unit.scale.set(pitch - gap, width, panelDepth)
      unit.updateMatrix()
      if (row % 4 === 0) {
        for (const side of [-1, 1]) {
          corner.set(unit.scale.x / 2 - inset, side * (width / 2 - inset), -panelDepth / 2 - 0.00024)
            .applyQuaternion(unit.quaternion).add(unit.position)
          guides.setMatrixAt(guideRows.length, guideMatrix.makeTranslation(corner))
          guideRows.push(row / 4)
        }
      }
      // Slightly different reflection from each bank of photovoltaic glass.
      glass.setScalar(0.78 + 0.22 * Math.cos(i * 2.4 + row * 1.7))
      panels.setColorAt(panels.count, glass)
      panels.setMatrixAt(panels.count++, unit.matrix)
      // Span the slots radially, then stitch adjacent banks together only
      // where both have glass. Reuse the existing metal support mesh.
      if (row + 1 < rows && (gap === bankGap || random() < 0.4)) {
        // Embed each end in the glass frame, accounting for unequal row lengths.
        const nextGap = row % 2 === 0 ? bankGap : rowGap
        const span = pitch - (gap + nextGap) / 2 - 0.0004
        const run = pitch + (gap - nextGap) / 2 - span * Math.cos(panelTilt)
        const height = (nextGap - gap) * slope / 4
        const seam = r - pitch / 2
        const tilt = (random() - 0.5) * 2 * gap
        brace(braces, angle, seam, -width * (0.12 + 0.26 * random()), run, tilt, span * slope, height)
        brace(braces, angle, seam, width * (0.12 + 0.26 * random()), run, -tilt, span * slope, height)
      }
      if (row < adjacent && random() < 0.55) {
        const radial = (random() - 0.5) * 0.004
        brace(braces, (i + 1) * sector, r, 0, radial, 0.0086, radial * Math.tan(panelTilt))
      }
    }
  }

  const spacing = Math.PI / 6
  const shuttle = new T.Group()
  let pointDishes: ((target: T.Vector3, dt: number) => void) | undefined
  const localShip = new T.Vector3()
  new GLTFLoader(manager).load('/assets/kepler/orbital-kit.glb', ({ scene: kit }) => {
    if (disposed) return release(kit)
    const modules = ['node', 'tanks', 'truss', 'cupola']
    const fittings = ['camera', 'cargo', 'reel']
    const mounts = new Map<string, T.Matrix4[]>()
    // The kit's mounting faces sit at Y=0. Align each one to the outside
    // of the tube or to the top of a support running out to the cells.
    function fit(name: string, angle: number, r: number, height: number, size: number) {
      unit.rotation.set(0, 0, angle)
      unit.position.set(r, 0, height).applyQuaternion(unit.quaternion)
      // The kit's +Z axis follows the rail. Sink each base into its collar.
      unit.rotateX(Math.sign(height) * Math.PI / 2)
      unit.scale.setScalar(size)
      unit.updateMatrix()
      const places = mounts.get(name) ?? []
      places.push(unit.matrix.clone())
      mounts.set(name, places)
    }

    // Outfit the collars as service bays instead of attaching free-standing
    // equipment to the smooth spans. Reserve tall antennas for the crossbars.
    random(314)
    const pick = (parts: string[]) => parts[Math.floor(random() * parts.length)]
    for (let i = 0; i < stations.count; i++) {
      const angle = i * sector
      const bay = i % stride === 0
      if (bay) {
        fit(modules[(i / stride) % modules.length], angle, radius, -tube * 0.45, 0.0021)
        const antenna = random() < 0.5 ? 'dish' : 'aerial'
        fit(antenna, angle, radius - 0.022, -0.0016, 0.0015)
        fit(pick(fittings), angle, outerRadius, -0.0011, 0.00125)
      } else if (random() < 0.4) {
        fit(pick(modules), angle, radius, (i % 2 ? 1 : -1) * tube * 0.51, 0.00145)
      }
      fit(pick(fittings), angle, radius + tube * 0.53, tube * 0.67, 0.00145)
    }
    kit.traverse((part) => {
      if (!(part instanceof T.Mesh)) return
      const material = part.material
      material.color.set(0x3f5068)
      material.envMap = studio
      material.envMapIntensity = 0.035
      material.onBeforeCompile = shadeHull
      if (part.name === 'drone') {
        // The other orbital fittings share the kit material.
        part.material = material.clone()
        part.material.onBeforeCompile = shadeHull
        part.material.color.set(0x1b2431)
        part.scale.multiplyScalar(0.005)
        part.position.multiplyScalar(0.005)
        for (const { craft } of shuttles) {
          const tug = part.clone()
          tug.castShadow = true
          craft.add(tug)
        }
        return
      }
      const places = mounts.get(part.name)
      if (!places) return
      const copies = new T.InstancedMesh(part.geometry, material, places.length)
      part.updateMatrix()
      places.forEach((base, i) => copies.setMatrixAt(i, unit.matrix.multiplyMatrices(base, part.matrix)))
      if (part.name === 'dish') {
        // Tilt each feed in its mount's local frame, keeping the foot fixed.
        const angles = new Float32Array(places.length)
        const bearing = new T.Vector3()
        const tilt = new T.Matrix4()
        const inverse = places.map((base) => base.clone().invert())
        pointDishes = (target, dt) => {
          places.forEach((base, i) => {
            bearing.copy(target).applyMatrix4(inverse[i])
            const pitch = T.MathUtils.clamp(Math.atan2(bearing.z, Math.abs(bearing.y)), -0.52, 0.52)
            angles[i] = T.MathUtils.damp(angles[i], pitch, 1.65, dt)
            tilt.makeRotationX(angles[i])
            unit.matrix.multiplyMatrices(base, tilt).multiply(part.matrix)
            copies.setMatrixAt(i, unit.matrix)
          })
          copies.instanceMatrix.needsUpdate = true
        }
      }
      copies.receiveShadow = true
      track.add(copies)
    })
  })

  // Unroll the quarter turn between the crown pipe and the service line.
  // Wrap each strike onto the pipe surfaces where the hot contacts sit.
  const quarter = tube * Math.PI / 2
  const randomFloat = T.MathUtils.randFloat
  // Give each nearby bay its own noise field and clock. Reuse the buffers
  // as the camera passes from one station to the next.
  const sparkCore = new T.SphereGeometry(0.000065, 12, 8)
  function bayArc() {
    const geometry = new LightningStrike({
      sourceOffset: new T.Vector3(0.0036, 0, 0),
      destOffset: new T.Vector3(0.017, quarter, 0),
      maxIterations: 6,
      maxSubrayRecursion: 2,
      ramification: 3,
      subrayPeriod: 0.45,
      subrayDutyCycle: 0.75,
      straightness: 0.76,
      roughness: 0.96,
      timeScale: 0.77,
      radius0: 0.000043,
      radius1: 0.000029,
      minRadius: 0.000015,
    })
    const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({
      ...glow, color: 0xff882a, toneMapped: false,
    }))
    mesh.visible = false
    mesh.frustumCulled = false
    track.add(mesh)
    const crown = new T.Mesh(sparkCore, new T.MeshBasicMaterial({ ...glow, toneMapped: false }))
    const service = new T.Mesh(sparkCore, new T.MeshBasicMaterial({ ...glow, toneMapped: false }))
    mesh.add(crown, service)
    return { mesh, crown, service, start: randomFloat(0, 0.7), duration: 0, echo: 0, lift: 0, energy: 0 }
  }
  const arcs = Array.from({ length: 9 }, bayArc)
  // Land on the paired orange braces to the right of the flyover collar.
  const crossing = bayArc()
  crossing.mesh.rotation.z = bankAngle - sector / 2
  crossing.mesh.geometry.rayParameters.sourceOffset.x = -0.00054
  crossing.mesh.geometry.rayParameters.destOffset.x = -0.00297
  const spill = new T.PointLight(0xff5b0a, 0, 0.23)
  track.add(spill)
  const heat = new T.Color(0xff882a).multiply(new T.Color().setRGB(2, 1.35, 1))
  function discharge(time: number, nearest: number, range: number) {
    spill.intensity = 0
    const gain = (1 - schematic.value) * (1 - T.MathUtils.smoothstep(range, 1.4, 4.5))
    const reach = Math.floor(arcs.length / 2)
    for (let step = -reach; step <= reach; step++) {
      const index = nearest + step
      const arc = arcs[T.MathUtils.euclideanModulo(index, arcs.length)]
      const { mesh } = arc
      mesh.visible = false
      if (gain <= 0 || time < arc.start) continue
      const strike = mesh.geometry
      const { sourceOffset, destOffset } = strike.rayParameters
      if (arc.duration === 0) {
        arc.start = time
        arc.duration = randomFloat(0.09, 0.32)
        arc.echo = Math.random() < 0.25 ? randomFloat(0.04, 0.14) : 0
        arc.lift = randomFloat(0.0006, 0.0024)
        arc.energy = randomFloat(0.55, 1.25)
        const direction = Math.random() < 0.5 ? -1 : 1
        sourceOffset.x = direction * randomFloat(0.0035, 0.018)
        destOffset.x = direction * randomFloat(0.0035, 0.018)
        mesh.rotation.z = index * sector
      }
      const age = time - arc.start
      if (age >= arc.duration + arc.echo) {
        arc.duration = 0
        arc.start = time + randomFloat(0.07, 0.96)
        continue
      }
      const phase = age / arc.duration
      let flash = T.MathUtils.smoothstep(phase, 0, 0.08) * (1 - T.MathUtils.smoothstep(phase, 0.4, 1))
      if (age >= arc.duration) {
        const peak = arc.duration + arc.echo * 0.6
        flash = 0.65 * (1 - T.MathUtils.smoothstep(Math.abs(age - peak), 0, arc.echo * 0.4))
      }
      const power = gain * arc.energy * flash
      if (!power) continue
      lightArc(arc, time, arc.lift, power, step)
    }
  }
  const arcEnd = new T.Vector3()
  function lightArc({ mesh, crown, service }: typeof crossing, time: number, height: number, power: number, step: number) {
    const strike = mesh.geometry
    const { sourceOffset, destOffset } = strike.rayParameters
    mesh.visible = true
    mesh.material.color.copy(heat).multiplyScalar(power)
    strike.update(time)
    const vertices = strike.attributes.position
    for (let i = 0; i < strike.currentVertex; i++) {
      const u = vertices.getY(i) / quarter
      const angle = u * Math.PI / 2
      const lift = Math.sin(Math.PI * u) * (height + vertices.getZ(i))
      const r = tube + T.MathUtils.lerp(conduitRadius, pipeRadius, u) + Math.max(0, lift)
      vertices.setXYZ(i, radius + r * Math.cos(angle), vertices.getX(i), -r * Math.sin(angle))
    }
    crown.position.set(radius + tube + conduitRadius, sourceOffset.x, 0)
    service.position.set(radius, destOffset.x, -tube - pipeRadius)
    for (const tip of [crown, service]) {
      const pulse = 1 + 0.7 * noise.noise(time * 32, step + 4.7, tip === crown ? 0 : 3.5)
      const energy = power * pulse
      tip.material.color.setRGB(2.2, 1.55, 0.95).multiplyScalar(energy)
      motion.arcContact(tip.getWorldPosition(arcEnd).project(camera), energy)
    }
    // Share one light among the strikes so the brightest nearby flash lights the hull.
    const intensity = power * 0.022 / (1 + Math.abs(step))
    if (intensity > spill.intensity) {
      spill.position.set(radius + 0.005, (sourceOffset.x + destOffset.x) / 2, -0.005).applyQuaternion(mesh.quaternion)
      spill.intensity = intensity
    }
  }

  const postHeight = 0.00016
  const postRadius = 0.00004
  const postMetal = new T.MeshStandardMaterial({
    color: 0x8a9bad, metalness: 0.46, roughness: 0.5, emissive: 0x2c394a,
  })
  const post = new T.CylinderGeometry(postRadius * 0.8, postRadius, postHeight, 10)
    .translate(0, postHeight / 2, 0).rotateX(-Math.PI / 2)
  const lampCap = new T.CylinderGeometry(0.000105, 0.000135, 0.0002, 10)
    .translate(0, postHeight + 0.0001, 0).rotateX(-Math.PI / 2)
  // The collar lip is the origin of each rotor. Its local Z points out
  // from the sleeve so the beam sweeps along the curved pressure hull.
  const warnings = [-1, 0, 1].map((offset) => {
    const collarIndex = collarStation + offset
    stations.getMatrixAt(collarIndex, unit.matrix)
    const rotor = new T.Group()
    unit.matrix.decompose(rotor.position, rotor.quaternion, rotor.scale)
    rotor.translateY(-0.0023)
    rotor.rotateY(3 * Math.PI / 4)
    rotor.translateZ(0.006)
    const base = new T.Mesh(post, postMetal)
    base.rotation.x = Math.PI
    const lens = new T.Mesh(lampCap, new T.MeshBasicMaterial({ color: 0xff950d }))
    lens.scale.set(0.3, 0.3, 0.35)
    lens.position.z = postHeight * (1 - lens.scale.z)
    lens.rotation.x = Math.PI
    const beam = new T.SpotLight(0xff810e, 0, 0.42, 0.64, 0.84)
    beam.position.set(0, 0, postHeight + 0.0001)
    rotor.add(base, lens, beam, beam.target)
    track.add(rotor)
    return { rotor, lens, beam, offset }
  })
  const viewer = new T.Vector3()
  function rotateWarnings(time: number) {
    for (const { rotor, lens, beam, offset } of warnings) {
      const range = localEye.distanceTo(rotor.position) * ringScale
      const gain = 1 - T.MathUtils.smoothstep(range, 1.6, 4)
      const phase = time * 4.2 + offset * 2 * Math.PI / 3
      beam.target.position.set(0.003 * Math.cos(phase), 0.008 * Math.sin(phase), -0.003)
      beam.intensity = 0.5 * gain
      rotor.worldToLocal(viewer.copy(camera.position))
      const facing = Math.cos(phase - Math.atan2(viewer.y, viewer.x))
      const brightness = 0.5 + 3 * T.MathUtils.smoothstep(facing, 0.74, 1)
      lens.material.color.setHex(0xff950d).multiplyScalar(brightness)
    }
  }

  // Only the closest bay needs a real light. Its range ends well before
  // the next support, so the station shares one moving inspection lamp.
  const workLight = new T.SpotLight(0xffc486, 0, 0.68, 0.33, 0.72)
  track.add(workLight, workLight.target)
  const localEye = new T.Vector3()
  function serviceBays(time: number, audioMs: number) {
    const bayAngle = stride * sector
    const bearing = Math.atan2(localEye.y, localEye.x)
    const bay = Math.round(bearing / bayAngle)
    const angle = bay * bayAngle
    const sweep = Math.sin(time * 1.18 + bay * 2.1)
    workLight.position.set(radius * Math.cos(angle), radius * Math.sin(angle), -0.016)
    const range = localEye.distanceTo(workLight.position) * ringScale
    rotateWarnings(audioMs / 1000)
    discharge(time, Math.round(bearing / sector), range)
    workLight.intensity = 0.46 * (1 - T.MathUtils.smoothstep(range, 1.2, 3.5))
    const target = radius - 0.016 - 0.011 * sweep
    workLight.target.position.set(target * Math.cos(angle), target * Math.sin(angle), 0)
  }

  let elapsed = 0
  function route(fly: (craft: T.Group, time: number) => void, parent = track) {
    const craft = shuttle.clone()
    parent.add(craft)
    return { craft, fly }
  }

  // Stop at the far end, turn while docked, then make the return trip.
  function localTrip(outbound: number, wait: number, inbound: number, rest: number, phase: number) {
    const depart = outbound + wait
    const home = depart + inbound
    return (time: number) => {
      const t = (time + phase) % (home + rest)
      const progress =
        T.MathUtils.smoothstep(t, 0, outbound) - T.MathUtils.smoothstep(t, depart, home)
      const turn =
        T.MathUtils.smootherstep(t, outbound, depart) +
        T.MathUtils.smootherstep(t, home, home + rest)
      return { progress, turn: turn * Math.PI }
    }
  }

  function maintenance(strut: number, seconds: number, inspection: number, phase: number) {
    const inbound = seconds * 0.78
    const home = seconds + inspection + inbound
    const cycle = home + 3.6
    const trip = localTrip(seconds, inspection, inbound, cycle - home, 0)
    return route((craft, time) => {
      const t = (time + phase) % cycle
      const { progress, turn } = trip(t)
      // Coast along the underside of the rail to the next strut.
      const transfer = T.MathUtils.smoothstep(t, home + 0.45, cycle - 0.45)
      const bay = strut + Math.floor((time + phase) / cycle) + transfer
      const angle = bay * stride * sector
      const r = T.MathUtils.lerp(radius - tube, outerRadius, progress)
      craft.position.set(r * Math.cos(angle), r * Math.sin(angle), 0.012)
      const steer =
        T.MathUtils.smootherstep(t, home, home + 0.45) +
        T.MathUtils.smootherstep(t, cycle - 0.45, cycle)
      craft.rotation.z = angle + Math.PI / 2 + (t < home ? turn : Math.PI + steer * Math.PI / 2)
    })
  }

  function patrol(start: number, speed: number, clearance: number, tilt: number) {
    // Incline the whole orbit so the nose follows the climb through the ring plane.
    const plane = new T.Group()
    plane.rotation.x = tilt
    track.add(plane)
    return route((craft, time) => {
      const angle = start * spacing + speed * time
      const r = radius + clearance
      craft.position.set(r * Math.cos(angle), r * Math.sin(angle), 0)
      craft.rotation.z = angle + (speed < 0 ? Math.PI : 0)
    }, plane)
  }

  const courier = localTrip(3.2, 2.4, 4.1, 1.3, 0.7)
  // Inspection tugs traverse the gaps at the ends of the panel banks.
  function inspectBay(bay: number) {
    const trip = localTrip(5.6, 1.7, 6.4, 2.2, bay * 3.7)
    return route((craft, time) => {
      const { progress, turn } = trip(time)
      const angle = (bay * stride + 1) * sector
      const r = outerRadius - (0.5 + progress * (bayRows[bay] + extraRows - 1)) * pitch
      craft.position.set(r * Math.cos(angle), r * Math.sin(angle), -0.01)
      craft.rotation.set(0.48, 0.65, angle + Math.PI / 2 + turn, 'ZXY')
      craft.scale.multiplyScalar(0.48)
    })
  }

  const shuttles = [
    ...Array.from({ length: bayRows.length / 2 }, (_, i) => inspectBay(i * 2)),
    ...Array.from({ length: bayRows.length / 3 }, (_, i) =>
      maintenance(i * 3 + 1, 3.1 + (i % 4) * 0.38, 1.9 + (i % 3), (i * 3.7) % 11),
    ),
    patrol(3, 0.19, 0.22, 0.29),
    patrol(9, -0.24, 0.15, -0.21),
    route((craft, time) => {
      const { progress, turn } = courier(time)
      const angle = (9 + progress) * spacing
      const arc = Math.sin(progress * Math.PI)
      const r = radius + 0.024 + 0.055 * arc
      craft.position.set(r * Math.cos(angle), r * Math.sin(angle), 0.036 + 0.12 * arc * arc)
      const pitch = 0.58 * Math.sin(progress * 2 * Math.PI)
      craft.rotation.set(pitch, 0, angle + turn, 'ZXY')
    }),
    route((craft, time) => {
      const angle = 2 * spacing - time * 0.32
      const r = radius + 0.053
      craft.position.set(r * Math.cos(angle), r * Math.sin(angle), -0.085)
      craft.rotation.z = angle + Math.PI
    }),
  ]

  const ship = new T.Group()
  const berth = T.MathUtils.degToRad(96)
  const destination = new T.Vector3(Math.cos(berth), 0, Math.sin(berth))
    .multiplyScalar(radius * ringScale)
  const passHeight = 0.0024
  const farSpan = new T.Vector3(-3.9, passHeight, -14.48)
  // Center a column of the deepest bank under the ship at ignition.
  const orbitRate = 0.0024
  const crossingDistance = 2.44
  const standoff = 0.45
  const lane = farSpan.clone().sub(destination).setY(0).normalize()
  const ignition = destination.clone().addScaledVector(lane, crossingDistance - standoff)
  const approachPhase = Math.atan2(ignition.z, ignition.x) - bankAngle - orbitRate * approachMs.burn / 1000
  const landingAngle = Math.atan2(farSpan.z, farSpan.x)
  const dock = Math.round((landingAngle - approachPhase - orbitRate * approachMs.burn / 1000) / sector)
  // Finish inside the opposite rail at the same height above the glass.
  farSpan.addScaledVector(lane, -0.15).applyQuaternion(world.quaternion)
  const railPoint = destination.clone().applyQuaternion(world.quaternion)
  const railClearance = (tube + pipeRadius) * ringScale + 0.0018
  const levelOutDistance = 0.76
  const grade = 0.095
  lane.applyQuaternion(world.quaternion)
  // Join the straight approach from port, tangent to the lane at the exit.
  const inbound = lane.clone().addScaledVector(panelUp, -grade)
  const turnEnd = 8
  const turnLength = wide.z - railPoint.z - turnEnd
  const crest = railPoint.clone().addScaledVector(panelUp, railClearance)
  const turnExit = crest.clone().addScaledVector(inbound, -turnEnd)
  // Continue through the crossing on the same tangent and level out once over the glass.
  const skimStart = railPoint.clone().addScaledVector(panelUp, passHeight).addScaledVector(lane, levelOutDistance)
  const descent = new T.CubicBezierCurve3(
    crest,
    crest.clone().addScaledVector(inbound, levelOutDistance / 3),
    skimStart.clone().addScaledVector(lane, -levelOutDistance / 3),
    skimStart,
  )
  const turnStart = turnExit.clone().addScaledVector(inbound, -turnLength)
    .addScaledVector(lane.clone().cross(panelUp), -0.92)
  const entryArc = new T.CubicBezierCurve3(
    turnStart,
    turnStart.clone().addScaledVector(inbound, turnLength / 3),
    turnExit.clone().addScaledVector(inbound, -turnLength / 3),
    turnExit,
  )
  const origin = new T.Vector3()
  const course = new T.Vector3()
  const attitude = new T.Matrix4()
  const eyeOffset = new T.Vector3()
  const chaseEye = new T.Vector3()
  const openingPitch = 0.33
  // One world unit is Kepler's radius (6,371 km). The hull is 11 model units long.
  const flightScale = 0.1
  const shipScale = 0.0017 * flightScale

  // The glass reads getShadowMask() even at zero light power. Lean the
  // projection toward daylight to keep the silhouette beside the reflected jets.
  const overheadOffset = daylight.clone().setLength(0.4).add(panelUp).multiplyScalar(passHeight)
  const overhead = new T.DirectionalLight(0xffffff, 0)
  overhead.target = ship
  overhead.castShadow = true
  const halfSpan = 9 * shipScale
  overhead.shadow.camera = new T.OrthographicCamera(-halfSpan, halfSpan, halfSpan, -halfSpan, 0, 5 * passHeight)
  overhead.shadow.camera.up.copy(lane)
  overhead.shadow.mapSize.set(128, 128)
  overhead.shadow.radius = 3
  overhead.shadow.intensity = 0
  overhead.shadow.autoUpdate = false
  scene.add(overhead)

  // Camera-space offsets at the opening, the two rolls and the final chase.
  const slide = new T.CatmullRomCurve3([
    new T.Vector3(),
    new T.Vector3(-0.092, 0.025, 0),
    new T.Vector3(0.115, -0.018, 0),
    new T.Vector3(),
  ], false, 'catmullrom', 0.34)
  const offset = new T.Vector3()
  const trailing = new T.Vector3()
  const stabilizers: T.Group[] = []
  // Pick the corrections once per approach. Their timing follows the radio
  // clock so a short valve pulse stays short even over the slowest panels.
  const trims: {
    start: number
    brake: number
    side: number
    strength: number
    width: number
  }[] = []
  const ignitionMs = welcomeMs + approachMs.burn
  let side = Math.random() < 0.5 ? -1 : 1
  for (let start = 2300; start < ignitionMs - 1800; ) {
    const skim = approachTime(start) >= 8150
    const brake = T.MathUtils.randFloat(390, 840)
    trims.push({
      start,
      brake,
      side,
      strength: T.MathUtils.randFloat(skim ? 0.72 : 0.45, 1),
      width: T.MathUtils.randFloat(165, 235),
    })
    side = -side
    start += brake + (skim ? T.MathUtils.randFloat(650, 1100) : T.MathUtils.randFloat(1000, 2450))
  }

  function stabilize(audioMs: number, flightMs: number) {
    // Drift and roll only. Pitch or yaw in a bank would steer the nose off course.
    const skim = T.MathUtils.smootherstep(flightMs, 7800, 9600)
      * (1 - T.MathUtils.smootherstep(audioMs, ignitionMs - 1200, ignitionMs))
    if (skim > 0) {
      const t = audioMs / 1000
      const sway = noise.noise(t * 0.83, 2.7, 5.1)
      const jitter = noise.noise(4.6, t * 4.1, 0.3)
      ship.translateX(shipScale * skim * (0.48 * sway + 0.055 * jitter))
      ship.translateY(shipScale * skim * 0.18 * noise.noise(1.3, 4.2, t * 1.7))
      ship.rotateZ(skim * (0.105 * sway + 0.019 * jitter))
    }
    // Keep the three larger course corrections tied to the banks and final trim.
    let port = 1 - T.MathUtils.smoothstep(Math.abs(flightMs - 8640), 0, 270)
    let starboard = 1 - T.MathUtils.smoothstep(Math.abs(flightMs - 6380), 0, 270)
    starboard += 0.55 * (1 - T.MathUtils.smoothstep(Math.abs(flightMs - 11050), 0, 210))
    for (const { start, brake, side, strength, width } of trims) {
      const age = audioMs - start
      if (age < -width || age > brake + 920) continue
      // A short push moves the hull off the chase line. The opposite jet
      // arrests the drift and the hull settles back onto the original path.
      const push = 1 - T.MathUtils.smoothstep(Math.abs(age), 0, width)
      const check = 1 - T.MathUtils.smoothstep(Math.abs(age - brake), 0, width * 0.77)
      const pulse = side * strength * (push - 0.82 * check)
      port = Math.max(port, -pulse)
      starboard = Math.max(starboard, pulse)
      const drift = strength * (
        T.MathUtils.smootherstep(age, -width, brake)
        - T.MathUtils.smootherstep(age, brake, brake + 920)
      )
      ship.translateX(-side * drift * shipScale * 0.44)
      ship.rotateZ(-side * drift * 0.092)
    }
    for (const vent of stabilizers) {
      const puff = vent.position.x > 0 ? starboard : port
      vent.visible = puff > 0
      vent.scale.setScalar((0.75 + 0.55 * skim) * Math.sqrt(puff))
    }
  }

  const engineFlares = new T.Scene()
  engineFlares.matrixAutoUpdate = false
  const strobes: T.Mesh<T.SphereGeometry, T.MeshBasicMaterial>[] = []
  const wakes: ReturnType<typeof exhaust>[] = []
  ship.scale.setScalar(shipScale)
  ship.visible = false
  scene.add(ship, camera)
  function sparks(parent: T.Object3D, count: number, size: number, map = fx.aura) {
    const geometry = new T.BufferGeometry()
    const positions = new T.Float32BufferAttribute(new Float32Array(count * 3), 3)
    const colors = new T.Float32BufferAttribute(new Float32Array(count * 3), 3)
    geometry.setAttribute('position', positions)
    geometry.setAttribute('color', colors)
    const cloud = new T.Points(geometry, new T.PointsMaterial({
      ...glow, map, vertexColors: true, size,
    }))
    cloud.frustumCulled = false
    parent.add(cloud)
    return { cloud, geometry, positions, colors }
  }

  // Fit the field around the wings, fins and long nose. The ripple and
  // the fragments share this space, so they meet even during a bank.
  const shield = new T.Group()
  shield.position.set(0, 0.34, 1.25)
  shield.scale.set(1, 0.72, 1.7)
  ship.add(shield)
  const shieldRadius = 4.55
  const hitNormal = new T.Vector3()
  const field = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: {
      hit: { value: hitNormal },
      age: { value: 0 },
      energy: { value: 0 },
    },
    vertexShader: `
      varying vec3 surface;
      varying vec3 eye;
      varying vec3 facing;
      void main() {
        surface = normal;
        facing = normalMatrix * normal;
        vec4 view = modelViewMatrix * vec4(position, 1.0);
        eye = -view.xyz;
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: shieldFragment,
  })
  const shieldRim = new T.Mesh(new T.SphereGeometry(shieldRadius, 64, 40), field)
  shield.add(shieldRim)
  const flash = mist(shield, fx.aura, 0x70deff, 1, 1)
  const samples = 40
  const debris = sparks(shield, 4 * samples, 0.7 * shipScale)
  let impactTime = 4.65
  let flashStart: number | undefined
  let azimuth = 2.1
  let contact = 0.74
  let strength = 0.38
  let count = 1
  function deflect(time: number, burn: number, audioMs: number) {
    const clock = time + 1.2 * burn ** 2
    // Compress the approach, impact and sweep together while keeping hits sparse.
    const sweepRate = 4.5
    if (clock > impactTime + 1.42 / sweepRate) {
      impactTime += T.MathUtils.randFloat(3.15, 4.75)
      flashStart = undefined
      azimuth = T.MathUtils.randFloat(1.25, 3.5)
      contact = T.MathUtils.randFloat(0.58, 0.91)
      strength = T.MathUtils.randFloat(0.18, 0.46)
      count = strength > 0.41 ? 4 : 2
    }
    const age = (clock - impactTime) * sweepRate
    if (age < -0.48 || age > 1.42) {
      shieldRim.visible = flash.visible = false
      debris.geometry.setDrawRange(0, 0)
      return
    }
    hitNormal.set(Math.cos(azimuth) * Math.sin(contact), Math.sin(azimuth) * Math.sin(contact), Math.cos(contact))
    flash.position.copy(hitNormal).multiplyScalar(shieldRadius)
    // The slow pass stretches the debris motion. Keep the shield flash on
    // the real playback clock so it dies away in 200 ms at any flight speed.
    if (age >= 0) flashStart ??= audioMs
    const pulse = flashStart == null ? -1 : (audioMs - flashStart) / 200
    flash.visible = pulse >= 0 && pulse < 0.5
    flash.scale.setScalar(0.34 + 0.9 * Math.max(0, pulse))
    flash.material.opacity = 0.18 * strength * (1 - T.MathUtils.smoothstep(pulse, 0, 0.5))
    shieldRim.visible = pulse >= 0 && pulse < 1
    field.uniforms.age.value = pulse
    field.uniforms.energy.value = strength
    // The incoming grain splits at contact. Every trailing sample retraces
    // its fragment's path on the ellipsoid, even as the ship banks.
    const active = age < 0 ? 1 : count
    debris.geometry.setDrawRange(0, active * samples)
    for (let i = 0; i < active; i++) {
      const speed = 2.5 + 0.55 * Math.cos(i * 2.4 + azimuth)
      const spread = i === 0 ? 0 : 0.82 * Math.sin(i * 2.4 + azimuth)
      for (let j = 0; j < samples; j++) {
        const index = i * samples + j
        const t = age - 0.115 * j / samples
        const travel = Math.max(0, t) * speed
        const arc = contact + travel
        const direction = azimuth + spread * travel
        const distance = shieldRadius * Math.sin(arc)
        const z = shieldRadius * Math.cos(arc) - 11.5 * Math.min(0, t)
        debris.positions.setXYZ(index, Math.cos(direction) * distance, Math.sin(direction) * distance, z)
        const fade = T.MathUtils.smoothstep(t, -0.48, -0.15) * (1 - T.MathUtils.smoothstep(arc, 1.85, 2.72))
        const light = i > 0 && t < 0 ? 0 : strength * fade * (1 - j / samples) ** 2
        if (i === 0) debris.colors.setXYZ(index, 0.16 * light, 0.34 * light, 0.4 * light)
        else debris.colors.setXYZ(index, 0.24 * light, 0.13 * light, 0.045 * light)
      }
    }
    debris.positions.needsUpdate = true
    debris.colors.needsUpdate = true
  }

  const enginePosition = new T.Vector3()
  function exhaust(nozzle: T.Object3D, lens: Lensflare) {
    // Record each nozzle separately. A bank changes where the next light
    // is laid down without rotating the part already over the glass.
    const path = new T.CatmullRomCurve3()
    const strip = new T.PlaneGeometry(2, 1, 1, 128)
    const centers = strip.attributes.position
    const sample = new T.Vector3()
    const exhaustAxis = new T.Vector3()
    const plumePoint = new T.Vector3()
    const wake = new T.Mesh(strip, new T.ShaderMaterial({
      ...glow,
      side: T.DoubleSide,
      uniforms: {
        charge: { value: 0 },
        thrust: { value: 0 },
        reflected: { value: false },
        nearPlane: { value: wideNear * flightScale },
      },
      vertexShader: wakeVertex,
      fragmentShader: wakeFragment,
    }))
    wake.quaternion.setFromRotationMatrix(attitude.lookAt(lane, origin, panelUp))
    const toLane = wake.quaternion.clone().invert()
    wake.scale.setScalar(shipScale)
    wake.onBeforeRender = (_renderer, _scene, eye) => {
      wake.material.uniforms.reflected.value = eye !== camera
    }
    wake.layers.enable(1)
    wake.frustumCulled = false
    wake.visible = false
    scene.add(wake)
    function traceWake(span: number) {
      const points = path.points
      const head = wake.position
      // Sample by distance so the same stretch of glass is covered at any
      // frame rate. Keep one point beyond the tail for the spline tangent.
      if (!points.length) {
        points.push(head.clone(), head.clone().addScaledVector(lane, -span))
      } else if (head.distanceTo(points[1]) > 2 * shipScale) {
        points.unshift(head.clone())
      } else {
        points[0].copy(head)
      }
      let length = 0
      for (let i = 1; i < points.length; i++) {
        length += points[i - 1].distanceTo(points[i])
        if (length >= span) {
          points.length = Math.min(points.length, i + 2)
          break
        }
      }
      path.updateArcLengths()
      const pathLength = path.getLength()
      const reach = Math.min(span, pathLength)
      nozzle.getWorldDirection(exhaustAxis).negate().applyQuaternion(toLane)
      for (let i = 0; i < centers.count; i += 2) {
        const age = strip.attributes.uv.getY(i) ** 2
        const back = age * reach / shipScale
        path.getPointAt(age * reach / pathLength, sample)
        sample.sub(head).applyQuaternion(toLane).divideScalar(shipScale)
        // The hot plume leaves along the nozzle's local -Z. Let the older
        // exposure follow the recorded path only after it clears the plume.
        plumePoint.copy(exhaustAxis).multiplyScalar(back)
        sample.lerp(plumePoint, 1 - T.MathUtils.smootherstep(back, 22, 58))
        centers.setXYZ(i, sample.x, sample.y, sample.z)
        centers.setXYZ(i + 1, sample.x, sample.y, sample.z)
      }
      centers.needsUpdate = true
    }
    // Lensflare owns and disposes its maps. Keep the game's textures shared elsewhere.
    const streak = new LensflareElement(bands.clone(), 0)
    const glint = new LensflareElement(fx.glint.clone(), 0, 0, new T.Color(0xa7daff))
    const halo = new LensflareElement(fx.aura.clone(), 0, 0, new T.Color(0x233e97))
    const ghost = new LensflareElement(fx.aura.clone(), 0, 0.68, new T.Color(0x294985))
    lens.addElement(streak)
    lens.addElement(glint)
    lens.addElement(halo)
    lens.addElement(ghost)
    // Lensflare needs its entire 16px visibility sample inside the frame.
    // A sprite can spill over the edge while the nozzle is still offscreen.
    const edgeStreak = mist(engineFlares, bands, 0xffffff, 1, 0)
    edgeStreak.position.copy(nozzle.position)
    edgeStreak.material.depthTest = false
    // The mirror renders before the lens pass. Keep its streak clear of the plume's scale.
    const reflection = mist(ship, bands, 0x92caff, 14, 0.8)
    reflection.position.copy(nozzle.position)
    reflection.material.depthTest = false
    reflection.layers.set(1)
    // Overlap soft cross sections along the nozzle's local -Z axis.
    // Looking straight into the engine foreshortens the plume to its hot core.
    const samples = 192
    const plume = sparks(nozzle, samples, 3.2 * shipScale)
    const hot = new T.Color(0xbaf5ff)
    const blue = new T.Color(0x125aff)
    const tint = new T.Color()
    for (let i = 0; i < samples; i++) {
      const t = i / (samples - 1)
      const fade = (1 - t) ** 1.4
      tint.copy(hot).lerp(blue, T.MathUtils.smoothstep(t, 0, 0.32)).multiplyScalar(0.095 * fade)
      plume.positions.setXYZ(i, 0, 0, -t)
      plume.colors.setXYZ(i, tint.r, tint.g, tint.b)
    }
    return (time: number, height: number, boost: number, flare: number, charge: number) => {
      nozzle.getWorldPosition(enginePosition)
      wake.position.copy(enginePosition)
      const depth = -enginePosition.applyMatrix4(camera.matrixWorldInverse).z
      wake.visible = charge > 0
      if (wake.visible) {
        const uniforms = wake.material.uniforms
        uniforms.charge.value = charge
        uniforms.thrust.value = boost
        // Fill the foreground before ignition, then sustain the exposure
        // across the widening gap between the ship and the chase camera.
        traceWake(T.MathUtils.lerp(12, 210, charge) * shipScale + boost * 1.8 * depth)
      }
      // Both engines share a gentle beat beneath the ignition flare.
      const ignition = boost * flare
      const pulse = Math.sin(2 * Math.PI * 1.6 * time)
      const distant = 0.64 * depth / flightScale
      nozzle.scale.setScalar((1 + 0.06 * pulse) * (1 + boost * (1.45 + 3 * flare + distant)))
      // Keep the cores tight while the softer bands overlap across the bank. Sizes are in pixels.
      const size = camera.projectionMatrix.elements[5] * height * shipScale / depth
      // Each nozzle flickers independently over the slower, shared drive pulse.
      const flicker = 1 + 0.24 * noise.noise(14 * elapsed, nozzle.position.x, 2.7)
      const bloom = size * Math.min(nozzle.scale.x, 1.55) * flicker
      streak.size = Math.min(height * 2.2, (40 + 44 * ignition) * bloom)
      const screen = enginePosition.applyMatrix4(camera.projectionMatrix)
      const inset = (screen.x + 1) * camera.aspect * height / 2
      const handoff = T.MathUtils.smoothstep(inset, 8, 0.075 * height)
      edgeStreak.visible = handoff < 1
      edgeStreak.scale.setScalar(2 * streak.size / size)
      edgeStreak.material.opacity = 1 - handoff
      streak.color.setScalar((1 + 1.4 * ignition) * handoff)
      reflection.scale.setScalar(14 + 12 * ignition)
      glint.size = 3.2 * bloom * handoff
      halo.size = (6 + 4 * ignition) * bloom * handoff
      ghost.size = 0.85 * size * handoff
      // Keep the exhaust clear of the chase camera as the ship accelerates.
      const length = Math.min(22 + 14 * boost, (depth - camera.near) * 0.8 / shipScale)
      plume.cloud.scale.z = Math.max(0, length) / nozzle.scale.x
      plume.cloud.material.size = (3.2 + boost) * shipScale
    }
  }

  // Signed distances keep the painted edges smooth as the camera pulls away.
  const marking = `
    float blackPaint(float distanceToEdge) {
      float edge = max(fwidth(distanceToEdge), 0.0001);
      return 1.0 - smoothstep(-0.5 * edge, 0.5 * edge, distanceToEdge);
    }
  `
  new GLTFLoader(manager).load('/assets/kepler/Insurgent-Gunmetal.glb', ({ scene: hull }) => {
    if (disposed) return release(hull)
    hull.traverse((part) => {
      if (part instanceof T.Mesh && part.material instanceof T.MeshStandardMaterial) {
        if (part.material.map) part.material.map.anisotropy = 16
        part.castShadow = true
        // Light the nozzle interiors inside the dark metal rims.
        part.material.onBeforeCompile = (shader) => {
          shader.vertexShader = `varying vec3 hullPosition;\n${shader.vertexShader}`.replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\n hullPosition = position;',
          )
          shader.fragmentShader = `varying vec3 hullPosition;\n${marking}\n${shader.fragmentShader}`.replace(
            '#include <map_fragment>',
            `
              #include <map_fragment>
              vec3 base = diffuseColor.rgb;
              vec2 aft = vec2(abs(hullPosition.x), hullPosition.z);
              float bay = blackPaint(max(aft.y + 2.32, aft.x - 1.94));
              float radius = length(vec2(aft.x, hullPosition.y) - vec2(1.18, 0.27));
              float socket = blackPaint(radius - 0.41) * bay;
              float rim = blackPaint(abs(radius - 0.52) - 0.11) * bay;
              float pod = blackPaint(2.02 - aft.x);
              float metal = max(rim, pod);
              vec3 gunmetal = vec3(0.014, 0.018, 0.022) + 0.24 * base;
              vec3 paint = mix(base, gunmetal, max(bay, pod));
              float vent = blackPaint(max(aft.x - 0.56, abs(hullPosition.y - 0.28) - 0.35)) * bay;
              paint = mix(paint, vec3(0.002), vent);
              diffuseColor.rgb = mix(paint, vec3(0.003), socket);
            `,
          ).replace('#include <metalnessmap_fragment>', `
            $&
            metalnessFactor = mix(metalnessFactor, 0.68, metal);
            roughnessFactor = mix(roughnessFactor, 0.36, metal);
          `).replace('#include <opaque_fragment>', `
            vec2 hull = vec2(abs(hullPosition.x), hullPosition.z);
            float bands = min(abs(hull.y - 0.65) - 0.32, abs(hull.y - 1.3) - 0.08);
            float ring = abs(length(hull - vec2(0.0, -1.02)) - 0.58) - 0.13;
            outgoingLight *= mix(1.0, 0.018, blackPaint(min(bands, ring)));
            // Keep the white-hot center clear of the angular cutouts in the nozzle rim.
            float core = 1.0 - smoothstep(0.10, 0.31, radius);
            float edge = 1.0 - smoothstep(0.24, 0.41, radius);
            vec3 drive = mix(vec3(0.035, 0.34, 1.0), vec3(1.4, 1.8, 2.0), core);
            outgoingLight *= 1.0 - 0.92 * bay * blackPaint(radius - 0.68);
            outgoingLight = mix(outgoingLight, drive, socket * edge);
            $&
          `)
        }
        part.material.color.set(0x82909e)
        part.material.metalness = 0.46
        part.material.roughness = 0.62
        part.material.envMap = studio
        part.material.envMapIntensity = 0.18
      }
    })
    hull.traverse((part) => part.layers.enable(1))
    ship.add(hull)
    // Follow the slope of the aft plate between the two exhausts.
    const grille = new T.InstancedMesh(
      new T.BoxGeometry(1.12, 0.046, 0.06),
      new T.MeshStandardMaterial({
        color: 0x343c45, metalness: 0.62, roughness: 0.48, envMap: studio, envMapIntensity: 0.12,
      }),
      6,
    )
    grille.rotation.x = 0.28
    grille.position.set(0, 0.28, -3.14)
    const slat = new T.Matrix4().makeRotationX(-0.34)
    for (let i = 0; i < grille.count; i++) {
      slat.setPosition(0, (i - 2.5) * 0.115, 0)
      grille.setMatrixAt(i, slat)
    }
    grille.layers.enable(1)
    ship.add(grille)
    const bulb = new T.SphereGeometry(0.055, 10, 6)
    for (const side of [-1, 1]) {
      // Steady port and starboard lights on the pods, paired strobes on the fin tips.
      const color = side > 0 ? 0xff3925 : 0x28ffa6
      const nav = new T.Mesh(bulb, new T.MeshBasicMaterial({ color }))
      nav.position.set(side * 2.737, 0.077, -2.454)
      nav.layers.enable(1)
      const strobe = new T.Mesh(bulb, new T.MeshBasicMaterial())
      strobe.position.set(side * 1.09, 1.939, -2.49)
      strobe.layers.enable(1)
      ship.add(nav, strobe)
      strobes.push(strobe)

      const vent = new T.Group()
      vent.position.set(side * 2.76, -0.03, -1.6)
      vent.rotation.z = (-side * Math.PI) / 2
      ship.add(vent)
      stabilizers.push(vent)
      mist(vent, fx.aura, new T.Color(0xc5edff), 0.56, 0.86)
      const puff = new T.Mesh(
        new T.ConeGeometry(0.16, 0.95, 12, 1, true),
        new T.MeshBasicMaterial({ ...glow, color: 0xbde4ff, opacity: 0.32 }),
      )
      puff.position.y = 0.475
      vent.add(puff)

      const jet = emission(ship, fx, 0x268aff, 0.43)
      jet.body.position.set(side * 1.18, 0.27, -3.26)
      // Attach the plume before enabling the full drive in the glass reflection.
      const lens = new Lensflare()
      lens.position.copy(jet.body.position)
      engineFlares.add(lens)
      wakes.push(exhaust(jet.body, lens))
      jet.body.traverse((part) => part.layers.enable(1))
    }
  })

  const mirrorNormal = new T.Vector3()
  const mirrorAxis = new T.Vector3(0, 0, 1)
  function reflectPanels(renderer: T.WebGLRenderer, flightMs: number) {
    // Anchor the mirror to the glass under the camera as the ship pulls away.
    // Project each glass face into it so the reflection breaks at the row seams.
    mirrorGain.value = T.MathUtils.smootherstep(flightMs, 0, approachMs.enter)
    if (!mirrorGain.value) return
    mirror.position.copy(localEye).setZ(0)
    mirrorNormal.copy(mirror.position).normalize().multiplyScalar(-slope)
      .setZ(-Math.cos(panelTilt)).transformDirection(track.matrixWorld)
    track.localToWorld(mirror.position).addScaledVector(mirrorNormal, panelDepth * ringScale / 2)
    mirror.quaternion.setFromUnitVectors(mirrorAxis, mirrorNormal)
    mirror.updateMatrixWorld()
    const view = camera.view!
    const height = view.height
    const skyColor = scene.background
    const alpha = renderer.getClearAlpha()
    renderer.getClearColor(savedClear)
    const shadows = renderer.shadowMap.enabled
    const airDepth = rim.depthWrite
    try {
      scene.background = null
      renderer.setClearColor(0, 0)
      renderer.shadowMap.enabled = false
      // The atmospheric limb extends past the ground. Give it the planet's
      // depth in the mirror so it never picks up the drive's bright tint.
      rim.depthWrite = true
      // The tilted rows can reflect rays below the chase camera's bottom edge.
      // Extend only the mirror view so the trails reach the foreground glass.
      view.height = height * 1.3
      camera.updateProjectionMatrix()
      mirror.onBeforeRender(renderer, scene, camera, mirror.geometry, mirror.material as T.ShaderMaterial, ship)
      mirrorProjection.multiplyMatrices(mirror.camera.projectionMatrix, mirror.camera.matrixWorldInverse)
      // Reflector replaces the near plane with the tilted glass plane.
      mirrorInverse.copy(mirror.camera.projectionMatrix).invert()
    } finally {
      view.height = height
      camera.updateProjectionMatrix()
      rim.depthWrite = airDepth
      renderer.shadowMap.enabled = shadows
      renderer.setClearColor(savedClear, alpha)
      scene.background = skyColor
    }
  }

  // Only the intro owns these meshes. The sprite textures belong to the game.
  function release(root: T.Object3D) {
    root.traverse((part) => {
      if (part instanceof T.InstancedMesh) part.dispose()
      if (part instanceof T.Mesh || part instanceof T.LineSegments || part instanceof T.Points) {
        if (part instanceof Lensflare) part.dispose()
        else part.geometry.dispose()
      }
      if (part instanceof T.Mesh || part instanceof T.LineSegments || part instanceof T.Points || part instanceof T.Sprite) {
        const materials = Array.isArray(part.material) ? part.material : [part.material]
        for (const material of materials) {
          if (material instanceof T.MeshStandardMaterial && material.map !== steelMap) {
            material.map?.dispose()
            material.normalMap?.dispose()
            material.roughnessMap?.dispose()
            material.metalnessMap?.dispose()
          }
          material.dispose()
        }
      }
    })
  }
  const motion = flybyBlur(2 * (arcs.length + 1))
  const framing = close.clone()
  let lead = stops.offer
  let pull = stops.offer
  let exposure = -1
  let last = 0
  function draw(
    renderer: T.WebGLRenderer,
    w: number,
    h: number,
    now: number,
    view: KeplerView,
    flightMs: number,
    audioMs: number,
  ) {
    const dt = last ? Math.min((now - last) / 1000, 0.2) : 0
    last = now
    elapsed += dt
    const scale = Math.min(w / 1920, h / 1080)
    // Follow the page stop through a moving target so a mid-shot page
    // change preserves camera velocity, including when reversing direction.
    const target = stops[view]
    const speed = view === 'beam' ? 1.4 : 1.8
    lead = T.MathUtils.damp(lead, target, speed, dt)
    pull = T.MathUtils.damp(pull, lead, speed, dt)
    if (Math.abs(target - pull) < 0.00001 && Math.abs(target - lead) < 0.00001) {
      pull = lead = target
    }
    // A fast reader can start the flight mid-zoom. Finish the pullback
    // before revealing the hull so a residual wide offset cannot dwarf the chase gap.
    const entry = T.MathUtils.smoothstep(flightMs, 0, approachMs.enter)
    const page = T.MathUtils.lerp(pull, stops.planet, entry)
    // Finish the turn at the beam so the planet reveal only zooms out.
    const orbit = T.MathUtils.smoothstep(page, stops.offer, stops.beam)
    const reveal = T.MathUtils.smoothstep(page, stops.beam, stops.planet)
    // The damped zoom takes about half a second to cover this last stretch.
    const restore = T.MathUtils.smoothstep(page, 0.96, 0.981)
    const ink = T.MathUtils.smoothstep(page, 0.07, stops.beam) * (1 - restore)
    schematic.value = ink
    clouds.material.opacity = 1 - ink
    grid.visible = wires.visible = ink > 0
    grid.material.opacity = 0.66 * ink
    outline.opacity = 0.38 * ink
    framing.lerpVectors(close, station, orbit).lerp(wide, reveal)
    if (page < stops.beam) {
      framing.z = close.z * (station.z / close.z) ** (page / stops.beam)
    } else {
      framing.z = station.z * (wide.z / station.z) ** ((page - stops.beam) / (stops.planet - stops.beam))
    }
    const approach = T.MathUtils.smoothstep(flightMs, 0, approachMs.burn)
    const burn = T.MathUtils.clamp((flightMs - approachMs.burn) / (approachMs.end - approachMs.burn), 0, 1)
    const boost = T.MathUtils.smoothstep(burn, 0, 0.065)
    const ignitionFade = 1 - T.MathUtils.smoothstep(burn, 0.025, 0.12)
    // Spread the gain in distance over the whole shot. At this camera gap
    // even a short burst would otherwise shrink the craft to a dot.
    const launchRate = Math.log1p(Math.expm1(5.7) / flightScale)
    const launch = Math.expm1(launchRate * burn) / Math.expm1(launchRate)
    if (view === 'flight') framing.lerp(arrival, approach)
    const pass = T.MathUtils.smoothstep(flightMs, approachMs.enter, approachMs.pass)
    // Drift across page stops without rolling the horizon. The close pass
    // nudges the framing toward the ship, then takes longer to settle.
    const nudge = pass * (1 - T.MathUtils.smoothstep(flightMs, approachMs.pass, 7200))
    framing.x += 15 * noise.noise(elapsed * 0.16, 3.1, 0.7) - 22 * nudge
    framing.y += 10 * noise.noise(1.8, elapsed * 0.19, 5.3) + 9 * nudge
    camera.fov = T.MathUtils.lerp(openingFov, 28, reveal)
    // Start nearly level with the wings, then reveal the array's tilt.
    const skimView = T.MathUtils.smootherstep(flightMs, 8300, 10900)
    const pitch = T.MathUtils.lerp(openingPitch, 0.4, approach) + 0.045 * skimView
    camera.rotation.set(T.MathUtils.lerp(orbitAngle, -pitch, orbit), -0.16 * orbit, 0.1 * orbit * (1 - approach))
    camera.position.set(0, 0, framing.z).applyQuaternion(camera.quaternion)
    // Sample the same path a beat late for the camera. The difference
    // lets the ship lead each slide, then eases it back into the frame.
    const settle = approachMs.burn - 550
    const chase = T.MathUtils.smoothstep(flightMs, 3100, settle)
    const lag = 440 * (1 - T.MathUtils.smoothstep(flightMs, 9300, settle))
    slide.getPoint(chase, offset)
    slide.getPoint(T.MathUtils.smoothstep(flightMs - lag, 3100, settle), trailing)
    const correction = (offset.x - trailing.x) * h * 0.65
    const impulse = T.MathUtils.smoothstep(burn, 0, 0.04) * (1 - T.MathUtils.smootherstep(burn, 0.04, 0.36))
    const tremor = 4 * impulse * scale
    const shakeX = tremor * noise.noise(21 * burn, 1.4, 4.3)
    const shakeY = tremor * noise.noise(27 * burn, 3.7, 1.8)
    // Close the gap before the hull enters. Keep the wide shot's depth
    // precision until the flight starts. setViewOffset rebuilds the projection.
    const chaseScale = T.MathUtils.lerp(1, flightScale, entry)
    camera.near = wideNear * chaseScale
    camera.setViewOffset(w, h, correction - framing.x * scale + shakeX, shakeY - framing.y * scale, w, h)

    ship.visible = flightMs >= approachMs.enter
    if (reveal > 0) {
      // Follow the tangent of the turn and the approach over the rail.
      const glideMs = approachMs.burn - approachMs.crossing
      const crossing = T.MathUtils.clamp((flightMs - approachMs.crossing) / glideMs, 0, 1)
      // Continue along the tangent of crossing² at the incoming panel speed.
      const coast = 2 * cruiseRate * (1 - slowdown) * Math.max(0, flightMs - approachMs.burn) / glideMs
      const range = wide.z * (arrival.z / wide.z) ** approach - railPoint.z
      const distance = range * (standoff / range) ** approach - crossingDistance * (crossing ** 2 + coast)
      if (distance > turnEnd) {
        const turn = 1 - (distance - turnEnd) / turnLength
        entryArc.getPoint(turn, ship.position)
        entryArc.getTangent(turn, course)
      } else if (distance > 0) {
        ship.position.copy(crest).addScaledVector(inbound, -distance)
        course.copy(inbound)
      } else if (distance > -levelOutDistance) {
        const progress = -distance / levelOutDistance
        descent.getPoint(progress, ship.position)
        descent.getTangent(progress, course)
      } else {
        ship.position.copy(skimStart).addScaledVector(lane, -distance - levelOutDistance)
        course.copy(lane)
      }
      ship.quaternion.setFromRotationMatrix(attitude.lookAt(course, origin, panelUp))

      // Lift the chase camera into position before it settles behind the hull.
      const enter = T.MathUtils.smoothstep(flightMs, approachMs.enter, 3520)
      const gap = chaseScale * 0.18
      const lensShift = 2 * framing.x * scale / (w * camera.projectionMatrix.elements[0])
      eyeOffset.set(
        offset.x - lensShift - 0.59 * (1 - enter),
        offset.y - 0.026 + 0.095 * skimView - 0.24 * (1 - enter) ** 2,
        -1,
      )
      eyeOffset.multiplyScalar(gap).applyQuaternion(camera.quaternion)
      // The wide shot already shares the opening eye when the letter closes.
      chaseEye.subVectors(ship.position, eyeOffset)
      camera.position.lerp(chaseEye, reveal)
      ship.position.lerp(farSpan, launch)
    }

    // A distant sun holds its angular size as it moves past the lens.
    camera.updateMatrixWorld()
    flare.position.copy(camera.position).addScaledVector(sunrise, close.z)
    projectedSun.copy(flare.position).project(camera)
    const glareStrength = 1 - T.MathUtils.smoothstep(projectedSun.y, 1, 1.4)
    flare.visible = glareStrength > 0
    if (flare.visible) {
      flare.scale.setScalar(1.55)
      for (const { material, opacity } of glare) material.opacity = opacity * glareStrength
    }

    // Finish sunrise under the wireframe and hold the same sun through the flyby.
    const light = T.MathUtils.smootherstep(page, stops.offer, stops.beam)
    if (light !== exposure) {
      exposure = light
      fill.intensity = 6 * exposure
      sky.intensity = T.MathUtils.lerp(0.012, 0.2, exposure)
      sun.position.lerpVectors(dawn, daylight, exposure)
      rim.uniforms.sunDirection.value.subVectors(sun.position, sun.target.position).normalize()
      sun.shadow.needsUpdate = true
    }
    // Anchor the flyover to takeoff regardless of time spent on the letter.
    track.rotation.z = approachPhase + orbitRate * flightMs / 1000

    // While the open truss passes the lens, frame all four sections in the
    // existing sun map. The first pipe hides the handoff from the ship.
    if (flightMs >= approachMs.crossing) {
      const overTruss = audioMs >= beamMs - 1000 && audioMs < welcomeMs
      repair.castShadow = overTruss
      if (overTruss) repair.getWorldPosition(sun.target.position)
      else sun.target.position.copy(ship.position)
      sun.position.addVectors(daylight, sun.target.position)
      sun.shadow.camera.zoom = overTruss ? 5 : 14 / flightScale
      // Limit the truss shadow to the depth of the cage, clear of the glass.
      sun.shadow.camera.far = overTruss ? daylight.length() + 0.24 : 2 * ringScale
      sun.shadow.camera.updateProjectionMatrix()
      sun.shadow.radius = overTruss ? 1 : 2.5
      sun.shadow.intensity = overTruss ? 0.66 : 1
      sun.shadow.needsUpdate = true
    }
    band.position.copy(camera.position).add(bandOffset)
    stars.position.copy(camera.position)
    ground.rotation.y += dt * 0.014
    clouds.rotation.y += dt * 0.019
    motion.clearContacts()
    track.worldToLocal(localEye.copy(camera.position))
    sweepBeams(audioMs)
    serviceBays(elapsed, audioMs)
    workOnCage((audioMs - beamMs) / 1000)
    const charge = T.MathUtils.smoothstep(flightMs, 7600, 8600) * (1 - T.MathUtils.smoothstep(flightMs, 9900, 10400))
    crossing.mesh.visible = charge > 0
    if (crossing.mesh.visible) {
      const pulse = 1.3 + 0.3 * Math.sin(41 * elapsed) + 0.2 * Math.sin(73 * elapsed)
      lightArc(crossing, elapsed, 0.002, charge * pulse, 0)
    }
    // A pulse travels from the rail toward the planet, repeating every second.
    const chaseRow = elapsed * 5
    for (let i = 0; i < guideRows.length; i++) {
      const phase = T.MathUtils.euclideanModulo(chaseRow - guideRows[i], 5)
      const light = 0.24 + 5 * (1 - T.MathUtils.smoothstep(Math.abs(phase - 1.25), 0, 1.25))
      guides.setColorAt(i, guideColor.setRGB(0.12 * light, 1.1 * light, 1.85 * light))
    }
    guides.instanceColor!.needsUpdate = true
    // Pulse pairs of real vent lights inward toward the docking collar.
    const cue = flightMs - approachMs.burn - 1100
    if (flightMs >= approachMs.burn) {
      for (let step = -4; step <= 4; step++) {
        const index = T.MathUtils.euclideanModulo(dock + step, stations.count)
        const delta = Math.abs(cue + Math.abs(step) * 155)
        beacon.setX(index, 1 - T.MathUtils.smoothstep(delta, 0, 300))
      }
      beacon.needsUpdate = true
    }
    // Keep foreground traffic out of the planet close-up.
    const size = 0.32 * T.MathUtils.smootherstep(pull, 0.22, 0.46)
    shuttles.forEach(({ craft, fly }) => {
      craft.visible = size > 0
      craft.scale.setScalar(size)
      fly(craft, elapsed * 0.24)
    })
    if (ship.visible) {
      const time = flightMs / 1000
      deflect(time, burn, audioMs)
      track.worldToLocal(localShip.copy(ship.position))
      pointDishes?.(localShip, dt)

      // Lead the turn with the right wing down, then roll through level
      // as the nose comes around and the chase camera catches up.
      const entryBank = T.MathUtils.smootherstep(flightMs, approachMs.enter, 1750)
      const rollOut = T.MathUtils.smootherstep(flightMs, 1760, 3490)
      const left = T.MathUtils.smootherstep(flightMs, 2620, 5120)
      const right = T.MathUtils.smootherstep(flightMs, 4910, 8310)
      const level = T.MathUtils.smootherstep(flightMs, 8150, settle)
      const skimBank = T.MathUtils.degToRad(7) * level * (1 - boost)
      ship.rotateZ(1.03 * (entryBank - rollOut) - 0.75 * left + 1.55 * right - 0.8 * level + skimBank)
      stabilize(audioMs, flightMs)

      // Fade in on descent and stop updating the map as the ship pulls away.
      const proximity = 1 - T.MathUtils.smoothstep(-localShip.z * ringScale, passHeight, 3 * passHeight)
      overhead.shadow.intensity = 0.4 * proximity * (1 - T.MathUtils.smoothstep(burn, 0, 0.4))
      if (overhead.shadow.intensity > 0) {
        overhead.position.addVectors(ship.position, overheadOffset)
        overhead.shadow.needsUpdate = true
      }

      // Use the audio clock so the double flash stays short during the slow pass.
      const phase = audioMs % 1400
      const flash = 1 - T.MathUtils.smoothstep(Math.min(Math.abs(phase - 110), Math.abs(phase - 295)), 32, 110)
      for (const strobe of strobes) strobe.material.color.setHex(0xe3f4ff).multiplyScalar(flash)
      const wakeGain = T.MathUtils.smootherstep(flightMs, 10300, approachMs.burn - 520)
        * (1 - T.MathUtils.smootherstep(burn, 0.52, 0.88))
      for (const follow of wakes) follow(time, renderer.domElement.height, boost, ignitionFade, wakeGain)
    }
    const shadows = renderer.shadowMap.enabled
    renderer.shadowMap.enabled = true
    try {
      if (view === 'flight') {
        const skim = T.MathUtils.smootherstep(flightMs, 9200, approachMs.burn)
        reflectPanels(renderer, flightMs)
        motion.draw(renderer, scene, camera, ship, dt, skim)
        // Lensflare reads the framebuffer, so draw it after the multisampled flyby resolves.
        if (ship.visible) {
          engineFlares.matrix.copy(ship.matrixWorld)
          engineFlares.updateMatrixWorld(true)
          const clear = renderer.autoClear
          try {
            renderer.autoClear = false
            renderer.render(engineFlares, camera)
          } finally {
            renderer.autoClear = clear
          }
        }
      } else renderer.render(scene, camera)
    } finally {
      renderer.shadowMap.enabled = shadows
    }
    // Only light near the frame can illuminate the glass.
    const sunEdge = Math.max(Math.abs(projectedSun.x), Math.abs(projectedSun.y))
    const sunlight = 1 - T.MathUtils.smoothstep(sunEdge, 0.7, 1.2)
    return Math.max(boost * ignitionFade, 0.5 * sunlight) * T.MathUtils.smoothstep(flightMs, 0, 900)
  }
  // The opaque letter covers the first draw. Include the far side of the
  // ring so the pullback doesn't need to upload those meshes mid-shot.
  function prepare(renderer: T.WebGLRenderer, w: number, h: number, now: number) {
    bakeNebula(renderer, dust, scene.background as T.Color)
    const culled: T.Object3D[] = []
    track.traverse((part) => {
      if (part instanceof T.Mesh && part.frustumCulled) {
        culled.push(part)
        part.frustumCulled = false
      }
    })
    try {
      draw(renderer, w, h, now, 'offer', 0, 0)
    } finally {
      for (const part of culled) part.frustumCulled = true
    }
  }
  function dispose() {
    disposed = true
    stencil.dispose()
    markings.dispose()
    safety.dispose()
    motion.dispose()
    mirror.dispose()
    mirror.geometry.dispose()
    overhead.shadow.dispose()
    sun.shadow.dispose()
    release(engineFlares)
    bands.dispose()
    beamBands.dispose()
    goldBands.dispose()
    release(scene)
    for (const map of [studio, terrain, weather, patina, lights, dust]) map.dispose()
  }
  return { prepare, draw, dispose }
}
