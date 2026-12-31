import * as T from 'three'
import { GPUComputationRenderer } from 'three/addons/misc/GPUComputationRenderer.js'

// One cell spans 2 mm above the coffee. Store air velocity (cells/s),
// steam density and the last pressure estimate in RGBA respectively.
export const columns = 96
export const rows = 112

const transport = `
  uniform sampler2D field;
  uniform float dt;
  uniform float time;
  uniform vec2 start;
  uniform vec2 end;
  void main() {
    vec2 p = gl_FragCoord.xy;
    vec4 here = texture2D(field, p / resolution);
    vec2 from = p - dt * here.xy;
    vec2 v = texture2D(field, from / resolution).xy * exp(-.84 * dt);

    // Buoyancy, with a little cross-draft over the hot surface.
    v.y += dt * 128. * here.z;
    float draft = 13. * sin(3.2 * time) + 11. * sin(5.7 * time + .13 * p.y);
    v.x += dt * (draft + 21. * sin(4.3 * time + .22 * p.x) * here.z);

    // Apply drag along the swept segment, including fast crossings.
    vec2 stroke = end - start;
    float speed = length(stroke);
    float t = clamp(dot(p - start, stroke) / max(.001, dot(stroke, stroke)), 0., 1.);
    vec2 d = p - start - t * stroke;
    float drag = exp(-dot(d,d) / 45.) * min(1., .32 * speed);
    v = mix(v, 132. * stroke / max(speed, .001), drag);
    gl_FragColor = vec4(v, here.z * (1. - .68 * drag), .86 * here.w);
  }
`

const divergence = `
  uniform sampler2D flow;
  void main() {
    vec2 uv = gl_FragCoord.xy / resolution;
    vec4 v = texture2D(flow, uv);
    vec2 dx = v.xy - textureOffset(flow, uv, ivec2(-1, 0)).xy;
    vec2 dy = v.xy - textureOffset(flow, uv, ivec2(0, -1)).xy;
    gl_FragColor = vec4(v.w, dx.x + dy.y, dx.y - dy.x, 0.);
  }
`

// Jacobi relaxation for the pressure Poisson equation. Carry the
// divergence and curl unchanged through each pass.
const relax = `
  uniform sampler2D pressure;
  void main() {
    vec2 uv = gl_FragCoord.xy / resolution;
    vec4 p = texture2D(pressure, uv);
    float sum = textureOffset(pressure, uv, ivec2(1,0)).x
              + textureOffset(pressure, uv, ivec2(-1,0)).x
              + textureOffset(pressure, uv, ivec2(0,1)).x
              + textureOffset(pressure, uv, ivec2(0,-1)).x;
    p.x = .25 * (sum - p.y);
    gl_FragColor = p;
  }
`

const project = `
  uniform sampler2D flow;
  uniform sampler2D pressure;
  uniform float dt;
  uniform float time;
  void main() {
    vec2 p = gl_FragCoord.xy;
    vec2 uv = p / resolution;
    vec3 c = texture2D(pressure, uv).xyz;
    vec3 r = textureOffset(pressure, uv, ivec2(1,0)).xyz;
    vec3 u = textureOffset(pressure, uv, ivec2(0,1)).xyz;
    vec2 v = texture2D(flow, uv).xy - (vec2(r.x, u.x) - c.x);

    // Keep little eddies from diffusing away on the coarse grid.
    float l = textureOffset(pressure, uv, ivec2(-1,0)).z;
    float btm = textureOffset(pressure, uv, ivec2(0,-1)).z;
    vec2 grad = abs(vec2(r.z, u.z)) - abs(vec2(l, btm));
    v += 6. * dt * c.z * vec2(grad.y, -grad.x) / max(.01, length(grad));
    vec2 from = p - v * dt;
    float density = texture2D(flow, from / resolution).z * exp(-.48 * dt);
    density *= smoothstep(0., 1.5, from.y);

    // Two shifting warm spots continually replenish the plume.
    float x = p.x - .5 * resolution.x;
    vec2 a = vec2(x + 5. + 3. * sin(3.1 * time), p.y - 3.);
    vec2 b = vec2(x - 6. + 2. * cos(4.7 * time), p.y - 3.);
    float heat = exp(-dot(a,a) / 9.) * (.68 + .32 * sin(5.1 * time))
               + exp(-dot(b,b) / 6.) * (.62 + .38 * cos(3.9 * time));
    density = mix(density, 1., 1. - exp(-16. * heat * dt));
    gl_FragColor = vec4(v, density, c.x);
  }
`

export function convection(renderer: T.WebGLRenderer) {
  const gpu = new GPUComputationRenderer(columns, rows, renderer)
  function target() {
    return new T.WebGLRenderTarget(columns, rows, { type: T.HalfFloatType, depthBuffer: false })
  }
  const field = target()
  const flow = target()
  const pressure = target()
  const scratch = target()
  const empty = gpu.createTexture()
  gpu.renderTexture(empty, field)
  empty.dispose()

  const start = new T.Vector2()
  const end = new T.Vector2()
  const uniforms = {
    start: { value: start },
    end: { value: end },
    dt: { value: 0 },
    time: { value: 0 },
    field: { value: field.texture },
    flow: { value: flow.texture },
    pressure: { value: pressure.texture },
  }
  const move = gpu.createShaderMaterial(transport, uniforms)
  const measure = gpu.createShaderMaterial(divergence, uniforms)
  const solve = gpu.createShaderMaterial(relax, uniforms)
  const finish = gpu.createShaderMaterial(project, uniforms)

  function step(dt: number) {
    uniforms.dt.value = Math.min(dt, 0.05)
    uniforms.time.value += uniforms.dt.value
    gpu.doRenderTarget(move, flow)
    gpu.doRenderTarget(measure, pressure)
    for (let i = 0; i < 4; i++) {
      uniforms.pressure.value = pressure.texture
      gpu.doRenderTarget(solve, scratch)
      uniforms.pressure.value = scratch.texture
      gpu.doRenderTarget(solve, pressure)
    }
    uniforms.pressure.value = pressure.texture
    gpu.doRenderTarget(finish, field)
  }

  function dispose() {
    for (const part of [move, measure, solve, finish, field, flow, pressure, scratch])
      part.dispose()
    gpu.dispose()
  }
  return { start, end, step, field: field.texture, dispose }
}
