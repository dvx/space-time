import * as T from 'three'
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js'
import dotMatrix from 'gl-transitions/transitions/DotMatrix.glsl?raw'
import slitScan from 'gl-transitions/transitions/SlitScan.glsl?raw'

const vertexShader = `
  varying vec2 st;
  void main() {
    st = uv;
    gl_Position = vec4(position.xy, 0., 1.);
  }`

// DotMatrix by gre (MIT). Use the same image on both sides of DotMatrix
// so only its pixel texture changes. The map's arc controls the reveal.
export async function bootConsole(host: HTMLElement, screen: HTMLElement, signal: AbortSignal) {
  try {
    const { toCanvas } = await import('html-to-image')
    if (signal.aborted) return
    const image = await toCanvas(screen, {
      signal,
      pixelRatio: 1,
      waitForFonts: true,
      style: { opacity: '1' },
    })
    if (signal.aborted) return

    const sweep = host
      .getAnimations()
      .find(
        (animation) => animation instanceof CSSAnimation && animation.animationName === 'map-write',
      )?.effect
    if (!sweep) return
    const renderer = new T.WebGLRenderer({ alpha: true, depth: false, premultipliedAlpha: false })
    renderer.setSize(image.width, image.height, false)
    const canvas = renderer.domElement
    canvas.setAttribute('aria-hidden', 'true')
    screen.after(canvas)
    screen.style.opacity = '0'
    const texture = new T.CanvasTexture(image)
    texture.generateMipmaps = false
    texture.minFilter = T.LinearFilter
    const progress = { value: 0 }
    const material = new T.ShaderMaterial({
      uniforms: {
        progress,
        ratio: { value: image.width / image.height },
        pixelCount: { value: 135 },
        darkShade: { value: new T.Vector4(0.16, 0.06, 0, 1) },
        lightShade: { value: new T.Vector4(1, 0.64, 0.21, 1) },
        screen: { value: texture },
      },
      depthTest: false,
      depthWrite: false,
      vertexShader,
      fragmentShader: `
        varying vec2 st;
        uniform float progress, ratio;
        uniform sampler2D screen;
        vec4 getFromColor(vec2 p) { return texture2D(screen, p); }
        vec4 getToColor(vec2 p) { return texture2D(screen, p); }
        ${dotMatrix}
        void main() { gl_FragColor = transition(st); }`,
    })
    const pass = new FullScreenQuad(material)
    let frame = 0
    function finish() {
      signal.removeEventListener('abort', finish)
      cancelAnimationFrame(frame)
      screen.style.opacity = ''
      canvas.remove()
      pass.dispose()
      texture.dispose()
      material.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    }
    signal.addEventListener('abort', finish, { once: true })
    function draw() {
      const position = sweep?.getComputedTiming().progress
      if (position == null || position >= 1) return finish()
      progress.value = position
      if (position > 0) pass.render(renderer)
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
  } catch (error) {
    screen.style.opacity = ''
    if (!signal.aborted) console.warn('Console transition unavailable', error)
  }
}

// SlitScan by gre (MIT). Composite the sweep over the live planet.
export function createTransition(host: HTMLElement, planet: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({ alpha: true, depth: false })
  renderer.setSize(704, 704, false)
  const canvas = renderer.domElement
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.cssText = 'position:absolute;inset:15%;width:70%;height:70%;pointer-events:none'
  host.append(canvas)

  const field = new T.CanvasTexture(planet)
  field.minFilter = T.LinearFilter
  field.generateMipmaps = false
  const uniforms = {
    field: { value: field },
    fieldScale: { value: canvas.offsetWidth / planet.offsetWidth },
    progress: { value: 0 },
    slitGlow: { value: 0.68 },
    ribbonWidth: { value: 0.2 },
  }
  const material = new T.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader,
    fragmentShader: `
        varying vec2 st;
        const float ratio = 1.;
        uniform sampler2D field;
        uniform float progress, fieldScale;
        vec4 getFromColor(vec2 pos) {
          vec4 c = texture2D(field, (pos - .5) * fieldScale + .5);
          return vec4(c.rgb * c.a, 1.);
        }
        vec4 getToColor(vec2 pos) { return getFromColor(pos); }
        ${slitScan}
        void main() {
          vec2 p = st - .5;
          vec3 delta = transition(st).rgb - getFromColor(st).rgb;
          vec3 light = max(delta, vec3(0.)) * vec3(1., .53, .17);
          light *= (1. - smoothstep(.47, .5, length(p)));
          gl_FragColor = vec4(light, max(max(light.r, light.g), light.b));
        }`,
  })
  const pass = new FullScreenQuad(material)
  let frame = 0

  function play() {
    cancelAnimationFrame(frame)
    canvas.hidden = false
    field.needsUpdate = true
    const duration = 360
    const start = performance.now()
    function draw(now: number) {
      const t = (now - start) / duration
      if (t >= 1) {
        canvas.hidden = true
        return
      }
      uniforms.progress.value = Math.max(0, t)
      pass.render(renderer)
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
  }

  function dispose() {
    cancelAnimationFrame(frame)
    pass.dispose()
    field.dispose()
    material.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
    canvas.remove()
  }

  return { play, dispose }
}
