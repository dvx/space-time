import * as T from 'three'
import { ribProfile } from './window'
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js'

RectAreaLightUniformsLib.init()

// The front wall is cut for the window. Close the other five faces
// with inward-facing panels. The desktop is the height datum.
export function enclosure(hull: T.Group, finish: T.MeshStandardMaterial, grain: T.Texture) {
  const width = 3.6
  const depth = 3.2
  const floor = -0.81
  const ceiling = 1.64
  const height = ceiling - floor
  const middle = (floor + ceiling) / 2
  function panel(w: number, h: number, x: number, y: number, z: number) {
    const face = new T.Mesh(new T.PlaneGeometry(w, h), finish)
    face.position.set(x, y, z)
    face.layers.enable(1)
    hull.add(face)
    return face
  }
  panel(width, height, 0, middle, depth).rotation.y = Math.PI
  panel(width, depth, 0, floor, depth / 2).rotation.x = -Math.PI / 2
  panel(width, depth, 0, ceiling, depth / 2).rotation.x = Math.PI / 2
  for (const side of [-1, 1]) {
    panel(depth, height, (side * width) / 2, middle, depth / 2).rotation.y = (-side * Math.PI) / 2
  }

  // The strips face the room. Give the inset a little of their spill
  // without aiming the area lights across the ribs and window frame.
  const wood = new T.MeshStandardMaterial({
    map: grain,
    color: 0xbed6e2,
    roughness: 0.68,
    emissiveMap: grain,
    emissive: 0xffdfc5,
    emissiveIntensity: 0.07,
  })
  const alloy = new T.MeshStandardMaterial({ color: 0x60718b, metalness: 0.48, roughness: 0.45 })
  const diffuser = new T.MeshBasicMaterial({ color: new T.Color(1.35, 0.79, 0.47) })
  const spill = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      varying float across;
      void main() {
        across = uv.x - 0.5;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: `
      varying float across;
      void main() {
        float d = abs(across);
        float glow = .16 * exp(-13. * d) + .15 * exp(-6. * d);
        glow *= 1. - smoothstep(.3, .5, d);
        gl_FragColor = vec4(1., .72, .5, glow);
      }
    `,
  })
  const profile = ribProfile(floor, ceiling)
  const pitch = 0.037
  const trim = 2
  const stripDepth = 0.024
  const ribs: T.Shape[] = []
  const inlays: T.Shape[] = []
  const lamps: T.Shape[] = []
  const accents = [0.25, 0.05].map((brightness) => ({ brightness, shapes: new Array<T.Shape>() }))

  for (const side of [-1, 1]) {
    // Blend each successive rib toward a plumb line. Keep the lights
    // parallel to the inlay along the entire bend.
    function edge(i: number, offset: number) {
      const straight = T.MathUtils.smoothstep(i, trim + 1, 14)
      return profile.map(
        ({ x, y }) =>
          new T.Vector2(side * (T.MathUtils.lerp(x, 0.9, straight) + i * pitch + offset), y),
      )
    }
    function shape(i: number, width: number, offset = 0) {
      return new T.Shape([...edge(i, offset - width / 2), ...edge(i, offset + width / 2).reverse()])
    }
    for (let i = 0; i < 24; i++) {
      const target = i === trim ? inlays : ribs
      target.push(shape(i, 0.024))
    }
    for (const offset of [-pitch / 2, pitch / 2]) {
      lamps.push(shape(trim, 0.006, offset))
      const halo = new T.PlaneGeometry(0.138, height, 1, profile.length - 1)
      const path = edge(trim, offset).reverse()
      const vertices = halo.attributes.position
      path.forEach(({ x, y }, i) => {
        vertices.setXYZ(2 * i, x - 0.069, y, stripDepth)
        vertices.setXYZ(2 * i + 1, x + 0.069, y, stripDepth)
      })
      hull.add(new T.Mesh(halo, spill))
    }
    // Follow the next two gaps as the ribs straighten away from the window.
    accents.forEach(({ shapes }, i) => shapes.push(shape(trim + 1.5 + i, 0.006)))
    const light = new T.RectAreaLight(0xffcd9a, 5, 0.048, height)
    light.position.set(side * 0.91, middle, stripDepth)
    light.rotation.y = Math.PI // Face into the room, flush with the diffuser.
    light.layers.enable(1)
    hull.add(light)
  }
  function install(profiles: T.Shape[], material: T.Material) {
    const strips = new T.ExtrudeGeometry(profiles, {
      depth: 0.02,
      bevelSize: 0.001,
      bevelThickness: 0.001,
      bevelSegments: 1,
    })
    hull.add(new T.Mesh(strips, material))
  }
  install(ribs, alloy)
  install(inlays, wood)
  install(lamps, diffuser)
  // Keep the warm white tint at low intensity through the room's tone mapping.
  for (const { brightness, shapes } of accents) {
    const color = new T.Color(0xffeacc).multiplyScalar(brightness)
    install(shapes, new T.MeshBasicMaterial({ color, toneMapped: false }))
  }
}
