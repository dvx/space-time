import * as T from 'three'
import { glassDepth } from './window'
import { collisionReport, glassOpacity, stationLabel, type Impact } from './beam-readouts'
import trackerFragment from './beam-tracker.frag.glsl?raw'

export const reportDuration = 15
const trackerScale = 0.75

interface BeamReading {
  screen: T.Vector3
  visibility: number
  station: number
}

export function beamTrackers(scene: T.Scene, camera: T.PerspectiveCamera) {
  const plane = new T.PlaneGeometry(0.1, 0.1)
  const depth = glassDepth + 0.001

  // The exterior and cabin have different fields of view. Trace the projected
  // crest back through the cabin camera to its place on the glass.
  function onGlass(point: T.Vector3, screen: T.Vector3) {
    point.copy(screen).unproject(camera).sub(camera.position)
    point.multiplyScalar((depth - camera.position.z) / point.z).add(camera.position)
  }

  function tracker(direction: number) {
    const uniforms = {
      age: { value: 0 },
      opacity: { value: 0 },
    }
    const surface = new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
        varying vec2 offset;
        void main() {
          offset = position.xy * 1000.;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }
      `,
      fragmentShader: trackerFragment,
    })
    const frame = new T.Mesh(plane, surface)
    const caption = stationLabel(-direction)
    frame.add(caption.group)
    frame.visible = false
    frame.renderOrder = 3
    scene.add(frame)

    function follow({ screen, visibility, station }: BeamReading, age: number) {
      frame.visible = visibility > 0
      if (!frame.visible) {
        caption.group.visible = false
        return
      }
      const merge = T.MathUtils.smootherstep(age, -0.24, 0)
      onGlass(frame.position, screen)
      frame.scale.setScalar(trackerScale)
      uniforms.age.value = age
      const opacity = glassOpacity * visibility
      uniforms.opacity.value = opacity * (direction < 0 ? 1 - merge : 1)
      caption.update(station, 0.88 * opacity * (1 - merge), age)
    }
    return { frame, uniforms, caption, follow }
  }

  const a = tracker(1)
  const b = tracker(-1)
  const report = collisionReport()
  a.frame.add(report.group)
  const alongRail = new T.Vector3()

  // Fix the exposure to the pane at impact. From here on it shares the
  // window's parallax as the player looks around the cabin.
  function record(impact: Impact, strike: T.Vector3, rail: T.Vector3) {
    onGlass(a.frame.position, strike)
    onGlass(alongRail, rail)
    alongRail.sub(a.frame.position)
    report.record(impact, Math.atan2(alongRail.y, alongRail.x))
  }

  function update(age: number, first: BeamReading, second: BeamReading) {
    report.group.visible = age >= 0
    if (age < 0) {
      a.follow(first, age)
      b.follow(second, age)
      return
    }
    b.frame.visible = false
    a.caption.group.visible = false
    a.frame.visible = true
    // Restore the shared frame to full size before the impact marker appears.
    a.frame.scale.setScalar(T.MathUtils.lerp(trackerScale, 1, T.MathUtils.smoothstep(age, 0, 0.1)))
    a.uniforms.age.value = age
    const fade = 1 - T.MathUtils.smoothstep(age, reportDuration - 0.9, reportDuration)
    a.uniforms.opacity.value = glassOpacity * fade
    report.update(age, fade)
  }
  return { update, record }
}
