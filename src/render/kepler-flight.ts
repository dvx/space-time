import * as T from 'three'
import { flybyBlur } from './flyby-blur'
import { assetBatch } from './loading'
import shieldFragment from './shaders/impact-shield.frag.glsl?raw'
import wakeVertex from './shaders/drive-wake.vert.glsl?raw'
import wakeFragment from './shaders/drive-wake.frag.glsl?raw'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Lensflare, LensflareElement } from 'three/addons/objects/Lensflare.js'
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'
import { emission, glow, mist } from './plasma'
import type { Textures } from './orbits'
import { createKeplerWorld, maxArcContacts, radius, ringScale } from './kepler'

const stops = { offer: 0, beam: 0.24, planet: 1, flight: 1 }
export type KeplerView = keyof typeof stops

// Motion cues on the original welcome and engine timeline, in milliseconds.
export const approachMs = { enter: 650, pass: 3900, crossing: 6950, burn: 12460, fade: 13850, end: 15250 }

// The chime starts as the hull clears the electrified rail. The Japanese
// announcement starts 880 ms into the welcome recording.
export const beamMs = 24528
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
const close = new T.Vector3(905, 766, 2.18)
const orbitAngle = T.MathUtils.degToRad(27)
const station = new T.Vector3(460, -89, 4.36)
const wide = new T.Vector3(325, -15, 2.4 * ringScale)
const arrival = new T.Vector3(265, -30, 2.03 * ringScale)

export async function kepler(fx: Textures, steelMap: T.Texture | undefined) {
  const openingFov = 35
  const wideNear = 0.04
  const camera = new T.PerspectiveCamera(openingFov, 1, wideNear, 120)
  const { manager, loaded } = assetBatch()
  const noise = new ImprovedNoise()
  const motion = flybyBlur(maxArcContacts)
  const keplerWorld = createKeplerWorld(fx, steelMap, manager, camera, { onContact: motion.arcContact })
  const { scene, world, track, panelUp, sun, sky, fill, rim, daylight, studio, repair, release, bands } = keplerWorld
  const { sector, tube, pipeRadius, bankAngle, collarStation, count: stationCount } = keplerWorld.geometry
  sky.color.setHex(0xbcc4d0)
  sky.groundColor.setHex(0x5c5c62)
  fill.intensity = 0
  keplerWorld.surfaceColor.setHex(0x7894b7)
  rim.uniforms.dayColor.value.setHex(0xbcd4ee)
  rim.uniforms.twilightColor.value.setHex(0x8b8383)
  let elapsed = 0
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
  // Gold emerges from behind Kepler between the lettering sweep and ship crossing.
  const bend = 22
  const spacing = stationCount / 6
  const redSpeed = (bend + spacing) / (beamMs / 1000)
  const [red, gold] = keplerWorld.createBeams(
    { start: collarStation + bend, direction: -1, speed: redSpeed, color: 0xff4123 },
    { start: 88, direction: 1, speed: 1.7, color: 0xffb238 },
  )
  function sweepBeams(ms: number) {
    const redMs = ms - 1000
    const strength = T.MathUtils.smoothstep(ms, 0, 280)
      * (1 - T.MathUtils.smoothstep(ms, beamMs + 300, beamMs + 1500))
    const streakSize = T.MathUtils.lerp(0.15, 0.42, T.MathUtils.smoothstep(redMs, 3500, 18000))
      + 0.4 * T.MathUtils.smoothstep(redMs, beamMs - 1600, beamMs)
    // Follow the next red pulse once the first has passed the camera.
    let redSeconds = redMs / 1000
    if (redSeconds * redSpeed > bend + 8) redSeconds -= spacing / redSpeed
    red.update(redSeconds, strength, streakSize)
    gold.update(ms / 1000, strength, streakSize)
  }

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
    keplerWorld.wireframe(ink)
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
      sky.intensity = T.MathUtils.lerp(0.012, 0.118, exposure)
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
    motion.clearContacts()
    // Keep foreground traffic out of the planet close-up.
    const size = 0.32 * T.MathUtils.smootherstep(pull, 0.22, 0.46)
    keplerWorld.animate(elapsed, dt, size, audioMs / 1000)
    sweepBeams(audioMs)
    keplerWorld.workOnCage((audioMs - beamMs) / 1000)
    const charge = T.MathUtils.smoothstep(flightMs, 7600, 8600) * (1 - T.MathUtils.smoothstep(flightMs, 9900, 10400))
    keplerWorld.chargeRail(elapsed, charge)
    // Pulse pairs of real vent lights inward toward the docking collar.
    const cue = flightMs - approachMs.burn - 1100
    if (flightMs >= approachMs.burn) keplerWorld.dockLights(dock, cue)
    if (ship.visible) {
      const time = flightMs / 1000
      deflect(time, burn, audioMs)
      const localShip = keplerWorld.followShip(ship.position, dt)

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
        keplerWorld.reflectPanels(renderer, ship, T.MathUtils.smootherstep(flightMs, 0, approachMs.enter))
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
  async function prepare(renderer: T.WebGLRenderer, w: number, h: number) {
    // Three specializes materials for the output and shadows. Restore the
    // shared renderer as soon as compilation is queued, before yielding.
    function compile(target: T.WebGLRenderTarget | null) {
      const output = renderer.getRenderTarget()
      const shadows = renderer.shadowMap.enabled
      try {
        renderer.shadowMap.enabled = true
        renderer.setRenderTarget(target)
        return renderer.compileAsync(scene, camera)
      } finally {
        renderer.setRenderTarget(output)
        renderer.shadowMap.enabled = shadows
      }
    }

    keplerWorld.prepareSky(renderer)
    await compile(null)
    // Include the wireframe and far side of the ring in the first upload.
    const culled: T.Object3D[] = []
    track.traverse((part) => {
      if (part instanceof T.Mesh && part.frustumCulled) {
        culled.push(part)
        part.frustumCulled = false
      }
    })
    try {
      lead = pull = stops.beam
      draw(renderer, w, h, 0, 'beam', 0, 0)
    } finally {
      for (const part of culled) part.frustumCulled = true
    }

    // Sample the first shield hit with the beams lit. This runs the real
    // reflection, motion blur and lens passes before the flight clock starts.
    await compile(motion.target(renderer))
    await keplerWorld.compileReflections(renderer, ship)
    lead = pull = stops.planet
    draw(renderer, w, h, 0, 'flight', impactTime * 1000, beamMs)
    motion.reset()
    flashStart = undefined
    overhead.shadow.intensity = 0
    keplerWorld.reflectPanels(renderer, ship, 0)
    lead = pull = stops.offer
    draw(renderer, w, h, 0, 'offer', 0, 0)
  }
  function dispose() {
    motion.dispose()
    overhead.shadow.dispose()
    release(engineFlares)
    keplerWorld.dispose()
  }
  await loaded
  return { prepare, draw, dispose }
}
