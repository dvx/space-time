import * as T from 'three'
import { sound } from '@audio/playback'
import { playableAtoms } from '@logic/formula'
import type { createKeplerWorld } from '@render/kepler'
import { particleTint } from '@render/nucleus'
import { simplexNoise } from '@render/phase'
import { glow } from '@render/plasma'
import burstFragment from './collision.frag.glsl?raw'
import { beamTrackers, reportDuration } from './beam-trackers'
import type { createInterior } from './interior'

const soundDelay = 0.32

// Choose the flash and hull vibration once per collision, independent of frame rate.
function chooseCollision() {
  const count = playableAtoms.length
  const first = T.MathUtils.randInt(0, count - 1)
  const offset = T.MathUtils.randInt(1, count - 1)
  const samples = [playableAtoms[first], playableAtoms[(first + offset) % count]]
  const rand = T.MathUtils.randFloat
  const tail = rand(0.16, 0.38)
  const cooling = rand(6, 13)
  const frequency = rand(42, 86)
  const resonance = frequency * rand(1.45, 2.4)
  const damping = rand(5.5, 12)
  const direction = Math.random() < 0.5 ? -1 : 1

  function flash(age: number) {
    return age < 0 ? 0 : (1 - tail) * Math.exp(-cooling * age) + tail * Math.exp(-3 * age)
  }

  function shake(age: number) {
    const t = Math.max(0, age - soundDelay)
    const wave = 0.8 * Math.sin(frequency * t) + 0.2 * Math.sin(resonance * t)
    return direction * wave * Math.exp(-damping * t)
  }
  return { samples, flash, shake }
}

export function createCollisions(
  outside: ReturnType<typeof createKeplerWorld>,
  room: ReturnType<typeof createInterior>,
  eye: T.PerspectiveCamera,
) {
  const { labAngle, sector, radius, tube } = outside.geometry
  // Launch together at the antipode of the visible strike, on opposite tracks.
  const bearing = labAngle + Math.PI - 0.43
  const start = (bearing - Math.PI) / sector
  const angularSpeed = 0.16
  const speed = angularSpeed / sector
  const flight = Math.PI / angularSpeed
  let collision = chooseCollision()
  const [a, b] = outside.createBeams(
    { start, direction: -1, speed, color: particleTint(collision.samples[0]) },
    { start, direction: 1, speed, color: particleTint(collision.samples[1]) },
    room.flareVisibility,
  )
  const trackers = beamTrackers(room.scene, room.camera)

  // Bring the projected light through the glass and down to desk height.
  // The reflected view of the desk sees the same light as the player.
  const traces = [a, b].map((beam) => {
    const lamp = new T.PointLight(0xffffff, 0, 0.56)
    lamp.layers.enable(1)
    room.scene.add(lamp)
    return (elapsed: number, strength: number, aspect: number) => {
      const light = beam.update(elapsed, strength, 0.25)
      const { x, z } = beam.screen
      const edge = 1 - T.MathUtils.smoothstep(Math.abs(x), 0.79, 1)
      lamp.color.copy(beam.color)
      lamp.position.set(x * aspect * 0.4, 0.15, 0.15)
      lamp.intensity = Math.abs(z) <= 1 ? 0.0045 * light * edge : 0
    }
  })

  // The exterior pass draws the flare over the rail. The room pass then
  // occludes it with the real window frame and reflects the lit desk.
  const burst = new T.Mesh(
    new T.PlaneGeometry(1.6, 0.96),
    new T.ShaderMaterial({
      ...glow,
      depthTest: false,
      uniforms: { age: { value: 0 }, beamA: { value: a.color }, beamB: { value: b.color } },
      vertexShader: `
        varying vec2 offset;
        void main() {
          offset = position.xy;
          vec4 center = modelViewMatrix[3];
          center.xy += offset * length(modelMatrix[0].xyz);
          gl_Position = projectionMatrix * center;
        }
      `,
      fragmentShader: simplexNoise + burstFragment,
    }),
  )
  burst.position.set((radius - tube) * Math.cos(bearing), (radius - tube) * Math.sin(bearing), 0)
  burst.scale.setScalar(0.66)
  burst.renderOrder = 3
  outside.track.add(burst)
  const strike = new T.Vector3()
  const nextStation = burst.position.clone().applyAxisAngle(new T.Vector3(0, 0, 1), sector)
  const rail = new T.Vector3()

  let age = -flight
  let justHit = false
  function advance(dt: number) {
    const previous = age
    // Always draw the peak once, even when a frame straddles the collision.
    age = previous < 0 ? Math.min(previous + dt, 0) : previous + dt
    justHit = previous < 0 && age === 0
    if (age > reportDuration) {
      // Leave the full approach for the next pair after this exposure clears.
      age -= T.MathUtils.randFloat(reportDuration + flight, 58)
      collision = chooseCollision()
      a.color.copy(particleTint(collision.samples[0]))
      b.color.copy(particleTint(collision.samples[1]))
    }
    if (previous < soundDelay && age >= soundDelay) sound('impact', 0.12, 0.55)
    return { flash: collision.flash(age), shake: collision.shake(age) }
  }

  function illuminate(aspect: number) {
    const elapsed = T.MathUtils.clamp(flight + age, 0, flight)
    const strength =
      T.MathUtils.smoothstep(elapsed, 0, 0.35) * (1 - T.MathUtils.smoothstep(age, 0, 0.14))
    for (const trace of traces) trace(elapsed, strength, aspect)
    burst.visible = age >= 0 && age < 1.6
    burst.material.uniforms.age.value = age
    if (justHit) {
      burst.getWorldPosition(strike).project(eye)
      outside.track.localToWorld(rail.copy(nextStation)).project(eye)
      trackers.record({ station: a.station, flight, soundDelay, ...collision }, strike, rail)
    }
    trackers.update(age, a, b)
  }

  return { advance, illuminate }
}
