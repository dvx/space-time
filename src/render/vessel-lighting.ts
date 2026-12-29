import * as T from 'three'

export const houseLevel = 0.14
// Leave a short motor tail after the last group of lamps changes.
export const sweepMs = 1800

export function vesselLighting(
  scene: T.Scene,
  lights: T.MeshBasicMaterial,
  spill: T.MeshBasicMaterial,
) {
  const lighting = new T.Group()
  lighting.name = 'Static lights'
  function light(x: number, y: number, z: number, color: number, power: number, reach: number) {
    const l = new T.PointLight(color, power * 0.72 * houseLevel, reach, 2)
    l.position.set(x, y, z)
    lighting.add(l)
  }
  // A little diffuse bounce makes the seams readable away from the lamps.
  const bounce = new T.HemisphereLight(0xd4e4ff, 0x8ba0bd, 0.105)
  lighting.add(bounce)
  light(0, 0.33, 4.19, 0xd7e9ff, 1.08, 5.5)
  light(-1.77, -0.83, 3.7, 0x95c8fa, 1.85, 4.5)
  light(2.6, 1.13, 2.63, 0xffe6c8, 1.74, 4.2)
  for (const sign of [-1, 1]) {
    light(sign * 3.15, 0.5, 0.38, 0xc4e3ff, 1.2, 4.5)
    light(sign * 2.45, -0.55, -2.45, 0xd5efff, 1.6, 4.2)
  }
  // Keep the narrow light bands live, even when the larger wall and its
  // reflected lighting are in the static depth cache.
  type Panel = { triangles: number[]; color: T.Color; from: T.Color; delay: number; phase: number }
  type Ring = {
    m: T.MeshBasicMaterial
    base: T.Color
    panels: Panel[]
    rgb: T.BufferAttribute
    gain: T.BufferGeometry['attributes'][string]
    to: T.Color
  }
  const bankDelay = 260,
    sectionDelay = 26,
    sections = 9
  const bands = new T.Group(),
    rings: Ring[] = [],
    sides = 126,
    turn = 2 * Math.PI
  bands.name = 'Mode lamps'
  function wireRing(mesh: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>) {
    const m = mesh.material,
      g = mesh.geometry,
      p = g.attributes.position
    const base = m.color.clone(),
      gain = g.attributes.color
    const rgb = new T.BufferAttribute(new Float32Array(3 * p.count), 3)
    rgb.setUsage(T.DynamicDrawUsage)
    g.setAttribute('color', rgb)
    m.vertexColors = true
    m.color.setScalar(1)
    // Upper and lower lamps share an azimuth, but have separate starter circuits.
    const panels = Array.from({ length: 2 * sides }, (_, i) => {
      const bank = Math.floor(i / sides),
        section = Math.floor((i % sides) / 7)
      const delay = bank * bankDelay + ((section * 5 + bank * 3) % sections) * sectionDelay
      return { triangles: [] as number[], color: base.clone(), from: base.clone(), delay, phase: 0 }
    })
    for (let i = 0; i < p.count; i += 3) {
      const x = p.getX(i) + p.getX(i + 1) + p.getX(i + 2)
      const z = p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)
      const panel = (Math.floor((Math.atan2(x, z) * sides) / turn) + sides) % sides
      panels[panel + (p.getY(i) < 0 ? sides : 0)].triangles.push(i)
    }
    rings.push({ m, base, panels, rgb, gain, to: base.clone() })
    bands.add(mesh)
  }
  // Tint the steel and its reflections, leaving particle emission unchanged.
  const houseLights = lighting.children.filter((l): l is T.Light => l instanceof T.Light)
  const intensities = houseLights.map(l => l.intensity)
  const environment = scene.environmentIntensity
  let brightness = 1
  function illuminate(level: number) {
    if (brightness === level) return
    brightness = level
    houseLights.forEach((light, i) => {
      light.intensity = intensities[i] * level
    })
    scene.environmentIntensity = environment * level
    scene.userData.exposure = (scene.userData.exposure ?? 0) + 1
  }
  const sources = [...houseLights.map(l => l.color), bounce.groundColor].map(color => ({
    color, base: color.clone(), from: color.clone(), to: color.clone(),
  }))
  let active: string | undefined
  let shift: { start: number; returning: boolean; illumination: number } | null = null
  let ignition: { elapsed: number; last: number | null } | null = null
  function power(state: 'standby' | 'start' | 'on') {
    if (ignition) {
      ignition = null
      writeLamps()
    }
    illuminate(state === 'start' ? 0 : 1)
    for (const { m } of rings) m.color.setScalar(state === 'standby' ? 0.004 : 1)
    if (state === 'start') ignition = { elapsed: 0, last: null }
  }
  function starter(ms: number) {
    // A weak strike, a brief drop, then a brighter catch that settles to normal.
    const rise = (a: number, b: number) => T.MathUtils.smoothstep(ms, a, b)
    return (
      0.004 +
      0.39 * rise(140, 192) -
      0.37 * rise(217, 279) +
      1.31 * rise(388, 470) -
      0.334 * rise(480, 810)
    )
  }
  function writeLamps() {
    for (const { panels, rgb, gain } of rings) {
      for (const { color: c, delay, triangles } of panels) {
        const power = ignition ? starter(ignition.elapsed - delay) : 1
        for (const i of triangles) {
          const k = power * (gain ? gain.getX(i) : 1)
          for (let j = i; j < i + 3; j++) rgb.setXYZ(j, k * c.r, k * c.g, k * c.b)
        }
      }
      rgb.needsUpdate = true
    }
  }
  function setMode(kind: 'normal' | 'cd' | 'complete', az = 0, still = false, track?: string) {
    const alternate = kind === 'cd'
    const next = alternate && track ? track : kind
    if (next === active) return false
    const animate = active !== undefined && !still
    active = next
    const color = alternate ? new T.Color(track) : kind === 'complete' ? new T.Color(0x6effb5) : null
    const spillColor = color?.clone().offsetHSL(0, 0.16, -0.13)
    for (const source of sources) {
      source.from.copy(source.color)
      source.to.copy(source.base)
      if (color && spillColor) {
        if (alternate) source.to.lerp(spillColor, 0.92).multiplyScalar(1.55)
        else source.to.lerp(color, 0.28)
      }
    }
    // Begin on the visible left edge, then travel around the far wall.
    // Reversing mid-sweep starts each section at its current illumination.
    const start = az - 1.16
    for (const { m, base, panels, to } of rings) {
      to.copy(base)
      if (color && spillColor) {
        if (m === lights) to.copy(color)
        else if (m === spill) to.copy(spillColor)
        else to.copy(spillColor).multiplyScalar(houseLevel * 1.35)
      }
      panels.forEach((panel, i) => {
        panel.from.copy(panel.color)
        panel.phase = T.MathUtils.euclideanModulo(((i % sides) + 0.5) / sides - start / turn, 1)
      })
    }
    shift = { start: performance.now(), returning: next === 'normal', illumination: 0 }
    if (!animate) updateMode(shift.start + sweepMs)
    return animate
  }
  function updateMode(now: number) {
    if (ignition) {
      // The first full chamber frame may wait for the steel to finish rendering.
      ignition.elapsed += (Math.min(95, now - (ignition.last ?? now)) * 1280) / sweepMs
      ignition.last = now
      // Average the lamp groups in eight steps to reuse the cached steel between changes.
      let total = 0
      for (let i = 0; i < sections; i++) {
        const ms = ignition.elapsed - i * sectionDelay
        total += starter(ms) + starter(ms - bankDelay)
      }
      illuminate(Math.round((total / (2 * sections)) * 8) / 8)
      if (ignition.elapsed >= 1280) ignition = null
      if (!shift) {
        writeLamps()
        return true
      }
    } else if (!shift) return false
    const t = T.MathUtils.clamp((now - shift.start) / sweepMs, 0, 1)
    // The walls are cached separately from the moving light bands.
    const illumination = Math.round(T.MathUtils.smoothstep(t, 0, 0.46) * 8)
    if (illumination !== shift.illumination) {
      shift.illumination = illumination
      for (const source of sources) source.color.lerpColors(source.from, source.to, illumination / 8)
      scene.userData.exposure = (scene.userData.exposure ?? 0) + 1
    }
    const front = shift.returning ? t * (1.95 - 0.77 * t) : t * (0.41 + 0.77 * t)
    for (const { m, panels, to } of rings) {
      for (const panel of panels) {
        const d = front - panel.phase
        const u = T.MathUtils.smoothstep(d, -0.018, 0.025)
        const pulse =
          T.MathUtils.smoothstep(d, -0.024, 0.009) * (1 - T.MathUtils.smoothstep(d, 0.009, 0.15))
        // The light spills farther onto the steel just as each relay closes.
        panel.color
          .lerpColors(panel.from, to, u)
          .multiplyScalar(1 + pulse * (m === spill ? 3.8 : 1.3))
      }
    }
    writeLamps()
    if (t < 1) return true
    shift = null
    return true
  }
  return { bands, lighting, wireRing, power, setMode, updateMode }
}
