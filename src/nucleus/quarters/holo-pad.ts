import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { glow } from '@render/plasma'

// A pair of peaks rises above the glass. The contours live on a mesh
// so they overlap and shift with the observer's view across the desk.
function signal() {
  const surface = new T.PlaneGeometry(0.166, 0.096, 80, 48).rotateX(-Math.PI / 2)
  const { position, uv } = surface.attributes
  for (let i = 0; i < position.count; i++) {
    const x = uv.getX(i) - 0.5
    const z = uv.getY(i) - 0.5
    const peak = Math.exp(-68 * (x + 0.1) ** 2 - 22 * (z - 0.05) ** 2)
    const echo = Math.exp(-94 * (x - 0.16) ** 2 - 36 * (z + 0.09) ** 2)
    position.setY(i, 0.036 * peak + 0.019 * echo)
  }
  const material = new T.ShaderMaterial({
    ...glow,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: `
      varying vec2 grid;
      varying float height;
      void main() {
        grid = uv * vec2(32., 18.);
        height = position.y / .036;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: `
      varying vec2 grid;
      varying float height;
      void main() {
        vec2 d = abs(fract(grid + .5) - .5) / fwidth(grid);
        float edge = min(d.x, d.y);
        float line = 1. - smoothstep(0., 1., edge);
        float halo = exp(-1.4 * edge);
        vec3 tint = mix(vec3(.1, .55, 1.), vec3(.68, 1., 1.), height);
        gl_FragColor = vec4(tint, .07 * height + (.72 * line + .13 * halo) * (.28 + .52 * height));
      }
    `,
  })
  const trace = new T.Mesh(surface, material)
  trace.position.y = 0.014
  return trace
}

export function holoPad(satin: T.MeshStandardMaterial, rubber: T.Material) {
  const pad = new T.Group()
  function layer(w: number, d: number, h: number, y: number, finish: T.Material) {
    const mesh = new T.Mesh(new RoundedBoxGeometry(w, 0.026, d, 3, 0.011), finish)
    mesh.scale.y = h / 0.026
    mesh.position.y = y
    pad.add(mesh)
  }
  const rim = satin.clone()
  rim.color.setHex(0x566680)
  const glass = new T.MeshStandardMaterial({
    color: 0x07132b,
    roughness: 0.24,
    metalness: 0.45,
    emissive: 0x062949,
  })
  const strip = new T.MeshBasicMaterial({ color: 0x63d3ff, toneMapped: false })
  layer(0.217, 0.141, 0.005, 0.0025, rubber)
  layer(0.224, 0.148, 0.006, 0.007, rim)
  layer(0.219, 0.143, 0.002, 0.01, rubber)
  layer(0.205, 0.128, 0.001, 0.011, strip)
  layer(0.203, 0.126, 0.002, 0.012, glass)
  const light = new T.RectAreaLight(0x45beff, 5, 0.22, 0.14)
  light.rotation.x = -Math.PI / 2
  light.position.y = 0.014
  pad.add(signal(), light)
  return pad
}
