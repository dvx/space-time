import * as T from 'three'
import interference from '../ui/interference.glsl?raw'
import type { ConsoleLayout } from './workbench'

const plateWidth = 560
const plateHeight = 90

// A fictional control loop for the drawer display. Each instruction occupies
// one four-byte slot, including the branch back to the first address.
const firmware = [
  ['10 00 A0 00', 'IN', 'R0, [BEAM.A]'],
  ['10 01 A0 04', 'IN', 'R1, [BEAM.B]'],
  ['21 00 F0 08', 'LD.V', 'V0, [FIELD + 0x08]'],
  ['21 01 F0 10', 'LD.V', 'V1, [FIELD + 0x10]'],
  ['43 00 00 01', 'DOT', 'F0, V0, V1'],
  ['32 02 00 00', 'MOV', 'R2, F0'],
  ['65 00 00 00', 'PHASE', 'R0, V0.x'],
  ['65 01 00 01', 'PHASE', 'R1, V0.y'],
  ['39 02 00 01', 'ADD', 'R2, R2, 0x01'],
  ['71 02 00 01', 'FUSE', 'R2, R0, R1'],
  ['42 03 0F FF', 'MASK', 'R3, R2, 0x0FFF'],
  ['49 03 A4 C1', 'XOR', 'R3, R3, 0xA4C1'],
  ['24 02 B0 03', 'ST', '[LATTICE + R3], R2'],
  ['0C 00 00 02', 'SYNC', 'CLK.02'],
  ['11 02 D0 00', 'OUT', '[DRAFT], R2'],
  ['80 00 7C 00', 'JMP', '0x7C00'],
]

const lineHeight = 12
const loopHeight = firmware.length * lineHeight

// Paint the whole loop once. Linear texture sampling keeps the lettering
// moving by fractions of a pixel between rows, including across the branch.
function firmwareDisplay() {
  const canvas = document.createElement('canvas')
  canvas.width = plateWidth * 2
  canvas.height = loopHeight * 2
  const ctx = canvas.getContext('2d')!
  ctx.scale(2, 2)
  const colors = getComputedStyle(document.body)
  const blue = colors.getPropertyValue('--synth').trim()
  const amber = colors.getPropertyValue('--amber').trim()
  ctx.font = '10.5px Share'
  ctx.letterSpacing = '0.5px'
  for (const [index, [bytes, opcode, operands]] of firmware.entries()) {
    const address = (0x7c00 + index * 4).toString(16).toUpperCase()
    const y = 10 + index * lineHeight
    ctx.fillStyle = opcode === 'FUSE' ? amber : blue
    ctx.globalAlpha = 0.42
    ctx.fillText('0x' + address, 130, y)
    ctx.fillText(bytes, 203, y)
    ctx.globalAlpha = 0.65
    ctx.fillText(opcode, 310, y)
    ctx.globalAlpha = 0.55
    ctx.fillText(operands, 375, y)
  }
  const ink = new T.CanvasTexture(canvas)
  ink.wrapT = T.RepeatWrapping
  ink.repeat.y = plateHeight / loopHeight
  return ink
}

// Extrude the same six sides that fill in on the Synth key.
function synthFrame() {
  const polygon = document.querySelector<SVGPolygonElement>('#synthHex')!
  const corners = Array.from(polygon.points, ({ x, y }) => new T.Vector2(x - 10, 11 - y))
  const shape = new T.Shape(corners)
  shape.holes.push(new T.Path(corners.map((p) => p.clone().multiplyScalar(0.75)).reverse()))
  const frame = new T.ExtrudeGeometry(shape, {
    depth: 2,
    bevelThickness: 0.32,
    bevelSize: 0.28,
    bevelSegments: 1,
  })
  frame.center()
  frame.scale(3, 3, 3)
  return frame
}

export function synthProjection(plane: T.PlaneGeometry) {
  const ink = firmwareDisplay()
  // Combine the type and the rotating solids before applying interference:
  // a damaged scanline should cut through the entire mark at the same height.
  const signal = new T.WebGLRenderTarget(plateWidth * 2, plateHeight * 2, { depthBuffer: false })
  const scene = new T.Scene()
  scene.background = new T.Color(0)
  const camera = new T.OrthographicCamera(-plateWidth / 2, plateWidth / 2, plateHeight / 2, -plateHeight / 2, 1, 200)
  camera.position.z = 100
  const lettering = new T.MeshBasicMaterial({ map: ink, transparent: true, depthWrite: false })
  const plate = new T.Mesh(plane, lettering)
  plate.scale.set(plateWidth, plateHeight, 1)
  scene.add(plate)
  const uniforms = {
    frame: { value: signal.texture },
    extent: { value: new T.Vector2(plateWidth, plateHeight) },
    view: { value: new T.Vector2() },
    size: { value: new T.Vector2() },
    time: { value: 0 },
    burst: { value: 0 },
    voltage: { value: 0 },
  }
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      uniform vec2 view, size;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(view + position.xy * size, 0., 1.);
      }`,
    fragmentShader: /* glsl */ `
      #include <common>
      ${interference}
      uniform sampler2D frame;
      uniform vec2 extent;
      uniform float time, burst, voltage;
      varying vec2 vUv;
      void main() {
        // The beam spreads into a line before the vertical deflection starts.
        // Compress the entire signal so the letters and the crystal fold together.
        vec2 d = abs(vUv - .5) * extent;
        float span = smoothstep(.09, .47, voltage);
        float raster = smoothstep(.41, 1., voltage);
        vec2 scale = mix(vec2(.012, .018), vec2(1.), vec2(span, raster));
        vec2 screen = .5 + (vUv - .5) / scale;
        vec2 p = vec2(screen.x, 1. - screen.y) * extent;
        Interference fault = interference(p, vUv.y, false, time, burst);
        vec2 uv = screen + vec2(fault.shift / extent.x, 0.);
        vec2 edge = vec2(fault.fringe / extent.x, 0.);
        vec3 signal = vec3(texture2D(frame, uv + edge).r, texture2D(frame, uv).g,
                           texture2D(frame, uv - edge).b);
        // Feather the text as rows cross the top and bottom of the readout.
        float fade = 1. - smoothstep(21., 33., abs(p.y - extent.y * .5));
        signal *= mix(1., fade, smoothstep(88., 120., p.x));
        float scan = .87 + .13 * cos(p.y * 2.1 + time * .7);
        float sweep = 1. - smoothstep(0., 5., abs(p.y - (fract(time * .35) * 108. - 9.)));
        // Drop the whole signal for a few receiver ticks during a surge.
        float tick = floor(time * 22.);
        float power = 1. - .13 * rand(vec2(tick, 5.)) - burst * .82 * step(.5, rand(vec2(tick, 3.)));
        vec3 light = signal * (scan + .36 * sweep + 1.4 * fault.light);
        if (voltage < 1.) {
          float reach = 2. + span * 239.;
          float beam = 1. - smoothstep(reach, reach + 6., d.x);
          float core = exp(-d.y * d.y) * beam;
          float glow = exp(-d.y * .28) * beam;
          float dotGlow = exp(-length(d) * .15) * (1. - span);
          vec3 phosphor = vec3(.76, .98, 1.) * core + vec3(.08, .62, 1.) * (.48 * glow + dotGlow);
          light = light * smoothstep(.38, .58, voltage) + phosphor * (1. - smoothstep(0., .76, raster));
          power = smoothstep(0., .1, voltage);
        }
        gl_FragColor = vec4(light, power);
      }`,
  })
  const mesh = new T.Mesh(plane, material)
  mesh.frustumCulled = false
  mesh.renderOrder = 3
  const crystal = new T.ShaderMaterial({
    uniforms: { time: uniforms.time },
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      varying vec3 face, point;
      void main() {
        point = position;
        face = normalMatrix * normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform float time;
      varying vec3 face, point;
      void main() {
        vec3 n = normalize(face);
        float glint = pow(max(0., dot(n, normalize(vec3(-.5, .7, .6)))), 5.);
        float bevel = pow(1. - abs(n.z), 2.);
        float core = 1. - smoothstep(10., 16., length(point));
        vec3 color = mix(vec3(.01, .19, .52), vec3(.13, .67, .91), abs(n.z));
        color += vec3(.8, 1., 1.) * (glint + bevel * .59);
        color += vec3(.28, .69, .88) * core * (.8 + .2 * sin(time * 3.));
        gl_FragColor = vec4(color, 1.);
      }`,
  })
  const frame = new T.Mesh(synthFrame(), crystal)
  const core = new T.Mesh(new T.IcosahedronGeometry(10), crystal)
  scene.add(frame, core)
  frame.position.set(-203, 0, 0)
  frame.scale.setScalar(0.8)
  core.scale.copy(frame.scale)
  core.position.copy(frame.position)
  let start = 0
  let nextBurst = 0
  let until = 0
  function draw(
    renderer: T.WebGLRenderer,
    layout: ConsoleLayout,
    now: number,
    boundary: number,
    shutdown: number,
  ) {
    const { width, height, unit, rim } = layout
    const bottom = boundary + rim(width / 2)
    uniforms.view.value.set(0, 1 - 2 * (bottom - (plateHeight / 2) * unit) / height)
    uniforms.size.value.set((2 * plateWidth * unit) / width, (2 * plateHeight * unit) / height)
    start ||= now
    const t = (now - start) / 1000
    // Expand in place, then follow the descending table on shutdown. A
    // quick close during warmup must never brighten the tube back to full.
    const voltage = Math.min(t / 0.36, 1 - shutdown)
    // Decreasing V moves the readout upward by one line every 720 ms.
    ink.offset.y = -(t / (0.72 * firmware.length)) % 1
    uniforms.time.value = t
    uniforms.voltage.value = voltage
    if (voltage === 1 && now >= nextBurst) {
      until = now + 240
      nextBurst = now + 1200 + Math.random() * 1400
    }
    uniforms.burst.value = voltage === 1 ? Math.max(0, (until - now) / 240) : 0
    frame.rotation.set(0.28, t * 0.68, 0.12)
    core.rotation.set(t * 0.57, -t * 1.1, 0.6)
    const previous = renderer.getRenderTarget()
    try {
      renderer.setRenderTarget(signal)
      renderer.render(scene, camera)
    } finally {
      renderer.setRenderTarget(previous)
    }
  }
  function dispose() {
    frame.geometry.dispose()
    core.geometry.dispose()
    crystal.dispose()
    lettering.dispose()
    signal.dispose()
    material.dispose()
    ink.dispose()
  }
  return { mesh, draw, dispose }
}
