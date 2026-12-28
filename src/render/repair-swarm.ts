import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { pointBuffer, type Textures } from './orbits'
import { glow } from './plasma'

// One faceted hull, a welding head and two outboard engines, batched as a single mesh.
function welder() {
  const parts: T.BufferGeometry[] = []
  const graphite = 0x0c1016
  const gunmetal = 0x232c35
  function part(geometry: T.BufferGeometry, color: number) {
    const tint = new T.Color(color)
    const colors = new T.BufferAttribute(
      new Float32Array(geometry.attributes.position.count * 3),
      3,
    )
    for (let i = 0; i < colors.count; i++) colors.setXYZ(i, tint.r, tint.g, tint.b)
    geometry.setAttribute('color', colors)
    parts.push(geometry)
  }
  function barrel(front: number, back: number, length: number) {
    return new T.CylinderGeometry(front, back, length, 6).rotateX(Math.PI / 2)
  }
  part(barrel(0.64, 0.87, 1.52), gunmetal)
  part(barrel(0.51, 0.67, 0.42).translate(0, 0, 0.96), graphite)
  part(barrel(0.09, 0.22, 0.65).translate(0, 0, 1.48), 0x503221)
  part(new T.BoxGeometry(2.4, 0.24, 0.65).translate(0, 0, -0.28), graphite)
  for (const side of [-1, 1]) {
    part(barrel(0.25, 0.4, 1.6).translate(side * 1.14, 0, -0.25), 0x332821)
    part(barrel(0.42, 0.31, 0.5).translate(side * 1.14, 0, -1.26), graphite)
  }
  return mergeGeometries(parts)
}

// Work in the cage's own units. Each flat's +Z is outward, +Y runs along the pipe.
export function repairSwarm(
  cage: T.InstancedMesh<T.BufferGeometry, T.MeshStandardMaterial>,
  span: number,
  fx: Textures,
) {
  const group = new T.Group()
  cage.add(group)
  // Share one short-range light across the work sites. Keep it in the
  // scene at zero power between welds so the lighting program stays warm.
  const bounce = new T.PointLight(0x78bdff, 0, 0.009)
  cage.add(bounce)
  const { randFloat, smoothstep } = T.MathUtils
  const workers: {
    from: T.Vector3
    to: T.Vector3
    normal: T.Vector3
    period: number
    offset: number
    height: number
  }[] = []
  for (let section = 0; section < 3; section++) {
    for (const face of [1, 2, 3]) {
      const frame = new T.Matrix4()
      cage.getMatrixAt(section * 8 + face, frame)
      for (const side of [-1, 1]) {
        const sign = (section + face) % 2 ? side : -side
        // A fastener on the split collar and the end of a slotted tray.
        const center = (section === 0 && side === 1) || (section === 1 && side === -1)
        const hub = center && face === 2 ? span - 0.09 : 1.36
        const collar = new T.Vector3(0.41 * sign, hub * side, 1.52).applyMatrix4(frame)
        const tray = new T.Vector3(-0.34 * sign, 2.8 * side, 1.46).applyMatrix4(frame)
        const normal = new T.Vector3().setFromMatrixColumn(frame, 2)
        // Work the center collar from the side. The upper crew stays on
        // the adjacent trays so the camera clears them on the close pass.
        const period = randFloat(4.7, 6.8)
        const stop = face === 2 ? 2 : 3 // Even cycles start at the collar, odd at the tray.
        const offset = center && face > 1 ? stop - randFloat(1.5, 2.35) / period : randFloat(1, 3)
        workers.push({ from: collar, to: tray, normal, period, offset, height: randFloat(0.3, 0.7) })
      }
    }
  }

  // Couriers peel away over the neighboring work sites. Pick their routes
  // once per approach so they bank smoothly even at uneven frame rates.
  const flights = Array.from({ length: 10 }, (_, i) => {
    const side = i % 2 ? 1 : -1
    const y = -2 * span + side * randFloat(0.25, 1.75)
    const path = new T.CubicBezierCurve3(
      new T.Vector3(randFloat(0.4, 2.2), y, randFloat(-2.65, -1.9)),
      new T.Vector3(randFloat(1.8, 3.8), y + side, randFloat(-4, -2.7)),
      new T.Vector3(randFloat(0.6, 3), y + side * 5, randFloat(-6.3, -3.4)),
      new T.Vector3(randFloat(0.1, 1.6), y + side * randFloat(7, 10), -2.2),
    )
    return { path, start: randFloat(-3, 0.25), duration: randFloat(6, 9) }
  })

  const count = workers.length + flights.length
  const finish = new T.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    metalness: 0.38,
    roughness: 0.58,
    map: cage.material.map,
    normalMap: cage.material.normalMap,
    envMap: cage.material.envMap,
    envMapIntensity: 0.025,
  })
  const bodies = new T.InstancedMesh(welder(), finish, count)
  const fragments = 8
  const streaks = new T.InstancedMesh(
    new T.OctahedronGeometry(),
    new T.MeshBasicMaterial(glow),
    workers.length * fragments,
  )
  bodies.frustumCulled = streaks.frustumCulled = false
  bodies.instanceMatrix.setUsage(T.DynamicDrawUsage)
  streaks.instanceMatrix.setUsage(T.DynamicDrawUsage)
  group.add(bodies, streaks)
  const samples = 7
  const jets = pointBuffer(group, count * 2 * samples, fx.aura, 0.00165, 0x79dfff)
  const welds = pointBuffer(group, workers.length, fx.aura, 0.012, 0x72bfff)
  const cores = pointBuffer(group, workers.length, fx.aura, 0.002, 0xe4fbff)
  const heat = new T.Color(0xff8b2d)
  streaks.setColorAt(0, heat)
  streaks.instanceColor!.setUsage(T.DynamicDrawUsage)
  const tint = new T.Color()
  const pose = new T.Object3D()
  const shard = new T.Object3D()
  const tip = new T.Vector3()
  const target = new T.Vector3()
  const direction = new T.Vector3()

  function spark(start: T.Vector3, end: T.Vector3, power: number) {
    shard.position.lerpVectors(start, end, 0.5)
    shard.lookAt(end)
    shard.scale.set(0.0016, 0.0016, start.distanceTo(end) / 2)
    shard.updateMatrix()
    streaks.setMatrixAt(streaks.count, shard.matrix)
    streaks.setColorAt(streaks.count++, tint.copy(heat).multiplyScalar(power))
  }

  function place(i: number, size: number, thrust: number) {
    pose.scale.setScalar(size)
    pose.updateMatrix()
    bodies.setMatrixAt(i, pose.matrix)
    let index = i * 2 * samples
    for (const side of [-1, 1]) {
      for (let j = 0; j < samples; j++) {
        const t = j / samples
        tip.set(side * 1.14, 0, -1.54 - t * (0.3 + 1.8 * thrust)).applyMatrix4(pose.matrix)
        jets.xyz.setXYZ(index, tip.x, tip.y, tip.z)
        jets.rgba.setXYZW(index++, 1, 1, 1, (0.34 + 0.62 * thrust) * (1 - t) ** 2)
      }
    }
  }

  // Include the batch in Kepler's covered first draw to warm its materials.
  let preparing = true
  return (time: number) => {
    if (preparing) {
      time = 0
      preparing = false
    }
    bounce.intensity = 0
    group.visible = time > -1 && time < 5.5
    if (!group.visible) return
    streaks.count = 0
    workers.forEach(({ from, to, normal, period, offset, height }, i) => {
      const cycle = time / period + offset
      const phase = cycle % 1
      const move = smoothstep(phase, 0.48, 1)
      const lift = Math.sin(Math.PI * move)
      const outbound = Math.floor(cycle) % 2 === 0
      const u = outbound ? move : 1 - move
      target.lerpVectors(from, to, u)
      const side = Math.sign(to.y - from.y)
      pose.position.copy(target).addScaledVector(normal, 0.05 + height * lift)
      pose.position.y += side * 0.04 + 0.006 * Math.sin(1.8 * time + i)
      pose.lookAt(target)
      pose.rotateX(lift * side * (outbound ? -1.52 : 1))
      pose.rotateZ(i + 0.42 * Math.sin(1.2 * time + i))
      place(i, 0.006, lift)

      const pulse = smoothstep(phase, 0.04, 0.09) * (1 - smoothstep(phase, 0.32, 0.41))
      const power = pulse * (1 + 0.38 * Math.sin(time * 55 + i * 6))
      welds.xyz.setXYZ(i, target.x, target.y, target.z)
      welds.rgba.setXYZW(i, 1, 1, 1, power * 0.25)
      cores.xyz.setXYZ(i, target.x, target.y, target.z)
      cores.rgba.setXYZW(i, 1, 1, 1, 3 * power)
      const nearby = Math.abs(target.y + 2 * span) < 0.2
      if (nearby && power * 0.008 > bounce.intensity) {
        bounce.position.copy(target).addScaledVector(normal, 0.08)
        bounce.intensity = power * 0.008
      }
      // Molten flecks coast in straight lines and cool after the arc cuts out.
      const lifetime = 0.21 / period
      for (let j = 0; j < fragments; j++) {
        const angle = j * 2.4 + i * 3.1
        const age = (phase / lifetime + j / fragments) % 1
        const born = phase - age * lifetime
        if (born < 0.06 || born > 0.37) continue
        direction.set(Math.sin(angle), Math.cos(angle), Math.sin(7 * angle))
        direction.addScaledVector(normal, 1).multiplyScalar(0.075 + 0.028 * Math.sin(5 * angle))
        tip.copy(target).addScaledVector(direction, age)
        direction.multiplyScalar(age + 0.14).add(target)
        spark(tip, direction, 5 * (1 - age) ** 2)
      }
    })
    flights.forEach(({ path, start, duration }, i) => {
      const u = smoothstep(time, start, start + duration)
      const thrust = Math.sin(Math.PI * u)
      path.getPoint(u, pose.position)
      path.getTangent(u, target).add(pose.position)
      pose.lookAt(target)
      pose.rotateZ(i + 2 * thrust)
      place(workers.length + i, 0.0054, thrust)
    })
    bodies.instanceMatrix.needsUpdate = streaks.instanceMatrix.needsUpdate = true
    streaks.instanceColor!.needsUpdate = true
    jets.update()
    welds.update()
    cores.update()
  }
}
