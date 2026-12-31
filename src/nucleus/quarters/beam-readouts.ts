import * as T from 'three'
import { particleName } from '@game/particle-names'
import { particleTint } from '@render/nucleus'
import { glow } from '@render/plasma'
import { cloudChamber } from './cloud-chamber'

const inkColor = 0xd0efff

// One drawing unit is a millimetre on the pane. Keep the lettering sharp
// when the cabin camera looks across the glass at an angle.
function glassLabel(width: number, height: number) {
  const sheet = document.createElement('canvas')
  sheet.width = 2 * width
  sheet.height = 2 * height
  const ink = sheet.getContext('2d')!
  ink.scale(2, 2)
  ink.fillStyle = ink.strokeStyle = 'white'
  const map = new T.CanvasTexture(sheet)
  map.anisotropy = 4
  const material = new T.MeshBasicMaterial({ ...glow, map, color: inkColor })
  // Use the same blurred mip level as the Kepler scale. Tint just the
  // halo so the particle colors and lettering keep their distinct hues.
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
        vec4 ink = texture2D(map, vMapUv);
        float halo = .45 * textureLod(map, vMapUv, 3.5).a;
        float coverage = ink.a + halo;
        diffuseColor.rgb *= (ink.rgb * ink.a + vec3(.14, .65, 1.) * halo) / max(coverage, .0001);
        diffuseColor.a *= coverage;
      `,
    )
  }
  const label = new T.Mesh(new T.PlaneGeometry(width / 1000, height / 1000), material)
  label.renderOrder = 3
  return { label, ink, map }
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

interface Impact {
  station: number
  samples: readonly string[]
  flight: number
  soundDelay: number
  flash: (time: number) => number
  shake: (time: number) => number
}

export function collisionReport() {
  const group = new T.Group()
  group.scale.setScalar(1.0875)
  const { label, ink, map } = glassLabel(216, 160)
  label.position.y = 0.126
  const event = glassLabel(224, 224)
  event.label.position.y = -0.158
  const tracks = cloudChamber(event.ink)
  group.add(label, event.label)
  let jitterAt = 0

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

  function record({ station, samples, flight, soundDelay, flash, shake }: Impact) {
    jitterAt = T.MathUtils.randFloat(1.4, 2.6)
    tracks.expose(samples)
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

  function update(age: number, opacity: number) {
    const progress = Math.min(1, age)
    plot.map.repeat.x = plot.label.scale.x = progress
    const fade = T.MathUtils.smoothstep(age, 0.14, 0.26) * opacity
    plot.label.material.opacity = label.material.opacity = 0.91 * fade
    // Brief horizontal jitter in the exposure. Keep the measurements steady.
    const t = Math.max(0, age - jitterAt)
    event.label.position.x = 0.003 * Math.sin(84 * t) * Math.exp(-19 * t)
    if (t > 0.19) jitterAt = age + T.MathUtils.randFloat(1.2, 2.6)
    event.label.material.opacity = 0.88 * fade
    if (tracks.draw(age)) event.map.needsUpdate = true
  }
  return { group, record, update }
}
