import * as T from 'three'
// import { particleName } from '@game/particle-names'
// import { particleTint } from '@render/nucleus'
import { glow } from '@render/plasma'
import { cloudChamber } from './cloud-chamber'
import { glassInk } from './window'

const inkColor = new T.Color()
  .setRGB(glassInk.x, glassInk.y, glassInk.z, T.SRGBColorSpace)
  .getStyle()
const glassOpacity = glassInk.w

// One drawing unit is a millimetre on the pane. Keep the lettering sharp
// when the cabin camera looks across the glass at an angle.
function glassLabel(
  width: number,
  height: number,
  geometry: T.BufferGeometry = new T.PlaneGeometry(width / 1000, height / 1000),
) {
  const sheet = document.createElement('canvas')
  sheet.width = 2 * width
  sheet.height = 2 * height
  const ink = sheet.getContext('2d')!
  ink.scale(2, 2)
  ink.fillStyle = ink.strokeStyle = inkColor
  const map = new T.CanvasTexture(sheet)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const material = new T.MeshBasicMaterial({ ...glow, map, color: inkColor })
  material.onBeforeCompile = glassGlow
  const label = new T.Mesh(geometry, material)
  label.renderOrder = 3
  return { label, ink, map }
}

function glassGlow(shader: T.WebGLProgramParametersWithUniforms) {
  // Use the same blurred mip level as the Kepler scale. Tint just the
  // halo so the particle colors and lettering keep their distinct hues.
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <map_fragment>',
    `
      vec4 ink = texture2D(map, vMapUv);
      float halo = .5 * textureLod(map, vMapUv, 3.5).a;
      float coverage = ink.a + halo;
      diffuseColor.rgb = (ink.rgb * ink.a + diffuseColor.rgb * halo) / max(coverage, .0001);
      diffuseColor.a *= coverage;
    `,
  )
}

const location = (station: number) => 'STATION ' + String(station).padStart(3, '0')

// The lettering and horizontal rule travel together. Only the line from
// the bracket corner to the rule changes length as the plate catches up.
export function stationLabel(side: number) {
  const group = new T.Group()
  group.position.set(side * 0.032, -side * 0.032, 0)
  group.visible = false
  const { label, ink, map } = glassLabel(136, 36)
  const line = new T.Mesh(
    new T.PlaneGeometry(1, 0.0012).translate(0.5, 0, 0),
    new T.MeshBasicMaterial({ ...glow, color: inkColor }),
  )
  line.renderOrder = label.renderOrder
  group.add(line, label)
  ink.translate(side < 0 ? 136 : 0, 18)
  ink.textAlign = side < 0 ? 'right' : 'left'
  const beam = side < 0 ? 'A' : 'B'
  let last = -1
  function print(station: number) {
    if (station === last) return
    last = station
    ink.clearRect(-136, -18, 272, 36)
    ink.globalAlpha = 0.75
    ink.fillRect(0, -0.5, side * 127, 1)
    ink.fillRect(side * 127 - 1.5, -1.5, 3, 3)
    ink.globalAlpha = 1
    ink.font = '600 12px Space'
    ink.fillText(location(station), side * 5, -6)
    ink.save()
    ink.translate(side * 109, -14)
    ink.transform(1, 0, -0.7, 1, 0, 0)
    for (let i = 0; i < 6; i++) ink.fillRect(-13 + i * 6, 0, 3, 8)
    ink.restore()
    ink.globalAlpha = 0.82
    ink.font = '11px Share'
    ink.fillText('BEAM ' + beam + ' / PHASE', side * 5, 13)
    ink.font = '800 12px Shippori'
    ink.fillText('追跡中', side * 91, 14)
    map.needsUpdate = true
  }

  // Hold the label steady relative to the beam between occasional shifts.
  let from = 0.024
  let to = from
  let start = 0
  let nextShift = 0
  function update(station: number, opacity: number, age: number) {
    if (!group.visible) {
      from = to = 0.024
      nextShift = age + T.MathUtils.randFloat(0.6, 2.3)
      group.visible = true
    }
    if (age >= nextShift) {
      from = to
      to = T.MathUtils.randFloat(0.012, 0.044)
      start = age
      nextShift = age + T.MathUtils.randFloat(2.2, 4.2)
    }
    const dx = side * T.MathUtils.lerp(from, to, T.MathUtils.smootherstep(age - start, 0, 0.72))
    const dy = -side * (0.021 + 0.15 * Math.abs(dx))
    line.rotation.z = Math.atan2(dy, dx)
    line.scale.x = Math.hypot(dx, dy)
    label.position.set(dx + side * 0.068, dy, 0)
    line.material.opacity = opacity * 0.75
    label.material.opacity = opacity
    print(station)
  }
  return { group, update }
}

export interface Impact {
  station: number
  samples: readonly string[]
  flight: number
  soundDelay: number
  flash: (time: number) => number
  shake: (time: number) => number
}

// Place the readout and its pointer together, once per exposure. Coordinates
// here are millimetres on the pane, with the origin at the impact.
function impactCallout(height: number, rule: number, scale: number) {
  const group = new T.Group()
  const { label, ink, map } = glassLabel(176, height)
  const offsetY = ((rule - height / 2) * scale) / 1000
  const line = new T.Mesh(
    new T.PlaneGeometry(1, 0.0007).translate(0.5, 0, 0),
    new T.MeshBasicMaterial({ ...glow, color: inkColor }),
  )
  const dot = new T.Mesh(new T.PlaneGeometry(0.0033, 0.0033), line.material)
  line.renderOrder = dot.renderOrder = label.renderOrder
  group.add(label, line, dot)
  ink.translate(8, rule)
  let direction = 1

  function place(tips: T.Vector2[], band: number) {
    const distance = (tip: T.Vector2) => (band === 0 ? -tip.x : band * tip.y)
    const outer = Math.max(...tips.map(distance))
    const threshold = Math.min(outer, Math.max(28, outer * 0.45))
    const candidates = tips.filter((tip) => distance(tip) >= threshold)
    const target = candidates[T.MathUtils.randInt(0, candidates.length - 1)]
    const rand = T.MathUtils.randFloat
    // Keep the entire middle panel within ±80 mm. The others start beyond ±94 mm.
    const halfHeight = (height * scale) / 2
    const cy =
      band === 0 ? rand(-80 + halfHeight, 80 - halfHeight) : band * (rand(94, 134) + halfHeight)
    const width = 160 * scale
    let x: number
    if (band === 0) {
      direction = -1
      x = rand(-140, -114)
    } else {
      // Allow the rule to extend either way between the frame and Kepler.
      const left = target.x + 224 - width
      const right = 116 - target.x - width
      const extendRight = right > 16 && (left < 50 || Math.random() < 0.5)
      direction = extendRight ? 1 : -1
      x = target.x + direction * rand(16, Math.min(100, extendRight ? right : left))
    }
    group.position.set(x / 1000, cy / 1000 - offsetY, 0)
    dot.position.set(target.x / 1000, target.y / 1000, 0).sub(group.position)
    line.rotation.z = Math.atan2(dot.position.y, dot.position.x)
    return target
  }

  function clear() {
    ink.clearRect(-8, -rule, 176, height)
    ink.globalAlpha = 0.7
    ink.fillRect(0, -0.5, 160, 1)
    ink.globalAlpha = 1
  }

  function show(width: number, opening: number, pointer: number) {
    group.visible = pointer > 0
    if (!group.visible) return
    // Retract the line into the track tip as the readout closes.
    line.position.copy(dot.position).multiplyScalar(1 - pointer)
    line.scale.x = dot.position.length() * pointer
    line.material.opacity = 0.8 * glassOpacity * pointer

    // Wipe from the free edge and fold vertically around the horizontal rule.
    label.visible = width > 0 && opening > 0
    map.offset.x = direction > 0 ? 0 : 1 - width
    map.repeat.x = width
    label.position.set((direction * (88 * width - 8) * scale) / 1000, offsetY * opening, 0)
    label.scale.set(scale * width, scale * opening, 1)
    label.material.opacity = glassOpacity * T.MathUtils.smoothstep(opening, 0, 0.35)
  }
  return { group, ink, map, place, clear, show }
}

// Draw the flash and hull response once per impact.
function impactScope() {
  const { group, ink, map, place, clear, show } = impactCallout(56, 6, 0.7)

  function trace(signal: (time: number) => number, color: string) {
    ink.strokeStyle = color
    ink.lineWidth = 1.4
    ink.beginPath()
    for (let x = 0; x <= 160; x++) ink.lineTo(x, 28 - 22 * signal(x / 160))
    ink.stroke()
  }

  function record(impact: Impact) {
    clear()
    ink.save()
    ink.globalAlpha = 0.2
    for (let x = 0; x <= 160; x += 16) ink.fillRect(x, 5, 0.8, 40)
    for (let y = 5; y <= 45; y += 10) ink.fillRect(0, y, 160, 0.8)
    ink.globalAlpha = 0.65
    ink.fillRect(160 * impact.soundDelay, 5, 1, 40)
    ink.globalAlpha = 1
    trace(impact.flash, '#86deff')
    trace(impact.shake, inkColor)
    ink.restore()
    map.needsUpdate = true
  }

  function update(age: number, timeLeft: number) {
    const reveal = T.MathUtils.clamp(age - 0.52, 0, 1)
    const wipe = T.MathUtils.smoothstep(timeLeft, 1.15, 1.65)
    const pointer = T.MathUtils.smoothstep(timeLeft, 1, 1.17)
    show(reveal * wipe, 1, reveal > 0 ? pointer : 0)
  }
  return { group, place, record, update }
}

// Each row summarizes one set of simulated readings.
function sampleRow(name: string, low: number, high: number) {
  const values = Array.from({ length: 12 }, () => T.MathUtils.randFloat(low, high))
  const mean = values.reduce((a, b) => a + b) / values.length
  return [name, ...[Math.min(...values), mean, Math.max(...values)].map((v) => v.toFixed(1))]
}

function impactTable() {
  const { group, ink, map, place, clear, show } = impactCallout(82, 25, 0.87)
  const heading = '粒子追跡'
  const delay = 1.52
  const headingSpeed = 19
  const tableSpeed = 36
  let code = ''
  let rows: string[][] = []
  let previous: string[][] = []
  let nextPaint = 0
  let nextSample = 0
  let changedAt = -Infinity

  function sample() {
    previous = rows
    rows = [['', 'MIN', 'AVG', 'MAX'], sampleRow('PULSE ps', 4, 80), sampleRow('FIT %', 91, 99.9)]
  }

  function record() {
    code = 'TRACE / ' + T.MathUtils.randInt(0x1000, 0xffff).toString(16).toUpperCase()
    sample()
    changedAt = -Infinity
    nextPaint = delay
    nextSample = delay + 4.25
  }

  function type(text: string, count: number, x: number, y: number) {
    if (count < 0) return
    const visible = text.slice(0, count)
    ink.fillText(visible, x, y)
    if (count < text.length) ink.fillRect(x + ink.measureText(visible).width, y - 9, 5, 10)
  }

  function print(elapsed: number, flash: number) {
    clear()
    ink.save()
    const count = Math.floor(elapsed * headingSpeed)
    ink.font = '800 15px Shippori'
    type(heading, count, 0, -6)
    ink.font = '12px Share'
    type(code, count - heading.length, 68, -6)

    let remaining = Math.floor(
      (elapsed - (heading.length + code.length) / headingSpeed) * tableSpeed,
    )
    if (remaining >= 0) {
      ink.globalAlpha = 0.24
      for (const x of [52, 88, 124]) ink.fillRect(x, 3, 0.8, 48)
      ink.fillRect(0, 17, 160, 0.8)
      ink.font = '11.5px Share'
      rows.forEach((row, i) => {
        row.forEach((text, j) => {
          const left = 52 + (j - 1) * 36
          const top = i * 17
          if (i && j && flash && previous[i][j] !== text) {
            ink.globalAlpha = flash * 0.55
            ink.fillStyle = '#68d4ff'
            ink.fillRect(left + 0.5, top + 0.5, 35, 16)
            ink.fillStyle = inkColor
          }
          ink.globalAlpha = i ? 0.95 : 0.75
          const x = j ? left + (36 - ink.measureText(text).width) / 2 : 0
          type(text, remaining, x, top + 13)
          remaining -= text.length
        })
      })
    }
    ink.restore()
    map.needsUpdate = true
    return remaining >= 0
  }

  function update(age: number, timeLeft: number) {
    const opening = T.MathUtils.smoothstep(timeLeft, 1.65, 2.1)
    const pointer = T.MathUtils.smoothstep(timeLeft, 1.5, 1.67)
    show(1, opening, age >= delay ? pointer : 0)
    if (age < nextPaint || opening < 1) return
    if (age >= nextSample) {
      sample()
      changedAt = age
      nextSample = age + T.MathUtils.randFloat(1.6, 3.4)
    }
    const flash = 1 - T.MathUtils.smoothstep(age - changedAt, 0, 0.42)
    const complete = print(age - delay, flash)
    nextPaint = complete && !flash ? nextSample : age + 1 / 30
  }
  return { group, place, record, update }
}

export function collisionReport() {
  const group = new T.Group()
  group.scale.setScalar(1.0875)
  // A hole in the mesh keeps even the blurred track glow out of the center.
  const radius = 0.017
  const event = glassLabel(224, 224, new T.RingGeometry(radius, 0.112, 96))
  const tracks = cloudChamber(event.ink)
  const marker = new T.Mesh(
    new T.RingGeometry(radius - 0.0007, radius + 0.0007, 96),
    new T.MeshBasicMaterial({ ...glow, color: inkColor }),
  )
  marker.renderOrder = 4
  const scope = impactScope()
  const table = impactTable()
  group.add(event.label, marker, scope.group, table.group)

  // Temporarily hide the collision telemetry and waveform.
  /*
  const { label, ink, map } = glassLabel(216, 160)
  label.position.y = 0.126
  group.add(label)

  const plot = glassLabel(200, 48)
  plot.label.geometry.translate(0.1, 0, 0)
  plot.label.position.set(-0.1, -0.021, 0)
  plot.label.renderOrder = 4
  label.add(plot.label)

  // Sample the same first second of light and hull vibration the room uses.
  // Reveal the traces from left to right without uploading a texture per frame.
  function trace(signal: (time: number) => number, height: number, color: string) {
    const pen = plot.ink
    pen.strokeStyle = color
    pen.lineWidth = 1.35
    pen.beginPath()
    for (let x = 0; x <= 200; x++) pen.lineTo(x, 28 - height * signal(x / 200))
    pen.stroke()
  }

  function recordPlot({ station, samples, flight, soundDelay, flash, shake }: Impact) {
    ink.clearRect(0, 0, 216, 160)
    ink.globalAlpha = 0.86
    ink.strokeRect(8, 9, 25, 25)
    ink.font = '800 20px Shippori'
    ink.fillText('衝', 10.5, 29)
    ink.globalAlpha = 1
    ink.font = '600 15px Space'
    ink.fillText('COLLISION', 42, 27)
    ink.font = '13px Share'
    ink.textAlign = 'right'
    ink.fillText(location(station), 208, 27)
    ink.textAlign = 'left'
    ink.globalAlpha = 0.6
    ink.fillRect(8, 42, 200, 1)
    ink.globalAlpha = 1
    samples.forEach((key, i) => {
      const x = 8 + i * 112
      ink.fillStyle = particleTint(key).getStyle()
      ink.fillRect(x, 52, 5, 11)
      ink.fillStyle = 'white'
      ink.fillText((i ? 'B' : 'A') + ' / ' + particleName(key).toUpperCase(), x + 11, 62)
    })
    ink.fillText('FLIGHT ' + flight.toFixed(2) + ' s', 8, 145)
    ink.textAlign = 'right'
    ink.fillText('LAG +' + Math.round(soundDelay * 1000) + ' ms', 208, 145)
    ink.textAlign = 'left'
    ink.globalAlpha = 0.19
    for (let x = 8; x <= 208; x += 20) ink.fillRect(x, 77, 0.8, 48)
    for (let y = 77; y <= 125; y += 12) ink.fillRect(8, y, 200, 0.8)
    ink.globalAlpha = 0.55
    ink.fillRect(8 + 200 * soundDelay, 77, 1, 48)
    map.needsUpdate = true

    plot.ink.clearRect(0, 0, 200, 48)
    trace(flash, 26, '#86deff')
    trace(shake, 24, 'white')
    plot.map.needsUpdate = true
  }
  */

  function record(impact: Impact, railAngle: number) {
    // Only the incoming tracks follow the rail. The text stays level on the pane.
    event.label.rotation.z = railAngle
    const tips = tracks.expose(impact.samples)
    const origin = new T.Vector2()
    for (const tip of tips) tip.rotateAround(origin, railAngle)
    // Draw two different bands (below, left, above) and two different tracks.
    const bands = [-1, 0, 1]
    const pickBand = () => bands.splice(T.MathUtils.randInt(0, bands.length - 1), 1)[0]
    const target = scope.place(tips, pickBand())
    table.place(
      tips.filter((tip) => tip !== target),
      pickBand(),
    )
    scope.record(impact)
    table.record()
    // recordPlot(impact)
  }

  function update(age: number, timeLeft: number) {
    table.update(age, timeLeft)
    scope.update(age, timeLeft)
    // Run the same exposure backwards after the callouts have withdrawn.
    const exposure = Math.min(age, timeLeft)
    event.label.material.opacity = glassOpacity * T.MathUtils.smoothstep(exposure, 0.14, 0.26)
    marker.material.opacity =
      glassOpacity *
      T.MathUtils.smoothstep(age, 0.18, 0.27) *
      T.MathUtils.smoothstep(timeLeft, 0, 0.28)
    if (tracks.draw(exposure)) event.map.needsUpdate = true
  }
  return { group, record, update }
}
