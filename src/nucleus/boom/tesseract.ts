import * as T from 'three'
import type { TheoremId } from '@logic/theorems'
import type { DetectorGate } from '@render/detector'
import tearShader from './tear.glsl?raw'
import { pointBuffer, type Textures } from '@render/orbits'
import { emission, glow } from '@render/plasma'

interface Frame {
  dt: number
  w: number
  h: number
  hover: TheoremId | null
  gateHovered: boolean
  progress: number
}

const { smoothstep: smooth, lerp, damp } = T.MathUtils
// The four signs of a vertex are the bits of its address. Flipping one
// sign crosses an edge, even while the outer cube turns through the inner.
// Keep a star at its own corner even when only a subset has been earned.
// The two Exchanges share an edge, as do the two De Morgan Symmetries.
const address: Record<TheoremId, number> = {
  t1: 10,
  t2: 15,
  t3: 13,
  t4: 8,
  exchange: 11,
  t36: 14,
  t24: 9,
  commonReturn: 2,
  t66: 0,
  t46: 3,
  t23: 1,
  t19: 5,
  t13: 7,
  t59: 6,
  t65: 4,
}
const hinge = 12 // (-1, -1, +1, +1), reserved for the detector beam
const axes = [1, 2, 4, 8]
const edges = Array.from({ length: 16 }, (_, a) =>
  axes.filter((bit) => !(a & bit)).map((bit) => [a, a | bit]),
).flat()

// One narrow ribbon per edge. Interpolate graph distance down the ribbon
// so the light divides at each junction and meets again at the antipode.
function filaments(parent: T.Object3D) {
  const geometry = new T.BufferGeometry()
  function attribute(name: string) {
    const a = new T.BufferAttribute(new Float32Array(12 * edges.length), 3)
    geometry.setAttribute(name, a.setUsage(T.DynamicDrawUsage))
    return a
  }
  const position = attribute('position')
  const light = attribute('light')
  geometry.setIndex(
    edges.flatMap((_, i) => {
      const n = i * 4
      return [n, n + 1, n + 2, n + 2, n + 1, n + 3]
    }),
  )
  const exposure = { value: 1 }
  const material = new T.ShaderMaterial({
    ...glow,
    uniforms: { exposure },
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: `
      attribute vec3 light;
      varying vec3 trace;
      void main() {
        trace = light;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform float exposure;
      varying vec3 trace;
      void main() {
        float r = abs(trace.x);
        float d = trace.z;
        float head = exp2(-150. * d * d);
        float tail = exp2(-9. * d * d) * smoothstep(-.1, .12, d);
        float pixel = max(.001, length(vec2(dFdx(trace.x), dFdy(trace.x))));
        float core = clamp((.53 - r) / pixel + .5, 0., min(1., 1.06 / pixel));
        float halo = .13 * exp2(-.55 * r*r) + .045 * exp2(-.07 * r*r)
                   + .014 * exp2(-.018 * r*r);
        vec3 white = vec3(.86, .94, 1.);
        vec3 ice = vec3(.58, .78, 1.);
        vec3 line = white * core * (.34 + .32 * tail) + ice * halo * (.65 + .9 * tail);
        gl_FragColor = vec4((line + white * head * .34 * (core + halo * 2.2)) * trace.y * exposure, 1.);
      }`,
  })
  const mesh = new T.Mesh(geometry, material)
  mesh.frustumCulled = false
  parent.add(mesh)
  return { position, light, exposure }
}

// The detector and the wireframe share the same orbit. Only the detector
// passes through the interference shader. Leave stars and hit areas intact.
export function makeTesseract(
  fx: Textures,
  ids: readonly TheoremId[],
  gate: DetectorGate,
  eye: T.PerspectiveCamera,
) {
  // The hinge is fixed at the beam's destination. During the run the
  // luminous tear rides the moving tip until it reaches that exact point.
  const anchor = gate.end
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(eye.fov, 1, 0.03, 50)
  // Match the detector radius to the projected distance of the hinge
  // from the center. Both cameras then see this point at exactly the same pixel.
  const projection = 3.4
  const scale = (Math.sqrt(3) * projection) / (projection - 1) / anchor.length()
  const detector = new T.WebGLRenderTarget(1, 1, { colorSpace: T.SRGBColorSpace, samples: 2 })
  const size = new T.Vector2()
  const orbit = new T.Quaternion()
  let disturbance = 1
  // The beam stops moving, but the detector's clouds and virtual particles stay live.
  function capture(renderer: T.WebGLRenderer, rotation: T.Quaternion, draw: () => void) {
    renderer.getDrawingBufferSize(size)
    disturbance = Math.max(disturbance, Math.min(1, orbit.angleTo(rotation) * 17))
    orbit.copy(rotation)
    const previous = renderer.getRenderTarget()
    detector.setSize(size.x, size.y)
    renderer.setRenderTarget(detector)
    draw()
    renderer.setRenderTarget(previous)
  }
  const signal = new T.ShaderMaterial({
    uniforms: {
      eventMap: { value: detector.texture },
      aspect: { value: 1 },
      time: { value: 0 },
      tear: { value: 0 },
      amount: { value: 0 },
      aperture: { value: 0 },
      strength: { value: 1 },
      center: { value: new T.Vector2() },
      travel: { value: 0 },
      beacon: { value: 0 },
    },
    vertexShader: `
      varying vec2 screen;
      void main() {
        screen = uv;
        gl_Position = vec4(position.xy, 0., 1.);
      }`,
    fragmentShader: `
      varying vec2 screen;
      uniform sampler2D eventMap;
      uniform float aspect, time, amount, tear;

      float noise(vec2 p) {
        vec3 a = fract(p.xyx * vec3(.1031, .1030, .0973));
        a += dot(a, a.yzx + 33.33);
        return fract((a.x + a.y) * a.z);
      }

      vec3 detectorColor(vec2 uv) {
        if (amount <= 0.) return texture2D(eventMap, uv).rgb;
        float row = uv.y * 1080.;
        float tick = floor(time * 15.);
        float band = floor(row / 19.);
        float strip = floor(row / 3.);
        float phase = noise(vec2(band, 31.));
        float roll = fract(uv.y + time * .24 + .017 * phase);
        float sweep = exp2(-185. * (roll - .5) * (roll - .5));
        float burst = max(tear, sweep);
        float fault = noise(vec2(band, floor(time * 2. + phase)));
        float flicker = noise(vec2(strip, tick));
        float slice = smoothstep(.7 - .26 * burst, .98, fault) + .23 * burst;
        float shift = (fault - .82) * slice * .21 + (flicker - .5) * (.002 + .047 * slice);
        vec2 slip = vec2(shift / aspect, 0.) * amount;
        vec2 echo = vec2((.004 + .026 * slice) / aspect, .0009) * amount;

        // Thin surviving lines retain their hue. Detached bands leave cyan
        // and red afterimages on opposing sides of the original signal.
        vec3 mainRay = texture2D(eventMap, uv + slip).rgb;
        vec3 ghost = texture2D(eventMap, uv - slip * .62 - echo).rgb;
        vec3 fringe = texture2D(eventMap, uv + slip + echo * .6).rgb;
        float block = noise(vec2(floor(uv.x * 13. + phase), band + floor(time * 3. + phase)));
        float missing = smoothstep(.12, .47, .55 * block + .45 * fault);
        float line = .28 + .72 * smoothstep(.15, .8, sin(row * 2.1 + time * 3.));
        float gain = (.06 + .91 * missing) * (.54 + .46 * flicker) * line;
        float intact = .095 + .19 * sweep + .14 * slice;
        vec3 broken = mainRay * gain * intact;
        broken += ghost * vec3(.03, .61, 1.) * (.012 + .108 * slice);
        broken += fringe * vec3(1., .09, .025) * (.009 + .074 * slice);
        return mix(mainRay, .125 * broken, amount);
      }
      ${tearShader}`,
  })
  const screen = new T.Mesh(new T.PlaneGeometry(2, 2), signal)
  screen.frustumCulled = false
  screen.renderOrder = -1
  scene.add(screen)
  const shell = new T.Group()
  scene.add(shell)
  const wire = filaments(shell)
  const corners = pointBuffer(shell, 16, fx.aura, 0.46, 0xe5f2ff)
  const vertices = Array.from({ length: 16 }, () => ({
    p: new T.Vector3(),
    screen: new T.Vector3(),
    gain: 0,
    wave: 0,
  }))
  const nodes = ids.map((id) => ({
    id,
    vertex: vertices[address[id]],
    star: emission(scene, fx, 0xc5e0ff, 1),
    heat: 0,
  }))
  const motes = Array.from({ length: edges.length * 64 }, () => ({
    offset: new T.Vector3().randomDirection().multiplyScalar(0.01 + Math.random() ** 3 * 0.65),
    u: Math.random(),
    phase: Math.random() * Math.PI * 2,
    strength: 0.06 + 0.54 * Math.random() ** 3,
  }))
  const dust = pointBuffer(shell, motes.length, fx.aura, 0.145, 0xd6eaff)
  // The corner and its four incident edges sit exactly under the star.
  // Fall off with the approach so their light doesn't fill the lens.
  function setDepth(z: number) {
    const light = (1 - smooth(z, 0, 0.65)) ** 2
    signal.uniforms.strength.value = light
    wire.exposure.value = light
    for (const node of shell.children) if (node instanceof T.Points) node.material.opacity = light
    shell.visible = light > 0
  }
  // Aim the hinge at the beam, starting with an oblique view of both cubes.
  const homeRotation = new T.Quaternion().setFromEuler(new T.Euler(Math.PI / 4, 0, 0))
  const from = new T.Vector3(-1, -1, 1).normalize().applyQuaternion(homeRotation)
  const roll = new T.Quaternion().setFromAxisAngle(
    new T.Vector3(0, 0, 1),
    Math.atan2(anchor.y, anchor.x) - Math.atan2(from.y, from.x),
  )
  homeRotation.premultiply(roll)
  from.applyQuaternion(roll)
  homeRotation.premultiply(new T.Quaternion().setFromUnitVectors(from, anchor.clone().normalize()))

  // Use the hinge diagonal as the fourth axis. Rotations in the first
  // three coordinates then leave that entire diagonal fixed in 4D.
  const k = Math.SQRT1_2
  const basis = new T.Matrix4().set(
    k,
    -k,
    0,
    0,
    0,
    0,
    k,
    -k,
    0.5,
    0.5,
    0.5,
    0.5,
    -0.5,
    -0.5,
    0.5,
    0.5,
  )
  const inverseBasis = basis.clone().transpose()
  const spin = new T.Matrix4()
  const corner = new T.Vector4()
  const angles = new T.Euler(0, 0, 0, 'YXZ')
  const orientation = new T.Quaternion()
  const v = new T.Vector3()
  let unit = 1,
    time = 0
  let reveal = 0
  let heat = 0
  let pulseBeacon = 0
  let pointed: TheoremId | null = null
  let source = 0,
    pulse = 6,
    sequence = 0

  function update({ dt, w, h, hover, gateHovered, progress }: Frame) {
    unit = h / 1080
    time += dt
    reveal = progress
    const amount = smooth(reveal, 0, 1)
    const fade = smooth(reveal, 0.015, 0.83)
    signal.uniforms.amount.value = amount
    heat = damp(heat, gateHovered ? 1 : 0, 19, dt)
    pulseBeacon = damp(pulseBeacon, reveal === 0 ? 1 : 0, 7, dt)
    signal.uniforms.aperture.value = heat
    signal.uniforms.beacon.value = pulseBeacon
    signal.uniforms.aspect.value = w / h
    signal.uniforms.time.value = time
    disturbance = damp(disturbance, 0, 5, dt)
    signal.uniforms.tear.value = Math.max(disturbance, 4 * amount * (1 - amount))

    v.copy(gate.tip.position).project(eye)
    signal.uniforms.center.value.set((v.x + 1) / 2, (v.y + 1) / 2)
    signal.uniforms.travel.value = gate.progress
    setDepth(0)
    shell.visible = reveal > 0
    for (const node of nodes) node.star.body.visible = reveal > 0
    if (reveal === 0) return

    if (reveal === 1 && ids.length) {
      if ((hover && hover !== pointed) || pulse > 8) {
        source = address[hover ?? ids[sequence++ % ids.length]]
        pulse = 0
      }
      pulse += dt * 1.85
    }
    pointed = hover

    orientation.copy(orbit).invert().multiply(homeRotation)
    angles.setFromQuaternion(orbit)
    angles.set(-0.06 - angles.x * 0.49, 0.08 - Math.sin(angles.y) * 0.54, 0)
    spin.makeRotationFromEuler(angles).premultiply(inverseBasis).multiply(basis)
    for (const [i, vertex] of vertices.entries()) {
      const {
        x,
        y,
        z,
        w: q,
      } = corner
        .set(i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1, i & 8 ? 1 : -1)
        .applyMatrix4(spin)
      const p = vertex.p.set(x, y, z)
      p.applyQuaternion(orientation).multiplyScalar(projection / (projection - q))
      vertex.gain = 0.65 + 0.14 * q + 0.087 * p.z
      const diff = source ^ i
      vertex.wave = pulse - ((diff & 1) + ((diff >> 1) & 1) + ((diff >> 2) & 1) + (diff >> 3))
    }

    // Fold each free coordinate onto its neighbour toward the hinge. In
    // reverse, a point opens into a line, a plane, a cube, then a tesseract.
    if (reveal < 1) {
      for (const [j, bit] of axes.entries()) {
        const fold = 1 - smooth(reveal, j * 0.18, j * 0.18 + 0.46)
        for (const [i, vertex] of vertices.entries()) {
          if ((i ^ hinge) & bit) vertex.p.lerp(vertices[i ^ bit].p, fold)
        }
      }
    }
    for (const [i, vertex] of vertices.entries()) {
      const { p } = vertex
      corners.xyz.setXYZ(i, p.x, p.y, p.z)
      const gain = 0.34 * fade * vertex.gain * (1 + 0.45 * Math.exp(-11 * vertex.wave ** 2))
      corners.rgba.setXYZW(i, 1, 1, 1, gain)
    }
    corners.update()

    camera.aspect = w / h
    camera.updateProjectionMatrix()
    camera.projectionMatrix.elements[9] = eye.projectionMatrix.elements[9]
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    camera.position.set(0, 0, eye.position.length() * scale)
    camera.updateMatrixWorld()
    for (const { p, screen } of vertices) {
      screen.copy(p).project(camera)
      screen.x = ((1 + screen.x) * w) / 2
      screen.y = ((1 - screen.y) * h) / 2
    }

    drawEdges(fade)
    for (const node of nodes) {
      const { star, id, vertex } = node
      const active = id === hover
      node.heat = damp(node.heat, active ? 1 : 0, 14, dt)
      const breath = Math.cos(time * 2.3 + address[id])
      const size = 0.104 * smooth(reveal, 0.54, 0.98)
      star.body.visible = size > 0
      star.body.position.copy(vertex.p)
      star.body.scale.setScalar(size * (1 + 0.062 * breath + 0.47 * node.heat))
      star.glint.scale.set(9.4 + 6.2 * node.heat, 3.1, 1)
      star.glint.material.opacity = 0.64 + 0.1 * breath + 0.36 * node.heat
      star.far.material.opacity = 0.24 + 0.2 * node.heat
    }
  }

  function drawEdges(visibility: number) {
    for (const [i, [a, b]] of edges.entries()) {
      const start = vertices[a],
        end = vertices[b]
      const dx = end.screen.x - start.screen.x
      const dy = end.screen.y - start.screen.y
      const width = 0.09 / Math.max(0.01, Math.hypot(dx, dy))
      for (let j = 0; j < 4; j++) {
        const side = j % 2 ? 1 : -1
        const { p, gain, wave } = j < 2 ? start : end
        const k = i * 4 + j
        wire.position.setXYZ(k, p.x + side * dy * width, p.y + side * dx * width, p.z)
        wire.light.setXYZ(k, 16 * side, visibility * gain, wave)
      }
      for (let j = i; j < motes.length; j += edges.length) {
        const { u, offset, phase, strength } = motes[j]
        const t = phase + time * 0.63
        const along = u + 0.036 * Math.sin(t)
        v.lerpVectors(start.p, end.p, along).addScaledVector(
          offset,
          visibility * (1 + 0.18 * Math.cos(t)),
        )
        const wave = lerp(start.wave, end.wave, along)
        const light =
          0.45 * strength * (0.52 + 0.36 * Math.cos(t * 3) + 0.65 * Math.exp(-13 * wave ** 2))
        dust.xyz.setXYZ(j, v.x, v.y, v.z)
        dust.rgba.setXYZW(j, 1, 1, 1, visibility * lerp(start.gain, end.gain, along) * light)
      }
    }
    dust.update()
    wire.position.needsUpdate = wire.light.needsUpdate = true
  }

  function point(id: TheoremId | 'gate') {
    const { x, y } = vertices[id === 'gate' ? hinge : address[id]].screen
    return { x, y, r: (id === 'gate' ? 29 : 17) * unit, outlineOnly: id === 'gate' }
  }
  function hit(x: number, y: number) {
    const gate = vertices[hinge].screen
    // A rotation can bring two corners close together in projection. Give
    // the nearer center the hit, including when one of them is the gate.
    const toGate = Math.hypot(gate.x - x, gate.y - y)
    let found: TheoremId | 'gate' | null = toGate < 28 * unit ? 'gate' : null
    if (reveal < 1) return found
    let distance = Math.min(toGate, 27 * unit)
    for (const {
      id,
      vertex: { screen },
    } of nodes) {
      const d = Math.hypot(screen.x - x, screen.y - y)
      if (d < distance) {
        distance = d
        found = id
      }
    }
    return found
  }
  function dispose() {
    scene.traverse((o) => {
      if (o instanceof T.Mesh || o instanceof T.Points) o.geometry.dispose()
      if ('material' in o && o.material instanceof T.Material) o.material.dispose()
    })
    detector.dispose()
    scene.clear()
  }
  function resolve(index: number) {
    return nodes[index].star.body
  }
  return { scene, camera, capture, update, resolve, setDepth, point, hit, dispose }
}
