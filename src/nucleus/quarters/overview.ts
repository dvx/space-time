import * as T from 'three'
import { glassDepth, glassInk } from './window'
import overviewFragment from './overview.frag.glsl?raw'

const panelSize = 0.71
const scanModes = ['地表走査', '光学追尾', 'レーダー走査', '赤外線観測', '雲追跡', '分光分析']

// The scale is printed once. Clear gaps between bands let the shader
// turn the bearings and segmented rim without moving the nameplate.
function bearingScale() {
  const sheet = document.createElement('canvas')
  sheet.width = sheet.height = 1536
  const ink = sheet.getContext('2d')!
  ink.scale(2, 2)
  ink.translate(384, 384)
  ink.strokeStyle = ink.fillStyle = 'white'
  ink.textAlign = 'center'
  ink.textBaseline = 'middle'
  function arc(r: number, from: number, to: number, width: number, opacity: number) {
    ink.globalAlpha = opacity
    ink.lineWidth = width
    ink.beginPath()
    ink.arc(0, 0, r, T.MathUtils.degToRad(from - 90), T.MathUtils.degToRad(to - 90))
    ink.stroke()
  }

  arc(286, -132, 132, 1, 0.8)
  arc(274, -132, 132, 0.75, 0.5)
  arc(233, -124, 124, 0.8, 0.5)
  arc(218, -105, -60, 2, 0.55)
  arc(218, 60, 105, 2, 0.55)
  for (let i = -65; i <= 65; i++) {
    const a = i * 2
    const major = i % 5 === 0
    arc(major ? 263 : 268, a - 0.13, a + 0.13, major ? 17 : 7, major ? 1 : 0.68)
    if (i % 15 === 0) {
      ink.save()
      ink.rotate(T.MathUtils.degToRad(a))
      ink.font = '11px Share'
      ink.fillText(String((a + 360) % 360).padStart(3, '0'), 0, -246)
      ink.restore()
    }
  }
  for (let i = 0; i < 11; i++) {
    arc(301, 26 + i * 4, 29.2 + i * 4, 11, i < 6 ? 0.8 : 0.27)
    arc(299, -96 + i * 3, -94 + i * 3, 6, 0.46)
  }
  ink.setLineDash([1.4, 5])
  arc(323, -100, 100, 2, 0.54)
  arc(254, 135, 225, 1.5, 0.52)
  ink.setLineDash([])
  arc(260, 145, 172, 1, 0.8)
  arc(260, 188, 215, 1, 0.8)
  ink.globalAlpha = 0.95
  ink.font = '600 12px Space'
  ink.fillText('KEPLER-125/B', 0, -204)
  ink.lineWidth = 0.8
  ink.strokeRect(-56, -216, 112, 24)
  const map = new T.CanvasTexture(sheet)
  map.anisotropy = 4
  return map
}

// Only the small readout needs new lettering when the dial turns.
function scanReadout() {
  const sheet = document.createElement('canvas')
  sheet.width = 360
  sheet.height = 80
  const ink = sheet.getContext('2d')!
  ink.scale(2, 2)
  ink.translate(90, 20)
  ink.textAlign = 'center'
  ink.fillStyle = 'white'
  const map = new T.CanvasTexture(sheet)
  map.anisotropy = 4
  let mode = T.MathUtils.randInt(0, scanModes.length - 1)

  function print(angle: number) {
    mode = (mode + T.MathUtils.randInt(1, scanModes.length - 1)) % scanModes.length
    const bearing = T.MathUtils.euclideanModulo(Math.round(T.MathUtils.radToDeg(angle)), 360)
    ink.clearRect(-90, -20, 180, 40)
    ink.globalAlpha = 1
    ink.font = '800 16px Shippori'
    ink.fillText(scanModes[mode], 0, -3)
    ink.globalAlpha = 0.8
    ink.font = '13px Share, Shippori'
    ink.fillText('方位 ' + String(bearing).padStart(3, '0') + '°', 0, 14)
    for (const side of [-1, 1]) ink.fillRect(side * 68 - 9, -9, 18, 1)
    map.needsUpdate = true
  }
  return { map, print }
}

export function createOverview() {
  const scale = bearingScale()
  const readout = scanReadout()
  const uniforms = {
    ink: { value: glassInk },
    scaleMap: { value: scale },
    scanMap: { value: readout.map },
    zoom: { value: 1 },
    bearing: { value: 0 },
    turn: { value: 0 },
    readout: { value: 0 },
    time: { value: 0 },
  }
  const surface = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      varying vec2 pane;
      void main() {
        pane = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: overviewFragment,
  })
  const panel = new T.Mesh(new T.PlaneGeometry(panelSize, panelSize), surface)
  panel.position.set(0.103, 0.392, glassDepth + 0.001)
  panel.renderOrder = 2
  const light = new T.PointLight(0x54caff, 0.055, 1.3)
  light.position.copy(panel.position)
  light.position.z += 0.035
  light.layers.enable(1)
  let start = 0
  let next = 0
  let heading = 0
  let turn = 0
  let zoom = 0
  const gearRatio = 0.32
  function update(time: number) {
    if (time >= next) {
      start = next === 0 ? time + 1 : time
      next = start + T.MathUtils.randFloat(6, 10)
      heading += turn
      turn = T.MathUtils.randFloat(1.1, 2.5) * (Math.random() < 0.5 ? -1 : 1)
      readout.print(gearRatio * (heading + turn))
      zoom = zoom ? 0 : T.MathUtils.randFloat(0.16, 0.18) * (Math.random() < 0.5 ? -1 : 1)
    }
    // Keep the snap independent of the quiet interval between readings.
    const age = time - start
    const ease = T.MathUtils.smootherstep
    const angle = heading + turn * ease(age, 0, 0.32)
    uniforms.turn.value = angle + 0.065 * time
    uniforms.bearing.value = gearRatio * angle
    uniforms.zoom.value = 1 + zoom * ease(age, 0, 0.1) * (1 - ease(age, 2.8, 2.9))
    uniforms.readout.value = ease(age, 0.24, 0.34) * (1 - ease(age, 3.6, 3.74))

    uniforms.time.value = time
  }

  function dispose() {
    scale.dispose()
    readout.map.dispose()
  }
  return { panel, light, update, dispose }
}
