import * as T from 'three'
import { mist } from './plasma'

// Positions are measured in collar stations and speed in stations per second.
interface Beam {
  start: number
  direction: 1 | -1
  speed: number
  color: T.ColorRepresentation
}

interface Pipe {
  radius: number
  z: number
  tiles: number
  width: number
}

type FlareVisibility = (source: T.Vector3) => number

export function createBeamLights(
  track: T.Group,
  camera: T.PerspectiveCamera,
  count: number,
  atmosphereRadius: number,
  bands: T.Texture,
  pipes: Pipe[],
) {
  const motion = [new T.Vector2(), new T.Vector2()]
  const colors = [new T.Color(0), new T.Color(0)]
  const shader = `
    uniform vec2 beamMotion[2];
    uniform vec3 beamColor[2];

    // Positive distances trail the crest, including across the UV seam.
    float wake(float station, vec2 beam) {
      const float count = ${count.toFixed(1)};
      return mod((beam.x - station) * beam.y + count * 0.5, count) - count * 0.5;
    }
    vec3 beamAt(float station) {
      vec3 light = vec3(0.0);
      for (int i = 0; i < 2; i++) {
        float d = wake(station, beamMotion[i]);
        light += beamColor[i] * smoothstep(-0.68, 0.0, d) * (1.0 - smoothstep(0.0, 4.8, d));
      }
      return light;
    }
  `
  function shade(material: T.WebGLProgramParametersWithUniforms) {
    material.uniforms.beamMotion = { value: motion }
    material.uniforms.beamColor = { value: colors }
    material.fragmentShader = shader + material.fragmentShader
  }

  // Lens streaks can cross the rail but disappear behind Kepler's limb.
  const sight = new T.Line3(camera.position)
  const origin = new T.Vector3()
  const limb = new T.Vector3()

  function pipeFlares({ radius, z, tiles, width }: Pipe) {
    const streaks = [0, 1].map(() => {
      const streak = mist(track, bands, 0xffffff, 1, 0)
      streak.material.sizeAttenuation = false
      streak.material.depthTest = false
      streak.material.onBeforeCompile = (shader) => {
        // The red channel carries the tintable bands, green the white-hot core.
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <map_fragment>',
          `
          vec4 bands = texture2D(map, vMapUv);
          diffuseColor.rgb = mix(diffuse * bands.r, vec3(1.0), bands.g);
          diffuseColor.a *= bands.a;
        `,
        )
      }
      streak.frustumCulled = false
      streak.renderOrder = 2
      return streak
    })
    // Crossfade the nearest painted notches so the light stays on the pipe
    // even when the flyover camera resolves the gaps between them.
    const notchCenter = 0.52
    return (station: number, color: T.Color, strength: number, size: number) => {
      const peak = (station * tiles) / count - notchCenter
      const first = Math.floor(peak)
      const blend = T.MathUtils.smoothstep(peak - first, 0, 1)
      const span = (width * size) / track.scale.x
      for (let i = 0; i < streaks.length; i++) {
        const streak = streaks[i]
        const opacity = strength * (i ? blend : 1 - blend)
        streak.visible = opacity > 0
        if (!streak.visible) continue
        const angle = (first + i + notchCenter) * ((2 * Math.PI) / tiles)
        streak.position.set(radius * Math.cos(angle), radius * Math.sin(angle), z)
        streak.material.color.copy(color)
        streak.material.opacity = opacity
        streak.scale.set(span, (span * bands.image.height) / bands.image.width, 1)
      }
    }
  }

  function createBeam(slot: number, beam: Beam, visibility?: FlareVisibility) {
    const rows = pipes.map(pipeFlares)
    const color = new T.Color(beam.color)
    const screen = new T.Vector3()
    const crest = { color, screen, station: 0, visibility: 0, update }
    function update(seconds: number, strength: number, size: number) {
      const station = beam.start + beam.direction * beam.speed * seconds
      motion[slot].set(station, beam.direction)
      crest.station = T.MathUtils.euclideanModulo(Math.round(station), count)
      colors[slot].copy(color).multiplyScalar(strength)

      // Project the continuous crest, independent of the notch crossfade.
      const angle = (station * 2 * Math.PI) / count
      sight.end.set(Math.cos(angle), Math.sin(angle), 0).multiplyScalar(pipes[0].radius)
      track.localToWorld(sight.end)
      const distance = sight.closestPointToPoint(origin, true, limb).length()
      const light = strength * T.MathUtils.smoothstep(distance, 1, atmosphereRadius)
      screen.copy(sight.end).project(camera)
      // Obstructing the eye removes the flare, but other surfaces can still be lit.
      const flare = light && visibility ? light * visibility(screen) : light
      crest.visibility = flare
      for (const row of rows) row(station, color, flare, size)
      return light
    }
    return crest
  }

  function createBeams(a: Beam, b: Beam, visibility?: FlareVisibility) {
    return [createBeam(0, a, visibility), createBeam(1, b, visibility)] as const
  }
  return { shade, createBeams }
}
