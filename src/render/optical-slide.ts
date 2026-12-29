import * as T from 'three'
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js'
import parallaxPush from 'gl-transitions/transitions/ParallaxPush.glsl?raw'

// Allow a brief refocus after the optical-shift cue seats at about 120 ms.
const duration = 0.18
const travel = 0.32
export class SlideChange {
  constructor(
    readonly direction: -1 | 1,
    readonly from: number,
    public progress = 0,
    readonly startOffset = 0,
  ) {}

  advance(dt: number) {
    this.progress = Math.min(1, this.progress + dt / duration)
    return this.progress === 1
  }

  // Fraction of the field width, independent of the detector's orientation.
  get offset() {
    return this.direction * travel * (1 - T.MathUtils.smoothstep(this.progress, 0, 1))
  }
}

// ParallaxPush by gre (MIT). Keep its out-of-focus foreground and use the
// inspection camera for the travel, with the built-in push zoom disabled.
export function opticalSlide() {
  const field = () =>
    new T.WebGLRenderTarget(1, 1, {
      colorSpace: T.SRGBColorSpace,
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
    })
  let incoming = field()
  let outgoing = field()
  let scratch = field()
  const size = new T.Vector2()
  const uniforms = {
    fromField: { value: outgoing.texture },
    toField: { value: incoming.texture },
    shift: { value: 0 },
    defocus: { value: 0 },
    ratio: { value: 1 },
    progress: { value: 0 },
    direction: { value: new T.Vector2() },
    parallax: { value: 0 },
    width: { value: 0.38 },
    blur: { value: 1 },
    pillar: { value: new T.Vector4(0.012, 0.021, 0.034, 1) },
  }
  const pass = new FullScreenQuad(
    new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      vertexShader: `
      varying vec2 st;
      void main() {
        st = uv;
        gl_Position = vec4(position.xy, 0., 1.);
      }`,
      fragmentShader: `
      varying vec2 st;
      uniform sampler2D fromField, toField;
      uniform float progress, ratio, shift, defocus;
      // Sample the original camera coordinates. Only the divider curves.
      vec4 getFromColor(vec2 uv) {
        vec3 c = textureLod(fromField, st + vec2(shift, 0.), defocus).rgb;
        return vec4(sRGBTransferOETF(vec4(c, 1.)).rgb * (1. - smoothstep(.12, .70, progress)), 1.);
      }
      vec4 getToColor(vec2 uv) {
        vec3 c = textureLod(toField, st, defocus).rgb;
        return vec4(sRGBTransferOETF(vec4(c, 1.)).rgb * smoothstep(.30, .88, progress), 1.);
      }
      ${parallaxPush}
      void main() {
        // Bend both sides of ParallaxPush around adjacent round lens openings.
        // Work in frame heights so the radius is independent of aspect ratio.
        float t = mix(progress, smoothstep(0., 1., progress), .7);
        float center = direction.x * (t - .5) * (ratio + width + .06);
        vec2 p = (st - .5) * vec2(ratio, 1.) - vec2(center, 0.);
        float activeLens = smoothstep(0., .27, min(progress, 1. - progress));
        float radius = .515;
        float arc = (radius - sqrt(radius * radius - p.y * p.y)) * activeLens;
        float bend = arc * clamp(p.x / (.5 * width + arc), -1., 1.);
        vec4 view = transition(st - vec2(bend / ratio, 0.));

        // A narrow reflection on the glass keeps both rims legible in the dark.
        float rim = length(vec2(abs(p.x) - .5 * width - radius, p.y)) - radius;
        float light = 1. - smoothstep(.0, .042, abs(rim + .015));
        light *= activeLens * (1. - smoothstep(.54, .70, abs(p.x)));
        view.rgb += vec3(.10, .15, .19) * light * (.7 + p.y * sign(p.x) * .5);
        gl_FragColor = sRGBTransferEOTF(view);
        #include <colorspace_fragment>
      }`,
    }),
  )

  // The live camera already moved the incoming image. Preserve that offset
  // when backing up so the same divider immediately retraces its path.
  function reverse(current: SlideChange, direction: -1 | 1, from: number) {
    ;[outgoing, incoming] = [incoming, outgoing]
    uniforms.fromField.value = outgoing.texture
    uniforms.toField.value = incoming.texture
    return new SlideChange(direction, from, 1 - current.progress, current.offset)
  }

  // Save the field before releasing its 3D model. When advancing again
  // partway through a change, start from the last composite.
  function capture(
    renderer: T.WebGLRenderer,
    current: SlideChange | undefined,
    draw: (target: T.WebGLRenderTarget) => void,
  ) {
    renderer.getDrawingBufferSize(size)
    if (!current) {
      outgoing.setSize(size.x, size.y)
      draw(outgoing)
    } else if (current.progress > 0) {
      scratch.setSize(size.x, size.y)
      renderer.setRenderTarget(scratch)
      pass.render(renderer)
      ;[outgoing, scratch] = [scratch, outgoing]
    }
    renderer.setRenderTarget(null)
    uniforms.fromField.value = outgoing.texture
  }

  function draw(renderer: T.WebGLRenderer, change: SlideChange) {
    uniforms.ratio.value = incoming.width / incoming.height
    uniforms.progress.value = change.progress
    // Trilinear sampling softens both fields in motion and resolves to the
    // full-resolution particles on arrival. The fixed HUD stays sharp.
    const edge = Math.min(change.progress, 1 - change.progress)
    const radius = T.MathUtils.smoothstep(edge, 0.06, 0.46) * incoming.height * 0.009
    uniforms.defocus.value = Math.log2(1 + radius)
    uniforms.direction.value.set(-change.direction, 0)
    uniforms.shift.value = change.startOffset + change.direction * travel - change.offset
    renderer.setRenderTarget(null)
    pass.render(renderer)
  }

  function target(renderer: T.WebGLRenderer) {
    renderer.getDrawingBufferSize(size)
    incoming.setSize(size.x, size.y)
    return incoming
  }

  function release() {
    // Keep the buffers between notches, release their GPU storage on exit.
    for (const view of [incoming, outgoing, scratch]) view.setSize(1, 1)
  }

  return { capture, reverse, target, draw, release }
}
