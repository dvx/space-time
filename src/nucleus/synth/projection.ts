import * as T from 'three'
import interference from '../ui/interference.glsl?raw'
import horizon from './orbis-horizon.glsl?raw'
import type { ConsoleLayout } from './workbench'

const plateWidth = 560
const plateHeight = 90
const emblem = new T.Vector2(-86, 10)

// A fictional control loop for the drawer display. Each instruction occupies
// one four-byte slot, including the branch back to the first address.
const firmware = [
  ['10 00 A0 00', 'IN', 'R0, [BEAM.A]', 'A4C1 00FE', '11111110'],
  ['10 01 A0 04', 'IN', 'R1, [BEAM.B]', '3B08 00FD', '11111101'],
  ['21 00 F0 08', 'LD.V', 'V0, [FIELD + 0x08]', 'F017 310A', '00001010'],
  ['21 01 F0 10', 'LD.V', 'V1, [FIELD + 0x10]', 'DA74 310B', '00001011'],
  ['43 00 00 01', 'DOT', 'F0, V0, V1', 'C0DE 7140', '01000000'],
  ['32 02 00 00', 'MOV', 'R2, F0', '008F 7000', '00000000'],
  ['65 00 00 00', 'PHASE', 'R0, V0.x', '5E71 0208', '00001000'],
  ['65 01 00 01', 'PHASE', 'R1, V0.y', 'B33C 0209', '00001001'],
  ['39 02 00 01', 'ADD', 'R2, R2, 0x01', '0041 1801', '00000001'],
  ['71 02 00 01', 'FUSE', 'R2, R0, R1', 'F2A9 FF0C', '00001100'],
  ['42 03 0F FF', 'MASK', 'R3, R2, 0x0FFF', '0FFF 8003', '00000011'],
  ['49 03 A4 C1', 'XOR', 'R3, R3, 0xA4C1', 'A4C1 040F', '00001111'],
  ['24 02 B0 03', 'ST', '[LATTICE + R3], R2', 'BB32 2000', '00000000'],
  ['0C 00 00 02', 'SYNC', 'CLK.02', '7C10 0002', '00000010'],
  ['11 02 D0 00', 'OUT', '[DRAFT], R2', 'D0EA 0040', '01000000'],
  ['80 00 7C 00', 'JMP', '0x7C00', '7C00 0000', '00000000'],
]

const lineHeight = 12
const secondsPerLine = 0.72
const loopHeight = firmware.length * lineHeight

// Paint the whole loop once. Linear texture sampling keeps the lettering
// moving by fractions of a pixel between rows, including across the branch.
function firmwareDisplay(singularity: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = plateWidth * 2
  canvas.height = loopHeight * 2
  const ctx = canvas.getContext('2d')!
  ctx.scale(2, 2)
  const colors = getComputedStyle(document.body)
  const blue = colors.getPropertyValue('--synth').trim()
  const amber = colors.getPropertyValue('--amber').trim()
  const danger = colors.getPropertyValue('--danger').trim()
  ctx.font = '10.5px Share'
  ctx.letterSpacing = '0.5px'
  ctx.strokeStyle = danger
  ctx.lineWidth = 0.32
  for (const [index, [bytes, opcode, operands, bus, flags]] of firmware.entries()) {
    const address = (0x7c00 + index * 4).toString(16).toUpperCase()
    const y = 10 + index * lineHeight
    // Leave one instruction in four intact. The fault moves between data columns.
    const corrupt = singularity && index % 4 !== 1
    const failed = corrupt ? index % 3 : -1
    ctx.fillStyle = corrupt ? danger : opcode === 'FUSE' ? amber : blue
    function column(x: number, text: string, opacity: number, error = false) {
      ctx.globalAlpha = error ? 1 : corrupt ? 0.66 : opacity
      if (error) ctx.strokeText('[ERROR]', x, y)
      ctx.fillText(error ? '[ERROR]' : text, x, y)
    }
    column(20, bus, 0.42, failed === 0)
    column(105, '0x' + address, 0.42)
    column(169, bytes, 0.42, failed === 1)
    column(267, opcode, 0.65, corrupt)
    column(325, operands, 0.55)
    column(473, flags, 0.42, failed === 2)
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

function orbisDisplay(plane: T.PlaneGeometry, frame: T.Mesh, core: T.Mesh) {
  const scene = new T.Scene()
  scene.background = new T.Color(0)
  frame.position.set(emblem.x, emblem.y, 0)
  frame.scale.setScalar(0.79)
  core.position.copy(frame.position)
  core.scale.copy(frame.scale)
  scene.add(frame, core)

  const canvas = document.createElement('canvas')
  canvas.width = plateWidth * 2
  canvas.height = plateHeight * 2
  const ctx = canvas.getContext('2d')!
  ctx.scale(2, 2)
  ctx.translate(plateWidth / 2, plateHeight / 2)
  // The shoulders repeat the slope of the hexagon. Each letter has
  // a ten-unit stem and the same clear space to the next letter.
  ctx.fillStyle = '#63dcff'
  function letter(x: number, outline: string) {
    ctx.save()
    ctx.translate(x, -30)
    ctx.fill(new Path2D(outline), 'evenodd')
    ctx.restore()
  }
  letter(-56, 'M0 0H30L40 6V20L31 25L42 40H29L19 26H10V40H0Z M10 8V18H28L30 17V9L28 8Z')
  letter(-4, 'M0 0H30L39 5V16L33 20L40 24V35L31 40H0Z M10 8V16H27L29 15V9L27 8Z M10 24V32H28L30 31V25L28 24Z')
  letter(46, 'M0 0H10V40H0Z')
  letter(66, 'M40 5V12H30V10L27 8H12L10 9V14L13 16H31L40 21V35L31 40H9L0 35V28H10V30L13 32H28L30 31V26L27 24H9L0 19V5L9 0H31Z')

  const ink = new T.CanvasTexture(canvas)
  const print = new T.MeshBasicMaterial({ map: ink, transparent: true })
  const plate = new T.Mesh(plane, print)
  plate.scale.set(plateWidth, plateHeight, 1)
  scene.add(plate)
  void document.fonts.load('700 12px Space').then(() => {
    ctx.fillStyle = '#60d2ff'
    ctx.font = '700 12px Space'
    const label = 'INSTRUMENTS'
    const tracking = (212 - ctx.measureText(label).width) / (label.length - 1)
    ctx.letterSpacing = tracking + 'px'
    ctx.fillText(label, -106, 31)
    ink.needsUpdate = true
  })
  function dispose() {
    print.dispose()
    ink.dispose()
  }
  return { scene, dispose }
}

function receiver(
  plane: T.PlaneGeometry,
  texture: T.Texture,
  shared: Record<'time' | 'burst' | 'voltage' | 'pulse', T.IUniform<number>>,
  display: 'firmware' | 'orbis',
  feed?: T.Texture,
) {
  const uniforms = {
    frame: { value: texture },
    feed: { value: feed },
    emblem: { value: emblem },
    extent: { value: new T.Vector2(plateWidth, plateHeight) },
    view: { value: new T.Vector2() },
    size: { value: new T.Vector2() },
    scroll: { value: 0 },
    shutdown: { value: 0 },
    ...shared,
  }
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    // The dark center masks the steel. Outside it, zero alpha adds light as usual.
    blending: feed ? T.NormalBlending : T.AdditiveBlending,
    premultipliedAlpha: !!feed,
    vertexShader: `
      uniform vec2 view, size;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(view + position.xy * size, 0., 1.);
      }`,
    defines: { FIRMWARE: Number(display === 'firmware'), SINGULARITY: Number(!!feed) },
    fragmentShader: /* glsl */ `
      #include <common>
      ${interference}
      uniform sampler2D frame;
      uniform vec2 extent;
      uniform float time, burst, voltage, scroll, shutdown, pulse;
      varying vec2 vUv;
      vec3 readFrame(vec2 uv, vec2 edge) {
        return vec3(texture2D(frame, uv + edge).r, texture2D(frame, uv).g,
                    texture2D(frame, uv - edge).b);
      }
      #if SINGULARITY
      ${horizon}
      #endif
      void main() {
        vec2 screen = vUv;
        #if FIRMWARE
        // Only show rows that have entered through the bottom of the display.
        if (vUv.y * extent.y > scroll) discard;
        #else
        // The beam spreads into a line before the vertical deflection starts.
        // Compress the entire signal so the letters and the crystal fold together.
        vec2 d = abs(vUv - .5) * extent;
        float span = smoothstep(.09, .47, voltage);
        float raster = smoothstep(.41, 1., voltage);
        vec2 scale = mix(vec2(.012, .018), vec2(1.), vec2(span, raster));
        screen = .5 + (vUv - .5) / scale;
        #endif
        vec2 p = vec2(screen.x, 1. - screen.y) * extent;
        Interference fault = interference(p, vUv.y, false, time, burst);
        vec2 uv = screen + vec2(fault.shift / extent.x, 0.);
        vec2 edge = vec2(fault.fringe / extent.x, 0.);
        #if SINGULARITY
        float shadow;
        vec3 signal = orbisHorizon(screen, uv, edge, shadow);
        #else
        vec3 signal = readFrame(uv, edge);
        #endif
        #if FIRMWARE
        // Feather the text as rows cross the top and bottom of the readout.
        float fade = 1. - smoothstep(21., 33., abs(p.y - extent.y * .5));
        signal *= fade;
        #endif
        float scan = .87 + .13 * cos(p.y * 2.1 + time * .7);
        #if SINGULARITY
        // Separate the fast data tears from the slow warning pulse.
        float power = 1.;
        vec3 light = signal * scan;
        #else
        float sweep = 1. - smoothstep(0., 5., abs(p.y - (fract(time * .35) * 108. - 9.)));
        // Drop the whole signal for a few receiver ticks during a surge.
        float tick = floor(time * 22.);
        float power = 1. - .13 * rand(vec2(tick, 5.)) - burst * .82 * step(.5, rand(vec2(tick, 3.)));
        vec3 light = signal * (scan + .36 * sweep + 1.4 * fault.light);
        #endif
        #if FIRMWARE
        // Sweep a soft fade upward across two rows as the drawer closes.
        float edgeY = shutdown * (extent.y + 24.);
        power *= smoothstep(edgeY - 24., edgeY, vUv.y * extent.y);
        #else
        if (voltage < 1.) {
          float reach = 2. + span * 239.;
          float beam = 1. - smoothstep(reach, reach + 6., d.x);
          float core = exp(-d.y * d.y) * beam;
          float glow = exp(-d.y * .28) * beam;
          float dotGlow = exp(-length(d) * .15) * (1. - span);
          #if SINGULARITY
          vec3 phosphor = vec3(1., .3, .21) * core + vec3(1., .1, .06) * (.48 * glow + dotGlow);
          #else
          vec3 phosphor = vec3(.76, .98, 1.) * core + vec3(.08, .62, 1.) * (.48 * glow + dotGlow);
          #endif
          light = light * smoothstep(.38, .58, voltage) + phosphor * (1. - smoothstep(0., .76, raster));
          power = smoothstep(0., .1, voltage);
        }
        #endif
        #if SINGULARITY
        gl_FragColor = vec4(light * power * pulse, shadow * raster);
        #else
        gl_FragColor = vec4(light, power);
        #endif
      }`,
  })
  const mesh = new T.Mesh(plane, material)
  mesh.frustumCulled = false
  mesh.renderOrder = 3
  return { mesh, uniforms, material }
}

export function synthProjection(plane: T.PlaneGeometry, singularity: boolean) {
  const ink = firmwareDisplay(singularity)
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
  const shared = {
    time: { value: 0 },
    burst: { value: 0 },
    voltage: { value: 0 },
    pulse: { value: 1 },
  }
  const { mesh, uniforms, material } = receiver(plane, signal.texture, shared, 'firmware')
  const logo = signal.clone()
  const feed = singularity ? signal.texture : undefined
  const brand = receiver(plane, logo.texture, shared, 'orbis', feed)
  mesh.add(brand.mesh)
  const crystal = new T.ShaderMaterial({
    uniforms: { time: shared.time },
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
  frame.visible = core.visible = !singularity
  const orbis = orbisDisplay(plane, frame, core)
  let start = 0
  let nextBurst = 0
  let until = 0
  function draw(
    renderer: T.WebGLRenderer,
    layout: ConsoleLayout,
    now: number,
    shutdown: number,
  ) {
    const { width, height, unit, rim } = layout
    const bottom = layout.top + rim(width / 2)
    uniforms.view.value.set(0, 1 - 2 * (bottom - (plateHeight / 2) * unit) / height)
    uniforms.size.value.set((2 * plateWidth * unit) / width, (2 * plateHeight * unit) / height)
    brand.uniforms.view.value.set(0, 0.9)
    brand.uniforms.size.value.copy(uniforms.size.value)
    start ||= now
    const t = (now - start) / 1000
    // A quick close during warmup must never brighten the tube back to full.
    const voltage = Math.min(t / 0.36, 1 - shutdown)
    // Ease the extra opening speed down to zero as the first rows fill the plate.
    const fillTime = 0.246 // Match the first 42% of eased drawer travel on close.
    const fill = Math.min(t / fillTime, 1)
    const speed = lineHeight / secondsPerLine
    const scroll = t * speed + (plateHeight - fillTime * speed) * fill * (2 - fill)
    ink.offset.y = -(scroll / loopHeight) % 1
    uniforms.scroll.value = scroll
    uniforms.shutdown.value = shutdown
    shared.time.value = t
    shared.voltage.value = voltage
    if (singularity) shared.pulse.value = 0.79 + 0.21 * Math.cos((2 * Math.PI * t) / 3.2)
    if (voltage === 1 && now >= nextBurst) {
      until = now + 240
      nextBurst = now + 1200 + Math.random() * 1400
    }
    shared.burst.value = voltage === 1 ? Math.max(0, (until - now) / 240) : 0
    frame.rotation.set(0.28, t * 0.68, 0.12)
    core.rotation.set(t * 0.57, -t * 1.1, 0.6)
    const previous = renderer.getRenderTarget()
    try {
      renderer.setRenderTarget(logo)
      renderer.render(orbis.scene, camera)
      renderer.setRenderTarget(signal)
      renderer.render(scene, camera)
    } finally {
      renderer.setRenderTarget(previous)
    }
    return {
      centerY: (1 + brand.uniforms.view.value.y) * height / (2 * unit),
      power:
        T.MathUtils.smoothstep(voltage, 0.38, 0.95) *
        (singularity ? shared.pulse.value : 1 - 0.35 * shared.burst.value),
    }
  }
  function dispose() {
    frame.geometry.dispose()
    core.geometry.dispose()
    crystal.dispose()
    lettering.dispose()
    orbis.dispose()
    brand.material.dispose()
    logo.dispose()
    signal.dispose()
    material.dispose()
    ink.dispose()
  }
  return { mesh, draw, dispose }
}
