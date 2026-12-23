import * as T from 'three'
import { pointBuffer, pos, type Textures } from '@render/orbits'

// Keep the original filaments and their loose dust in the same moving frame
// as the charge. Both follow a single spine along the curved accelerator rail.
export function ionTrail(parent: T.Group, fx: Textures, color: 'red' | 'blue' | 'gold') {
  const group = new T.Group()
  parent.add(group)
  const segments = 160
  const primary = color === 'red'
  const strands = primary ? 26 : 16
  const origin = pos(0)
  const spine = Array.from({ length: segments + 1 }, () => new T.Vector3())
  const rail = spine.map((_, i) => pos((-0.62 * i) / segments).sub(origin))
  const count = strands * spine.length
  const xyz = new T.BufferAttribute(new Float32Array(3 * count), 3).setUsage(T.DynamicDrawUsage)
  const colors = new T.BufferAttribute(new Float32Array(3 * count), 3)
  const scatter: T.Vector3[] = []
  const indices: number[] = []
  for (let i = 0; i < strands; i++) {
    const width = 0.002 + (i / (strands - 1)) ** 2 * 0.056
    for (let j = 0; j <= segments; j++) {
      const t = j / segments
      const phase = i * 5.55 + 1.3 * Math.sin(t * 5.1 + i) + t * 4
      const drift = (-0.017 + 0.11 * t) * Math.sin(3 * i + t * (i % 3) * 11)
      const spread = (1 + 0.45 * Math.sin(5.4 * t - i)) * width + drift * 0.15
      const radius = Math.cos(phase) * spread
      const k = scatter.length
      scatter.push(
        new T.Vector3(
          -Math.sin(0.62 * t) * radius,
          Math.sin(phase) * spread,
          Math.cos(0.62 * t) * radius,
        ),
      )
      if (j) indices.push(k - 1, k)
      const power = (i < 3 ? 0.58 : 0.195) * (1 - t) ** 1.25 * (1 - 0.4 * Math.sin(26 * t + i))
      colors.setXYZ(k, power, power, power)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', xyz)
  geometry.setAttribute('color', colors)
  geometry.setIndex(indices)
  const material = new T.LineBasicMaterial({
    transparent: true,
    vertexColors: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const lines = new T.LineSegments(geometry, material)
  lines.frustumCulled = false
  group.add(lines)
  const point = new T.Vector3()
  function plume(count: number, map: T.Texture, size: number, color: number) {
    const points = pointBuffer(group, count, map, size, color)
    const seeds = Array.from({ length: count }, () => ({
      start: Math.random(),
      phase: 2 * Math.PI * Math.random(),
      tint: Math.random(),
      brightness: Math.random(),
      speed: Math.random(),
    }))
    return (seconds: number, opacity: number, width: number) => {
      for (let i = 0; i < count; i++) {
        const { start, phase, tint, brightness, speed } = seeds[i]
        const age = (start + seconds * (0.011 + 0.009 * speed)) % 1
        const spread = (0.006 + 0.048 * age + 0.103 * age * age) * (tint + speed - 0.33) * width
        const a = 1.6 * age * age
        const twist = age * 34 + phase + seconds * 0.04
        const radius = Math.cos(twist) * spread
        pos(-a, Math.sin(twist) * spread, point).sub(origin)
        if (a < 0.62) point.add(spine[Math.round((a / 0.62) * segments)])
        points.xyz.setXYZ(
          i,
          point.x - Math.sin(a) * radius,
          point.y,
          point.z + Math.cos(a) * radius,
        )
        const alpha = (1 - age) ** 1.4 * (0.15 + 0.75 * brightness) * opacity
        points.rgba.setXYZW(i, 1, 0.36 + 0.6 * brightness, 0.25 + 0.7 * tint, alpha)
      }
      points.update()
    }
  }
  const tint = {
    red: { beam: new T.Color(1, 0.15, 0.13), dust: 0xff321a, spark: 0xffb99e },
    blue: { beam: new T.Color(0.07, 0.63, 1), dust: 0x26bcff, spark: 0xabfaff },
    gold: { beam: new T.Color(1, 0.54, 0.08), dust: 0xff9715, spark: 0xfff5af },
  }[color]
  const dust = plume(primary ? 2600 : 1100, fx.aura, 0.019, tint.dust)
  const sparks = plume(primary ? 1100 : 600, fx.point, 0.006, tint.spark)
  const hot = new T.Color(1, 0.86, 0.66)
  return (
    seconds: number,
    head: T.Vector3,
    orbit: T.Vector3,
    opacity: number,
    drive: number,
    projection: T.Matrix4,
    aspect: number,
  ) => {
    group.visible = opacity > 0.002
    if (!group.visible) return
    // Set the pitch by projected distance and taper by depth, so the coils
    // don't fold back over the heads as the camera approaches the track.
    const m = projection.elements
    for (let j = 0; j <= segments; j++) {
      const { x, z } = rail[j]
      const depth = m[3] * x + m[11] * z + m[15]
      const projected = (m[0] * x + m[8] * z + m[12]) / Math.max(0.001, depth)
      const distance = T.MathUtils.clamp(((m[12] / m[15] - projected) * aspect) / 2, 0, 2)
      const s = Math.sin(9.5 * distance),
        c = Math.cos(9.5 * distance)
      spine[j]
        .set(
          head.x,
          head.y + orbit.y * (c - 1) + orbit.z * s * 1.6,
          head.z + orbit.z * (c - 1) - (orbit.y * s) / 1.6,
        )
        .multiplyScalar(Math.max(0, depth / m[15]) * Math.exp(-0.94 * distance))
    }
    const width = 1 - drive * 0.66 - Math.min(0.5, (orbit.length() / m[15]) * 6)
    for (let i = 0; i < scatter.length; i++) {
      const j = i % spine.length
      const taper = 0.25 + 0.75 * Math.min(1, j / 21)
      point
        .copy(scatter[i])
        .multiplyScalar(width * taper)
        .addScaledVector(rail[j], 1 + 0.35 * drive)
        .add(spine[j])
      xyz.setXYZ(i, point.x, point.y, point.z)
    }
    xyz.needsUpdate = true
    material.color.copy(tint.beam).lerp(hot, drive)
    material.opacity = opacity * (0.9 + 0.1 * Math.sin(seconds * 1.36))
    dust(seconds, opacity, width)
    sparks(seconds, opacity, width)
  }
}
