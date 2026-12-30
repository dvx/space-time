import * as T from 'three'
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js'
import slitScan from 'gl-transitions/transitions/SlitScan.glsl?raw'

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
    vertexShader: `
        varying vec2 st;
        void main() {
          st = uv;
          gl_Position = vec4(position.xy, 0., 1.);
        }`,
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
