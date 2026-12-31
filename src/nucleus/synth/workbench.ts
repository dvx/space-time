import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { ImprovedNoise } from 'three/examples/jsm/math/ImprovedNoise.js'
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js'
import type { Textures } from '@render/orbits'
import { magneticField, type FieldInput } from './field'
import { seamArcs } from './seams'
import { synthProjection } from './projection'

export type WorkbenchTextures = Textures & { steel?: T.Texture; steelNormal?: T.Texture }

const smooth = T.MathUtils.smoothstep
// One 1920 × 1080 reference for the DOM, the workbench and picking.
// Coordinates stay in viewport CSS pixels. Only the GPU uses devicePixelRatio.
export function consoleLayout(width: number, height: number, drafting = false) {
  const unit = Math.min(width / 1920, height / 1080)
  const deck = 62 * unit
  const pickSize = 72 * unit
  const pitch = 108 * unit
  const columns = Math.max(1, Math.floor(width / pitch))
  const drawer = (drafting ? 316 : 204) * unit
  const top = height - deck - drawer
  // The full-width ruler follows the SVG viewBox even on an ultrawide display.
  const division = (width * 90) / 1920
  // The ruler, glass and pointer share the same rounded shoulders.
  const notch = { inner: 270, outer: 420, depth: drafting ? 40 : 0 }
  function rim(x: number) {
    const distance = Math.abs(x - width / 2) / unit
    return unit * notch.depth * (1 - smooth(distance, notch.inner, notch.outer))
  }
  return {
    notch,
    rim,
    width,
    height,
    unit,
    deck,
    drawer,
    top,
    pitch,
    pickSize,
    targetSize: 148 * unit,
    division,
    columns,
    drafting,
    // Keep the light source available for the full length of a fast trail.
    bleed: 340 * unit,
    // Center the rows in the space beneath the deepest part of the ruler.
    center: top + (drawer + notch.depth * unit) / 2 - (drafting ? 0 : 12 * unit),
  }
}
export type ConsoleLayout = ReturnType<typeof consoleLayout>

export function shelfPosition(top: number, height: number, progress: number) {
  return T.MathUtils.lerp(height + 4, top, smooth(progress, 0, 1))
}

// Use the broad middle of the field as a forgiving drop zone. Exact
// particle silhouettes always win over this whole-model fallback.
export function insideField(x: number, y: number, w: number, h: number, r: number) {
  return ((x - w * 0.5) / (r * 1.16)) ** 2 + ((y - h * 0.391) / (r * 0.88)) ** 2 <= 1
}

const apothem = Math.sqrt(3) / 2
const radius = 0.981
const thickness = 0.04
const aperture = 0.68
const tileTimeMs = 6000
const formationTime = 1.9

// Cut the same face and UVs as the intact hex, without overlapping bevels.
function sector(tile: T.CircleGeometry, index: number) {
  const vertices = tile.getAttribute('position')
  const corner = (i: number) => new T.Vector2(vertices.getX(i + 1), vertices.getY(i + 1))
  const a = corner(index),
    b = corner(index + 1)
  const center = a
    .clone()
    .add(b)
    .multiplyScalar(1 / 3)
  const shape = new T.Shape([new T.Vector2(), a, b])
  const chip = new T.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false })
  const { position, uv } = chip.attributes
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, 0.5 + position.getX(i) / (2 * radius), 0.5 + position.getY(i) / (2 * radius))
  }
  chip.translate(-center.x, -center.y, -thickness / 2)
  return { center, chip }
}

export function workbench(fx: WorkbenchTextures, singularity = false) {
  const scene = new T.Scene(),
    bed = new T.Group(),
    background = new T.Color(0x000000)
  const magnet = magneticField(scene, fx)
  // Collect only the field's own emitters before adding the work surface or models.
  const emitters: T.Material[] = []
  scene.traverse((o) => {
    if (o instanceof T.Points || o instanceof T.LineSegments) emitters.push(o.material)
  })
  scene.add(bed)
  const materials = new Set<T.Material>(),
    geometry = new Set<T.BufferGeometry>()
  function stock<G extends T.BufferGeometry>(g: G) {
    geometry.add(g)
    return g
  }
  const square = stock(new T.PlaneGeometry())
  let projection: ReturnType<typeof synthProjection> | undefined
  let powered = false
  function finish(color: number, map?: T.Texture, other: T.MeshBasicMaterialParameters = {}) {
    const m = new T.MeshBasicMaterial({ color, map: map || null, ...other })
    materials.add(m)
    return m
  }
  // Phong's diffuse response divides ambient irradiance by π. Preserve the idle steel.
  const lamp = new T.PointLight(0xffffff, 0)
  bed.add(lamp, new T.AmbientLight(0xffffff, Math.PI))
  const black = new T.MeshPhongMaterial({
    color: 0x161618,
    map: fx.steel,
    normalMap: fx.steelNormal,
    normalScale: new T.Vector2(0.72, 0.72),
    specular: 0x414141,
    shininess: 26,
  })
  materials.add(black)
  const noise = new ImprovedNoise()
  function add(
    parent: T.Object3D,
    g: T.BufferGeometry,
    material: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
  ) {
    const o = new T.Mesh(g, material)
    o.position.set(x, y, z)
    o.scale.set(w, h, Math.min(w, h))
    parent.add(o)
    return o
  }
  // Keep the face at the picking plane. Separate normals give each edge its own glint.
  const inner = radius - 0.062
  const flat = new T.CircleGeometry(inner, 6)
  const bevel = new T.RingGeometry(inner, radius, 6).toNonIndexed()
  const edge = bevel.attributes.position
  for (let i = 0; i < edge.count; i++) {
    if (Math.hypot(edge.getX(i), edge.getY(i)) > (inner + radius) / 2) edge.setZ(i, -0.026)
  }
  bevel.computeVertexNormals()
  const tiles = stock(mergeGeometries([flat.toNonIndexed(), bevel]))
  const { position: vertices, uv } = tiles.attributes
  for (let i = 0; i < vertices.count; i++) {
    uv.setXY(i, 0.5 + vertices.getX(i) / (2 * radius), 0.5 + vertices.getY(i) / (2 * radius))
  }
  const backing = stock(new T.CircleGeometry(1.002, 6))
  const grout = finish(0, undefined, { depthWrite: false })
  // Black spreads from the center on entry. The chamber returns there first on exit.
  const shade = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { travel: { value: 0 }, closing: { value: 0 } },
    vertexShader: `
      varying vec2 point;
      void main() {
        point = uv - vec2(0.5, 0.609);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform float travel;
      uniform float closing;
      varying vec2 point;
      void main() {
        float edge = smoothstep(0.0, 0.63, length(point * vec2(1.22, 1.0)));
        float start = mix(0.3 * edge, 0.54 * (1.0 - edge), closing);
        gl_FragColor = vec4(0.0, 0.0, 0.0, smoothstep(start, start + 0.4, travel));
      }`,
  })
  materials.add(shade)
  const screen = add(bed, square, shade, 0, 0, 0, 1)
  screen.renderOrder = -1
  const faces = stock(tiles.clone())
  const returning = black.clone()
  materials.add(returning)
  returning.setValues({
    transparent: true,
    vertexColors: true,
    depthWrite: false,
  })
  const sectors = Array.from({ length: 6 }, (_, i) => sector(flat, i))
  for (const { chip } of sectors) stock(chip)
  const splitEdge = finish(0x363539)
  const pieces: {
    x: number
    y: number
    size: number
    flux: number
    rim: number
    side: number
    offset: number
    period: number
    seed: number
  }[] = []
  let rimTiles: T.InstancedMesh | undefined
  let seams: ReturnType<typeof seamArcs> | undefined
  let fragments: T.InstancedMesh[] = []
  const position = new T.Vector3(),
    scale = new T.Vector3(),
    spin = new T.Quaternion()
  const rotation = new T.Euler(),
    matrix = new T.Matrix4(),
    ink = new T.Color()
  let time = 0,
    last = 0,
    lastOffset = 0
  function tumble(
    now: number,
    still: boolean,
    offset: number,
    wave: number,
    perspective: number,
    closing: boolean,
  ) {
    if (!rimTiles || !seams) return
    // Keep the tile cycle independent of the faster particle motion.
    if (last && !still && wave >= 1) time += Math.min(100, now - last) / tileTimeMs
    last = now
    const colors = faces.getAttribute('color')
    let broken = 0
    for (const [i, p] of pieces.entries()) {
      const shift = p.side * offset
      if (offset || lastOffset) {
        matrix.makeScale(p.size, p.size, p.size).setPosition(p.x + shift, p.y, 0)
        rimTiles.setMatrixAt(i, matrix)
      }
      // A single wave breaks the core, then hands the edge to its slow ambient cycle.
      const front = Math.max(0, 0.54 * p.rim + 0.055 * p.seed)
      const release = T.MathUtils.clamp((wave - front) / 0.34, 0, 1)
      const core = p.rim < aperture
      const age = (time + p.offset) % p.period
      const fall = 1.9 + p.seed * 1.8
      // Inner tiles take longer to form. Leave a fully opaque interval before the sparks.
      const formedAt = formationTime * (2 - smooth(p.rim, 0.6, 1.03))
      const untilFall = p.period - fall - age
      const formed = age >= formedAt
      const phase = core ? release : formed ? release * Math.max(0, -untilFall / fall) : 0
      if (!still && !closing) {
        if (wave < 1 && (core || (formed && untilFall < 0))) {
          seams.opening(p.x + shift, p.y, p.size, p.seed, front - wave)
        } else if (!core && wave >= 1 && formed) {
          seams.breakaway(p.x + shift, p.y, p.size, p.seed, untilFall * tileTimeMs)
        }
      }
      // A dim tile is translucent all the way through to the chamber. Restore
      // the intact face over the fragments as the banks slide apart.
      const coverage = phase > 0 ? 0 : smooth(age, 0, formedAt)
      const alpha = T.MathUtils.lerp(1, coverage, smooth(release, 0, phase > 0 ? 0.32 : 1))
      colors.setXYZW(i, p.flux, p.flux, p.flux, alpha)
      if (phase === 0 || phase === 1) continue
      for (let j = 0; j < 6; j++) {
        const { center } = sectors[j]
        const seed = Math.sin(p.offset * 7 + j * 11.4)
        const f = phase * (1 + 0.33 * seed * (1 - phase))
        // All chips follow the same narrowing path at a given depth.
        const pull = f * f
        const distance = 1 - 0.89 * pull
        const turn = smooth(f, 0.26, 0.95)
        // Keep the receding chips on their own door as the banks separate.
        const z = -p.size * (thickness / 2 + 3 * f + 5 * pull)
        position.set(
          shift * (1 - z * perspective) + distance * (p.x + p.size * center.x),
          distance * (p.y + p.size * center.y),
          z,
        )
        rotation.set(turn * (3.6 + seed * 4), turn * (2 - 5 * seed), turn * seed * 4)
        spin.setFromEuler(rotation)
        // Open a gap inside each sector before the chip starts rotating.
        scale.setScalar(
          p.size * distance * (1 - 0.65 * smooth(f, 0, 0.38)) * (1 - smooth(f, 0.72, 1)),
        )
        fragments[j].setMatrixAt(broken, matrix.compose(position, spin, scale))
        const glint = Math.sin(f * Math.PI) * (1.2 + 0.7 * seed)
        fragments[j].setColorAt(broken, ink.setScalar(p.flux + glint))
      }
      broken++
    }
    if (offset || lastOffset) rimTiles.instanceMatrix.needsUpdate = true
    lastOffset = offset
    colors.needsUpdate = true
    for (const batch of fragments) {
      batch.count = broken
      batch.instanceMatrix.needsUpdate = true
      if (batch.instanceColor) batch.instanceColor.needsUpdate = true
    }
  }
  function bank(side: number, capacity: number) {
    const field = new T.InstancedMesh(tiles, black, capacity)
    const back = new T.InstancedMesh(backing, grout, capacity)
    // Keep the chamber out of the hairline gaps between the hexes in flight.
    back.renderOrder = -2
    field.count = back.count = 0
    bed.add(field, back)
    return { side, field, back }
  }
  let banks: ReturnType<typeof bank>[] = []
  let fieldSize = ''
  function clearTiles() {
    seams?.dispose()
    for (const batch of [...banks.flatMap((b) => [b.field, b.back]), rimTiles, ...fragments]) {
      if (!batch) continue
      bed.remove(batch)
      batch.dispose()
    }
    pieces.length = 0
  }
  function layTiles(w: number, h: number, r: number) {
    const id = w + ' ' + h + ' ' + r
    if (fieldSize === id) return
    clearTiles()
    fieldSize = id
    const step = r / 5,
      across = Math.ceil(w / (3 * step)) + 1,
      down = Math.ceil((0.65 * h) / (2 * apothem * step)) + 1
    const capacity = (across + 1) * (down * 2 + 1)
    banks = [bank(-1, capacity), bank(1, capacity)]
    for (let u = -across; u <= across; u++)
      for (let v = -down; v <= down; v++) {
        const x = u * 1.5 * step,
          y = (v + 0.5 * (u & 1)) * 2 * step * apothem
        const d = Math.hypot(x / (r * 1.97), y / (r * 1.21))
        const n = noise.noise((x / step) * 0.52, (y / step) * 0.52, 6)
        const rim = d + 0.19 * n
        // Alternate whole cells along the centre column so the two banks interlock.
        const { field, back, side } = banks[u < 0 || (u === 0 && v & 1) ? 0 : 1]
        matrix.makeScale(step, step, step).setPosition(x, y, 0)
        const edge = Math.hypot(x / (w * 0.55), y / (h * 0.8))
        const flux = (1 - 0.8 * smooth(edge, 0.45, 1.18)) * (1.18 + 0.26 * n)
        const size = step
        if (rim < 1.1) {
          const seed = 0.5 + 0.5 * Math.sin(96 * u + 113 * v)
          const period = 6.7 + seed * 3.4
          const offset = period * (0.5 + 0.5 * Math.cos(58 * u - 27 * v))
          pieces.push({ x, y, size, flux, rim, side, seed, period, offset })
          continue
        }
        // Only permanent tiles have opaque grout. The moving rim must open onto the live view.
        back.setMatrixAt(back.count++, matrix)
        field.setMatrixAt(field.count, matrix)
        field.setColorAt(field.count++, ink.setScalar(flux))
      }
    let colors = faces.getAttribute('color')
    if (!colors || colors.count !== pieces.length) {
      if (colors) faces.dispose()
      colors = new T.InstancedBufferAttribute(new Float32Array(pieces.length * 4), 4).setUsage(
        T.DynamicDrawUsage,
      )
      faces.setAttribute('color', colors)
    }
    rimTiles = new T.InstancedMesh(faces, returning, pieces.length)
    rimTiles.frustumCulled = false
    rimTiles.instanceMatrix.setUsage(T.DynamicDrawUsage)
    for (const [index, p] of pieces.entries()) {
      matrix.makeScale(step, step, step).setPosition(p.x, p.y, 0)
      rimTiles.setMatrixAt(index, matrix)
      colors.setXYZW(index, p.flux, p.flux, p.flux, 0)
    }
    fragments = sectors.map(({ chip }) => {
      const batch = new T.InstancedMesh(chip, [black, splitEdge], pieces.length)
      batch.frustumCulled = false
      batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
      return batch
    })
    bed.add(rimTiles, ...fragments)
    seams = seamArcs(bed, fx, pieces.length)
  }
  const surface = finish(0x060d12)
  const shelf = add(bed, square, surface, 0, 0, 3, 1)
  // Horizontal light trails change slowly along their length. Integrate
  // them on a narrow buffer, retaining the full vertical detail of the
  // filaments. The sharp particle cores are sampled separately below.
  const wake = new T.WebGLRenderTarget(1, 1, { depthBuffer: false })
  const particles = { value: null as T.Texture | null }
  const trail = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: { particles, reach: { value: 0 } },
    vertexShader: `
      varying vec2 coord;
      void main() {
        coord = uv;
        gl_Position = vec4(position.xy, 0., 1.);
      }`,
    fragmentShader: `
      uniform sampler2D particles;
      uniform float reach;
      varying vec2 coord;
      void main() {
        vec3 light = vec3(0.);
        for (int i = 0; i < 56; ++i) {
          float t = (float(i) + 0.5) / 56.;
          // Sample ahead of this pixel so the light trails behind its source.
          vec3 sampleColor = texture2D(particles, coord + vec2(reach * t, 0.)).rgb;
          light += max(sampleColor - 0.014, 0.) * (1. - t * t);
        }
        gl_FragColor = vec4(light / 56., 1.);
      }`,
  })
  const smear = new FullScreenQuad(trail)
  materials.add(trail)
  const rimProfile = `
    uniform vec3 notch;
    uniform vec2 span;
    uniform float pixel, edge;
    float rimDepth(float x) {
      return notch.z * (1. - smoothstep(notch.x, notch.y, abs(x - 0.5 * span.x)));
    }
  `
  const display = new T.ShaderMaterial({
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    depthTest: false,
    uniforms: {
      particles,
      wake: { value: wake.texture },
      notch: { value: new T.Vector3() },
      span: { value: new T.Vector2() },
      cursor: { value: new T.Vector2() },
      drag: { value: new T.Vector2() },
      origin: { value: new T.Vector2() },
      division: { value: 1 },
      pitch: { value: 1 },
      pixel: { value: 1 },
      edge: { value: 0 },
      bleed: { value: 0 },
      drive: { value: 0 },
    },
    vertexShader: `
      void main() {
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform sampler2D particles, wake;
      ${rimProfile}
      uniform vec2 cursor, drag, origin;
      uniform float drive, bleed, division, pitch;

      float grid(vec2 point, float period) {
        vec2 d = abs(mod(point + 0.5 * period, period) - 0.5 * period);
        return clamp(0.5 + pixel * (0.5 - min(d.x, d.y)), 0., 1.);
      }

      void main() {
        vec2 p = vec2(gl_FragCoord.x / pixel, edge - gl_FragCoord.y / pixel);
        float dip = rimDepth(p.x);
        if (p.y < dip) discard;
        float row = floor(p.y);
        float ink = 1. - 0.1 * step(2., mod(row, 3.));
        float power = abs(drive);
        vec2 glass = p;
        float stagger = 0.;
        // The same wave refracts the drafting lines and the light. The
        // ruler, pointer, text and edge guides are on the front of the glass.
        if (power > 0.) {
          float phase = (p.x - origin.x) * 6.2831853 / (division * 5.);
          float wave = sin(p.y * 0.077 + phase);
          float shear = fract(floor(row / 4.) * 0.61803) - 0.5;
          float scan = fract(row * 0.38197) - 0.5;
          stagger = drive * (5. * shear + 4. * scan);
          glass.x += drive * 9. * wave;
          glass.y += drive * (3.2 * sin(phase * 2. + 0.016 * p.y) + wave);
        }
        // Bend the drafting lines between the two rows without warping the
        // particle texture, which already places each model on the curve.
        vec2 cell = glass - origin - 0.5;
        float rise = notch.z - dip;
        float lower = origin.y + 0.5 * pitch;
        cell.y += rise * clamp((lower - glass.y) / (pitch + rise), 0., 1.);
        float glow = 1. - smoothstep(0., 142., distance(p, cursor));
        float ruling = grid(cell, division / 5.) * (0.043 + 0.16 * glow)
                     + grid(cell, division) * (0.094 + 0.24 * glow);
        vec3 panel = vec3(0.019, 0.048, 0.069) * ink + ruling * vec3(0.32, 0.78, 0.96) * (1. + 0.5 * power);
        float width = span.x + 2. * bleed;
        vec2 uv = vec2((glass.x + stagger + bleed) / width, 1. - glass.y / span.y);
        vec4 core = texture2D(particles, uv);
        vec3 tail = vec3(0.);
        if (power > 0.) {
          vec2 split = vec2(drive * 6. / width, 0.);
          core.r = texture2D(particles, uv + split).r;
          core.b = texture2D(particles, uv - split).b;
          tail = texture2D(wake, uv).rgb;
          tail.r = texture2D(wake, uv + split).r;
          tail.b = texture2D(wake, uv - split).b;
          tail *= power * (2.4 + 4.2 * power) * (0.9 + 0.3 * fract(row * 0.61803));
        }
        // The shared preview already contains the particle's color and glow.
        // Composite it over the glass without tinting or dimming it at rest.
        // Let light from the workspace spill just past the recessed rim.
        float spill = (1. - smoothstep(0., 32., p.y - dip)) * dip / max(1., notch.z);
        // Let the field follow a held particle across the rim. Keep the
        // palette particles and their trails in front of the field.
        float crossing = (1. - smoothstep(20., 112., distance(p, drag)))
                       * (1. - smoothstep(0., 88., p.y - dip));
        float glassAlpha = (0.88 - 0.42 * spill) * (1. - 0.85 * crossing) * (1. - core.a);
        gl_FragColor = vec4(core.rgb + panel * glassAlpha + tail * ink, core.a + glassAlpha);
      }`,
  })
  // Light the steel through its existing texture and bevel normals.
  const logoLight = new T.Vector2()
  const logoTint = singularity ? new T.Color(1, 0.055, 0.025) : new T.Color(0.06, 0.63, 1)
  black.onBeforeCompile = (shader) => {
    const { notch, span, pixel, edge } = display.uniforms
    Object.assign(shader.uniforms, {
      notch, span, pixel, edge,
      logoLight: { value: logoLight },
      logoTint: { value: logoTint },
    })
    shader.fragmentShader = `
      ${rimProfile}
      uniform vec2 logoLight;
      uniform vec3 logoTint;
    ` + shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
       vec2 point = gl_FragCoord.xy / pixel;
       if (logoLight.y > 0.) {
         vec2 delta = vec2(span.x * 0.5, logoLight.x) - point;
         // Treat the lettering as a horizontal light along the top row of steel.
         delta.x -= clamp(delta.x, -90., 90.);
         float spill = exp(-dot(delta, delta) / 9600.) * logoLight.y;
         float facing = max(0., dot(normal, normalize(vec3(delta, 55.))));
         vec3 glow = logoTint * spill * 0.75;
         reflectedLight.indirectDiffuse += diffuseColor.rgb * glow * 7. * facing;
         reflectedLight.directSpecular += glow * 0.045 * pow(facing, 8.);
       }
       if (notch.z > 0.) {
         float gap = point.y - edge + rimDepth(point.x);
         float spill = exp(-abs(gap) / 44.) * smoothstep(-12., 0., gap);
         float facing = max(0., dot(normal, vec3(0., -0.8, 0.6)));
         vec3 blue = vec3(0.07, 0.46, 1.) * spill;
         reflectedLight.indirectDiffuse += diffuseColor.rgb * blue * 10. * facing;
         reflectedLight.directSpecular += blue * 0.12 * pow(facing, 8.);
       }`,
    )
  }
  materials.add(display)
  shelf.renderOrder = 2
  const lip = add(bed, square, finish(0x272727), 0, 0, 4, 1)
  const local = new T.Vector3()
  function draw(
    renderer: T.WebGLRenderer,
    eye: T.PerspectiveCamera,
    layout: ConsoleLayout,
    r: number,
    signal: FieldInput,
    now: number,
    still: boolean,
    magnetRadius = r,
    progress = 1,
    opening = true,
    strip?: T.Texture,
    motion?: {
      speed: number
      shift: number
      cursor: { x: number; y: number }
      drag: { x: number; y: number }
    },
    dragTint?: T.Color,
  ) {
    if (projection) projection.mesh.visible = false
    if (progress === 0) return
    const { width: w, height: h } = layout
    const boundary = shelfPosition(layout.top, h, progress)
    // The receiver only powers up once the table has reached its stop.
    if (strip && opening && progress === 1) {
      powered = !still
      if (!projection) {
        projection = synthProjection(square, singularity)
        scene.add(projection.mesh)
      }
    }
    const shutdown = (1 - progress) / 0.42
    logoLight.y = 0
    if (projection && strip && shutdown < 1 && (powered || still)) {
      projection.mesh.visible = true
      const { centerY, power } = projection.draw(renderer, layout, now, shutdown)
      logoLight.set(centerY, power)
    }
    const depth = 3.25,
      unit = (2 * depth) / (h * eye.projectionMatrix.elements[5])
    bed.scale.setScalar(unit)
    bed.position.copy(local.set(0, h * 0.109 * unit, -depth).applyMatrix4(eye.matrixWorld))
    bed.quaternion.copy(eye.quaternion)
    layTiles(w, h, r)
    // Travel and breakup overlap on one reversible timeline. The break starts
    // on the moving inside edges, so closing retraces the same joint exactly.
    const offset = (1 - progress) ** 2.25 * (w / 2 + r / 5)
    // Keep the leading portion of the wave so the first cells spark before release.
    const wave = (progress - 0.22) / 0.68
    const { travel, closing } = shade.uniforms
    // Blend direction over a short distance if the operator switches mid-travel.
    closing.value =
      progress === 1 ? 1 : T.MathUtils.clamp(closing.value + (travel.value - progress) * 6, 0, 1)
    travel.value = progress
    const blackout = progress >= T.MathUtils.lerp(0.7, 0.94, closing.value)
    const glow = smooth(progress, 0.58, 0.91)
    const dt = T.MathUtils.clamp(now - last, 0, 100) / 1000
    const perspective = unit / depth
    const height = (r / 5) * 1.5
    const lightHeight = height * unit
    if (dragTint && motion) {
      const x = motion.drag.x - w / 2
      const y = h / 2 - layout.top - motion.drag.y
      // Project the pointer onto the light's plane above the work surface.
      const scale = 1 - lightHeight / depth
      lamp.position.set(x * scale, y * scale - h * 0.109, height)
      lamp.color.copy(dragTint)
      lamp.distance = 3 * lightHeight
    }
    // Inverse-square attenuation in world units, with the same peak at every resolution.
    const intensity = dragTint ? 1.35 * lightHeight ** 2 : 0
    lamp.intensity = T.MathUtils.damp(lamp.intensity, intensity, dragTint ? 30 : 14, dt)
    for (const { field, back, side } of banks) {
      field.position.x = back.position.x = side * offset
      back.visible = !blackout
    }
    tumble(now, still, offset, wave, perspective, !opening)
    if (opening && !still && progress === 1) seams?.ambient(now, w, h, r / 5)
    seams?.draw(now)
    lip.visible = !strip
    shelf.material = strip ? display : surface
    const u = display.uniforms
    const { inner, outer, depth: dip } = layout.notch
    u.notch.value.set(inner, outer, strip ? dip : 0)
    if (strip && motion) {
      const { unit, drawer, division, bleed } = layout
      u.particles.value = strip
      u.span.value.set(w / unit, drawer / unit)
      u.origin.value.set(
        (w / 2 + (motion.shift % (5 * division))) / unit,
        (layout.center - layout.top) / unit,
      )
      u.cursor.value.set(motion.cursor.x / unit, motion.cursor.y / unit)
      u.drag.value.set(motion.drag.x / unit, motion.drag.y / unit)
      u.division.value = division / unit
      u.pitch.value = layout.pitch / unit
      u.pixel.value = renderer.getPixelRatio() * unit
      u.edge.value = (h - boundary) / unit
      u.bleed.value = bleed / unit
      const speed = motion.speed / unit
      u.drive.value = Math.sign(speed) * (1 - Math.exp(-Math.max(0, Math.abs(speed) - 35) / 1120))
      if (u.drive.value) {
        const span = (w + 2 * bleed) / unit
        trail.uniforms.reach.value = T.MathUtils.clamp(speed * 0.14, -300, 300) / span
        wake.setSize(Math.ceil(span / 5), Math.ceil(drawer / unit))
        const previous = renderer.getRenderTarget()
        renderer.setRenderTarget(wake)
        smear.render(renderer)
        renderer.setRenderTarget(previous)
      }
    }
    lip.scale.x = shelf.scale.x = w + 4
    // Account for the lip and tray sitting just in front of the tiled surface.
    const top = h * 0.391 - boundary
    const correction = perspective * (h * 0.5 - boundary)
    lip.position.y = top - lip.position.z * correction
    shelf.scale.y = h - layout.top + 8
    shelf.position.y = top - shelf.position.z * correction - shelf.scale.y / 2
    magnet.visible(glow > 0)
    if (glow) {
      for (const material of emitters) material.opacity = glow
      magnet.draw(eye, w, h, magnetRadius, now, still, signal)
    }
    // Draw a black screen behind the deepest chips only while fading. A live
    // chamber already occupies the color buffer between and behind the doors.
    scene.background = blackout ? background : null
    screen.visible = !blackout
    screen.position.y = -h * 0.109
    screen.position.z = -2 * r
    const cover = 1 + (2 * r * unit) / depth
    screen.scale.set(w * cover, h * cover, 1)
    const mask = eye.layers.mask
    const autoClear = renderer.autoClear
    try {
      eye.layers.enable(1)
      renderer.autoClear = scene.background !== null
      if (!renderer.autoClear) renderer.clearDepth()
      renderer.render(scene, eye)
    } finally {
      eye.layers.mask = mask
      renderer.autoClear = autoClear
    }
  }
  function dispose() {
    projection?.dispose()
    smear.dispose()
    wake.dispose()
    magnet.dispose()
    clearTiles()
    for (const mat of materials) mat.dispose()
    for (const geo of geometry) geo.dispose()
  }
  return { scene, draw, dispose, release: magnet.release }
}
