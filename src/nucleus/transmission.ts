import * as T from 'three'
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js'
import { RGBShiftShader } from 'three/examples/jsm/shaders/RGBShiftShader.js'

// Reuse one small WebGL surface across calls. The HTML underneath still owns
// layout, input and the live region, even while a strip of the signal tears.
function receiver() {
  const renderer = new T.WebGLRenderer({ alpha: true, depth: false })
  const canvas = renderer.domElement
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.cssText =
    'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1'
  const uniforms = {
    frame: { value: null as T.CanvasTexture | null },
    reveal: { value: null as T.DataTexture | null },
    visible: { value: 0 },
    locked: { value: false },
    extent: { value: new T.Vector2() },
    portrait: { value: 0 },
    tint: { value: new T.Color() },
    time: { value: 0 },
    burst: { value: 0 },
  }
  const quad = new FullScreenQuad(
    new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      blending: T.NoBlending,
      vertexShader: RGBShiftShader.vertexShader,
      fragmentShader: /* glsl */ `
        #include <common>
        varying vec2 vUv;
        uniform sampler2D frame, reveal;
        uniform bool locked;
        uniform vec2 extent;
        uniform float portrait, time, burst, visible;
        uniform vec3 tint;

        float letter(vec2 uv) {
          return texture2D(reveal, vec2(uv.x, 1. - uv.y)).r;
        }

        void main() {
          vec2 p = vec2(vUv.x, 1. - vUv.y) * extent;
          float tick = floor(time * 22.);
          bool face = p.x < portrait;
          float wobble = sin(.135 * p.y - 6. * time) + .28 * sin(.48 * p.y + 13. * time);
          float lane = floor(p.y / 2.5);
          float jump = 2. * rand(vec2(tick, lane)) - 1.;
          float tear = smoothstep(.78, .97, rand(vec2(lane, tick))) * (.15 + burst);
          float grit = rand(floor(p) + tick);
          float block = rand(vec2(floor(p.x / 22.), lane + tick));
          float shift = wobble * (.24 + 2.25 * burst);
          shift += jump * tear * 12.;
          float fringe = .16 + .8 * tear;
          float weight = min(.87, .18 + .45 * burst + tear * .63);
          float scan = 0.;
          // Horizontal interference runs across the receiver. Only the
          // portrait has a periodic scan pattern and moving bright sweep.
          float light = tear * (.1 + block * .25) * (.45 + grit);
          if (face) {
            float sweep = 1. - smoothstep(0., .115, abs(1. - vUv.y - (fract(time * .39) * 1.3 - .15)));
            shift = wobble * .94 + jump * (tear * 10. + sweep * 1.7);
            fringe = .5 + tear + sweep * .6;
            weight = 1.;
            scan = .44 * pow2(.5 - .5 * cos(p.y * PI2 / 3. + .28 * wobble));
            light += .075 * grit + .15 * sweep;
          }
          vec2 pixel = vec2(1. / extent.x, 0.);
          vec2 edge = pixel * fringe;
          vec2 uv = vUv + pixel * shift;
          float seam = portrait / extent.x;
          uv.x = face ? min(uv.x, seam - edge.x - pixel.x) : max(uv.x, seam + edge.x + pixel.x);
          vec4 signal = vec4(0.);

          // Sample only lettering already exposed by the native typewriter,
          // including both ends of the chromatic offset.
          if (locked && (visible < 0. || max(letter(uv), max(letter(uv-edge), letter(uv+edge))) <= visible)) {
            vec3 warped = vec3(texture2D(frame, uv + edge).r, texture2D(frame, uv).g,
                               texture2D(frame, uv - edge).b);
            signal = vec4(warped * weight, weight);
          }

          signal = mix(signal, vec4(0.,0.,0.,1.), scan);
          signal = mix(signal, vec4(tint, 1.), light);
          gl_FragColor = signal;
        }
      `,
    }),
  )
  return { renderer, canvas, quad, uniforms }
}

let channel: ReturnType<typeof receiver> | undefined

export function transmission(panel: HTMLDialogElement) {
  const { renderer, canvas, quad, uniforms } = (channel ??= receiver())
  const body = panel.querySelector<HTMLElement>('.transmission-body')!
  panel.append(canvas)
  let speaker: string | undefined
  let capture: AbortController | undefined
  let glyphs: HTMLElement[] = []
  let nextBurst = 0
  let until = 0
  let last = 0
  let animation = 0
  const start = performance.now()

  function clearFrame() {
    capture?.abort()
    capture = undefined
    uniforms.frame.value?.dispose()
    uniforms.frame.value = null
    uniforms.reveal.value?.dispose()
    uniforms.reveal.value = null
    uniforms.locked.value = false
    glyphs = []
  }

  // Map each glyph's bounds to its position in Anime's reveal order once.
  // The animation loop only needs the opacity of the next glyph.
  function mapGlyphs() {
    const bounds = body.getBoundingClientRect()
    const width = Math.ceil(bounds.width),
      height = Math.ceil(bounds.height)
    const order = new Float32Array(width * height)
    function paint(element: HTMLElement, position: number) {
      const box = element.getBoundingClientRect()
      const x0 = Math.max(0, Math.floor(box.left - bounds.left))
      const x1 = Math.min(width, Math.ceil(box.right - bounds.left))
      for (let y = Math.max(0, Math.floor(box.top - bounds.top)); y < box.bottom - bounds.top; y++)
        order.fill(position, y * width + x0, y * width + x1)
    }
    glyphs = Array.from(body.querySelectorAll<HTMLElement>('.speech [data-char]'))
    paint(body.querySelector('nav')!, Infinity)
    paint(body.querySelector('.speech')!, Infinity)
    glyphs.forEach((glyph, i) => paint(glyph, i + 1))
    const mask = new T.DataTexture(order, width, height, T.RedFormat, T.FloatType)
    mask.needsUpdate = true
    uniforms.reveal.value = mask
    uniforms.visible.value = 0
  }

  // Capture the fully composed panel once per line, never per keystroke.
  async function snapshot() {
    clearFrame()
    capture = new AbortController()
    const { signal } = capture
    try {
      const { toCanvas } = await import('html-to-image')
      if (signal.aborted) return
      const image = await toCanvas(body, {
        signal,
        pixelRatio: 1,
        backgroundColor: '#090909',
        onClone({ root }) {
          for (const glyph of root.querySelectorAll('[data-char]'))
            glyph.replaceWith(glyph.textContent ?? '')
          for (const node of root.querySelectorAll<HTMLElement>('nav, nav *')) {
            node.style.visibility = 'visible'
          }
        },
      })
      if (signal.aborted) return
      if (panel.classList.contains('speaking')) mapGlyphs()
      const texture = new T.CanvasTexture(image)
      texture.generateMipmaps = false
      texture.minFilter = T.LinearFilter
      uniforms.frame.value = texture
      uniforms.locked.value = true
    } catch (error) {
      if (!signal.aborted) console.warn('Dialogue texture unavailable', error)
    }
  }

  function settle() {
    uniforms.visible.value = -1
    glyphs = []
    // A skip can replace the letter spans while the capture is in flight.
    if (!uniforms.locked.value) void snapshot()
  }

  function measure() {
    const { width, height } = body.getBoundingClientRect()
    if (!width || !height) return
    uniforms.portrait.value = body.querySelector('.avatar')!.getBoundingClientRect().width
    const size = uniforms.extent.value
    if (size.x === width && size.y === height) return
    size.set(width, height)
    const ratio = Math.min(window.devicePixelRatio, 2)
    renderer.setSize(Math.round(width * ratio), Math.round(height * ratio), false)
    if (capture) void snapshot()
  }
  const observer = new ResizeObserver(measure)
  observer.observe(body)

  function draw(now: number) {
    animation = requestAnimationFrame(draw)
    if (now - last < 30) return
    last = now
    if (now >= nextBurst) {
      until = now + 180
      nextBurst = now + 1500 + Math.random() * 1550
    }
    const cursor = uniforms.visible
    while (glyphs[cursor.value]?.style.opacity === '1') cursor.value++
    uniforms.time.value = (now - start) / 1000
    uniforms.burst.value = Math.max(0, (until - now) / 265)
    quad.render(renderer)
  }

  function tune() {
    clearFrame()
    measure()
    const now = performance.now()
    if (speaker !== panel.dataset.speaker) {
      speaker = panel.dataset.speaker
      uniforms.tint.value
        .setStyle(getComputedStyle(panel).getPropertyValue('--accent').trim())
        .convertLinearToSRGB()
      until = now + 265
      nextBurst = now + 950 + Math.random() * 900
    }
    void snapshot()
    cancelAnimationFrame(animation)
    last = -Infinity
    draw(now)
  }

  function dispose() {
    cancelAnimationFrame(animation)
    observer.disconnect()
    clearFrame()
    canvas.remove()
  }
  return { tune, settle, dispose }
}
