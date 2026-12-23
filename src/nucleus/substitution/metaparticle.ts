import * as T from 'three'
import { parts } from '@logic/formula'
import { simplexNoise } from '@render/phase'
import { glow } from '@render/plasma'
import type { ParticleModel, ParticleRegion } from '@render/nucleus'

// Shape and colour identify the same slot in diagrams, lessons and the Tesseract.
export const placeholders: Record<string, { color: number; name: string }> = {
  X: { color: 0x6db6ff, name: 'Blue cube' },
  Y: { color: 0xff9454, name: 'Orange pyramid' },
  Z: { color: 0xb882ff, name: 'Purple diamond' },
}

// Follow the original pattern. A substituted compound stays editable as one
// slot, even when two different slots hold identical particles.
export function patternSlots(model: ParticleModel, pattern: string) {
  const slots: { slot: string; part: ParticleRegion; center: T.Group }[] = []
  function visit(key: string, path: string, angle: number) {
    const part = model.region(path)
    if (!part) return
    const center = part.cluster ?? part.g
    if (key in placeholders) {
      center.rotation.z = -angle
      slots.push({ slot: key, part, center })
      return
    }
    // Alternate the direction of nested Resonances to separate their orbits.
    if (key.endsWith('>') && path) {
      const turn = path.length % 2 ? -1.18 : 1.18
      center.rotation.z = turn
      angle += turn
      // Leave enough room to distinguish the innermost pair in a satellite.
      if (path === '1' && key.length > 3) center.scale.multiplyScalar(1.14)
    }
    parts(key).forEach((child, i) => visit(child, path + (key.endsWith('~') ? 's' : i), angle))
  }
  visit(pattern, '', 0)
  return slots
}

// Each strand is a short history of a moving current. Its grains have
// separate lifetimes, scatter and buoyancy, even where two currents meet.
function grains() {
  const samples = 128
  const count = 88 * samples
  const origin = new T.BufferAttribute(new Float32Array(3 * count), 3)
  const scatter = new T.BufferAttribute(new Float32Array(4 * count), 4)
  const seed = new T.Vector3()
  for (let i = 0; i < count; i++) {
    if (i % samples === 0) seed.random()
    origin.setXYZ(i, seed.x, seed.y, seed.z)
    scatter.setXYZW(i, (i % samples) / samples, Math.random(), Math.random(), Math.random())
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', origin)
  geometry.setAttribute('scatter', scatter)
  geometry.boundingSphere = new T.Sphere(new T.Vector3(), 1.9)
  return geometry
}

export function metaparticle(atom: ParticleRegion) {
  const slot = atom.key
  const root = new T.Group()
  const phase = Math.random() * 31
  const uniforms = {
    tint: { value: new T.Color(placeholders[slot].color) },
    form: { value: 'XYZ'.indexOf(slot) },
    time: { value: 0 },
    light: { value: 1 },
    height: { value: 1 },
  }
  const material = new T.ShaderMaterial({
    ...glow,
    uniforms,
    vertexShader: `
      attribute vec4 scatter;
      uniform float time, height, light, form;
      uniform vec3 tint;
      varying vec4 grain;
      ${simplexNoise}

      vec3 eddy(vec3 p) {
        return vec3(snoise(p.xy + p.z * .42), snoise(p.yz - p.x * .51), snoise(p.zx + p.y * .68));
      }

      void main() {
        float u = scatter.x;
        vec3 seed = position;
        float t = time * (.84 + .84 * seed.z) - u * (1.6 + 1.7 * seed.x);
        vec3 phase = 21. * seed + t * vec3(1.14, -1.41, 1.6);
        vec3 q = sin(phase + 1.12 * sin(.73 * phase.zxy + .52 * cos(phase.yzx)));
        // Bias the swarming volume toward a shape before turbulence carries
        // strands out of it. No grain is constrained to an edge or a face.
        vec3 p = q * .6;
        if (form == 1.) {
          float y = 1. - 2. * sqrt(.5 - .5 * q.y);
          p = vec3(.36 * q.x * (1. - y), .85 * y + .18, .36 * q.z * (1. - y));
        } else if (form == 2.) {
          p = q * abs(q) / max(.45, dot(q,q)) * vec3(.83, 1.21, .83);
        }
        float lift = smoothstep(.4, 1., sin(19. * seed.y + 2.1 * time - 1.3 * u));
        float loose = pow(scatter.z, 4.);
        vec3 flow = eddy(p * 1.48 + vec3(-.27, .43, .32) * time);
        vec3 wake = eddy(2.7 * p + .57 * flow + .24 * t);
        p += (.14 + .47 * lift * u) * flow + (.039 + .12 * loose) * wake;
        p += (.013 + .15 * loose) * sin(scatter.yzw * 41. + phase * 1.85);
        vec4 eye = modelViewMatrix * vec4(p, 1.);
        vec3 center = modelViewMatrix[3].xyz;
        eye.xy += center.xy * (eye.z - center.z) / center.z;
        float scale = max(.000001, length(modelViewMatrix[0].xyz));
        float depth = (eye.z - center.z) / scale;
        float radius = .5 * scale * height * projectionMatrix[1][1] / -eye.z;
        float glint = pow(scatter.w, 12.);
        float mist = 1. - smoothstep(0., .18, scatter.w);
        float size = (.06 + .021 * glint + .3 * mist) * radius;
        gl_PointSize = max(size, 2.);
        gl_Position = projectionMatrix * eye;
        float life = fract(.31 * t + seed.x + .09 * scatter.y);
        float fade = smoothstep(0., .22, life) * smoothstep(0., .17, 1. - life);
        float heat = smoothstep(-.68, .85, flow.x + .39 * wake.y);
        float alpha = (.08 + .47 * glint) / (1. + 13. * mist);
        alpha *= fade * (.23 + 2.78 * heat * heat) * (.85 + .4 * depth) * (1. - .55 * loose);
        // Conserve the energy of subpixel grains in diagrams.
        float energy = size / gl_PointSize;
        alpha *= energy * energy * (1. + 3. * (1. - smoothstep(2., 15., radius)));
        grain = vec4(mix(tint, vec3(1.), glint * (.09 + .28 * heat)), alpha * light);
      }`,
    fragmentShader: `
      varying vec4 grain;
      void main() {
        vec2 p = 2. * gl_PointCoord - 1.;
        gl_FragColor = vec4(grain.rgb, grain.a * exp(-4.5 * dot(p, p)));
        #include <colorspace_fragment>
      }`,
  })
  const dots = new T.Points(grains(), material)
  const viewport = new T.Vector4()
  dots.onBeforeRender = (renderer) => {
    uniforms.height.value = renderer.getCurrentViewport(viewport).w
  }
  root.add(dots)
  for (const child of atom.g.children) child.visible = false
  root.scale.setScalar(atom.r)
  root.traverse((o) => o.layers.set(1))
  atom.g.add(root)
  function animate(t: number, light = 1) {
    uniforms.time.value = t + phase
    uniforms.light.value = light
    dots.rotation.set(
      (slot === 'X' ? 0.4 : 0.16) + 0.11 * Math.sin(t * 0.7 + phase),
      -0.51 + 0.25 * Math.sin(t * 0.49 + phase),
      0.075 * Math.cos(t * 0.95 + phase),
    )
  }
  animate(0)
  function dispose() {
    root.removeFromParent()
    dots.geometry.dispose()
    material.dispose()
  }
  return { root, animate, dispose }
}
