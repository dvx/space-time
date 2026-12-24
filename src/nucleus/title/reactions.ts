import * as T from 'three'
import { glow, mist, plasma } from '@render/plasma'
import type { Textures } from '@render/orbits'
import { stagedParticle } from '../chamber/staged'
import { ionTrail } from './trail'
import fieldShader from './field.glsl?raw'

const { damp, smoothstep } = T.MathUtils

// A single set of charges lives through every transition, including a change
// of selection partway through a split or capture.
export function menuReactions(menu: HTMLElement, scene: T.Scene, fx: Textures) {
  const beam = new T.Group()
  const face = new T.Group()
  const red = stagedParticle('A', fx)
  const blue = stagedParticle('B', fx)
  const gold = stagedParticle('C', fx)
  beam.add(red, blue, gold, face)
  const wake = ionTrail(beam, fx, 'red')
  const twin = ionTrail(beam, fx, 'blue')
  const captureTrail = ionTrail(beam, fx, 'gold')
  const lamp = new T.PointLight(0xff3525, 1.48, 4.2)
  const cold = new T.PointLight(0x339bff, 0, 3)
  scene.add(beam, lamp, cold)

  const field = plasma(fx)
  const shell = new T.Group()
  const orbitals = [new T.Group(), new T.Group()]
  face.add(shell, ...orbitals)
  field.stream(shell, 1, false, true)
  const trackRadius = 0.32
  for (const orbit of orbitals) {
    field.stream(orbit, trackRadius)
    const satellite = mist(orbit, fx.aura, 0x68e8ff, trackRadius * 0.39, 0.95)
    satellite.position.x = trackRadius
    const glint = mist(orbit, fx.point, 0xf6ffff, trackRadius * 0.12, 1)
    glint.position.x = trackRadius
  }

  const time = { value: 0 },
    scan = { value: 0 },
    wave = { value: 0 }
  const surface = new T.Mesh(
    new T.SphereGeometry(1, 80, 56),
    new T.ShaderMaterial({
      ...glow,
      uniforms: { time, scan, wave },
      vertexShader: `
      varying vec3 vNormalView;
      varying vec3 vEye;
      void main(){
        vec4 eye = modelViewMatrix * vec4(position, 1.);
        vEye = -eye.xyz;
        vNormalView = normalMatrix * normal;
        gl_Position = projectionMatrix * eye;
      }`,
      fragmentShader: fieldShader,
    }),
  )
  face.add(surface)
  const flare = mist(face, fx.glint, 0xffefca, 1, 0)
  const flash = mist(face, fx.aura, 0xfff1e1, 1, 0)
  beam.traverse((node) => node.layers.set(1))

  let drive = 0,
    split = 0,
    bind = 0,
    reveal = 0,
    pulse = 0
  let rotation = 0,
    arrival = 0,
    blueArrival = 0,
    previous = '',
    pending = '',
    delay = 0
  const orbit = new T.Vector3()
  const inverse = new T.Vector3()
  const center = new T.Vector3()
  const point = new T.Vector3()
  const projection = new T.Matrix4()
  const lightColor = new T.Color(0xff3525)
  const hotColor = new T.Color(0xffe3b8)

  function respond(delta: number, reduced: boolean) {
    const selector = menu.classList.contains('keyFocus')
      ? ':scope > :focus-visible'
      : ':scope > :hover'
    const next = menu.querySelector<HTMLElement>(selector)?.dataset.reaction ?? ''
    // Ignore gaps and keys crossed on the way to a different destination.
    if (pending !== next) {
      pending = next
      delay = 0
    }
    delay += delta
    if (delay > 0.065 && next !== previous) {
      // Resume interrupted captures in place. Only launch a new satellite
      // when its previous one has finished merging into the core.
      if (next === 'combine' && bind < 0.025) {
        arrival = 1
        blueArrival = split > 0.02 ? 0 : 1
      }
      previous = next
    }
    const follow = (amount: number, name: string) =>
      reduced ? 0 : damp(amount, previous === name ? 1 : 0, 5.2, delta)
    drive = follow(drive, 'accelerate')
    split = follow(split, 'split')
    bind = follow(bind, 'combine')
    reveal = follow(reveal, 'reveal')
    pulse = follow(pulse, 'resonate')
    rotation += delta * 1.65 * split
    const pull = delta * (previous === 'combine' ? 0.84 : 2.5)
    arrival = Math.max(0, arrival - pull)
    blueArrival = Math.max(0, blueArrival - pull)
  }

  function draw(
    camera: T.PerspectiveCamera,
    angle: number,
    anchor: T.Vector3,
    seconds: number,
    delta: number,
    reduced: boolean,
  ) {
    respond(delta, reduced)
    beam.position.copy(anchor)
    beam.rotation.y = angle
    face.quaternion.copy(beam.quaternion).invert().multiply(camera.quaternion)
    // Scale the separation by the visible height at the rail as the lens approaches.
    const depth = -point.copy(anchor).applyMatrix4(camera.matrixWorldInverse).z
    const h = (2 * depth) / camera.projectionMatrix.elements[5]
    const beat = Math.sin(seconds * 5.4)
    const spin = rotation + 0.55 * seconds
    const captured = bind * (1 - smoothstep(arrival, 0, 0.78))
    const orbitRadius = h * 0.11 * split
    orbit.set(0, Math.cos(rotation) * orbitRadius, (Math.sin(rotation) * orbitRadius) / 1.6)
    inverse.copy(orbit).negate()

    // The blue half of an existing split falls into the same shell as the red.
    // New arrivals start behind the pair and spiral onto their binding sites.
    function site(ball: T.Group, offset: number, radius: number, incoming: number) {
      const approach = smoothstep(incoming, 0, 1)
      const phase = spin + offset - 4.8 * approach
      const distance = h * (bind * radius + 0.12 * approach)
      ball.position
        .set(Math.cos(phase) * distance, Math.sin(phase) * distance, 0)
        .applyQuaternion(face.quaternion)
      ball.position.x -= approach * h * 0.23
      ball.position.y -= approach * h * 0.05
      ball.position.z -= approach * h * 0.12
    }
    site(red, 0, 0.043, 0)
    site(blue, 2.25, 0.071, blueArrival)
    site(gold, 4.36, 0.069, arrival)
    red.position.add(orbit)
    blue.position.add(inverse)
    function charge(ball: T.Group, size: number, offset: number) {
      ball.visible = size > 0.001
      if (!ball.visible) return
      ball.scale.setScalar(size)
      ball.quaternion.copy(face.quaternion)
      ball.userData.animate(camera, seconds * 0.385 + offset)
    }
    const ordinary = Math.max(0, 1 - drive - split - bind - reveal - pulse)
    const core =
      0.229 * ordinary +
      h *
        (0.057 * drive +
          0.068 * split +
          0.055 * bind +
          0.028 * reveal +
          (0.083 + 0.017 * beat) * pulse)
    charge(red, core, 0)
    charge(blue, h * (0.068 * split + 0.043 * bind), 2.8)
    charge(gold, h * 0.037 * bind, 5.2)
    projection
      .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      .multiply(beam.matrixWorld)
    wake(seconds, red.position, orbit, 1 - 0.45 * reveal, drive, projection, camera.aspect)
    twin(
      seconds,
      blue.position,
      inverse,
      split + 0.5 * bind * smoothstep(blueArrival, 0, 0.78),
      0,
      projection,
      camera.aspect,
    )
    captureTrail(
      seconds,
      gold.position,
      center,
      0.5 * (bind - captured),
      0,
      projection,
      camera.aspect,
    )

    shell.visible = captured > 0.01
    shell.scale.setScalar(h * 0.142 * captured)
    for (const [i, ring] of orbitals.entries()) {
      ring.visible = reveal > 0.01
      ring.scale.setScalar((h * (0.134 + i * 0.044) * reveal) / trackRadius)
      ring.rotation.set(
        1.01,
        0.32 * Math.sin(seconds * 0.7 + i),
        (i ? 0.75 : -0.75) + 0.22 * seconds,
        'ZXY',
      )
      ring.rotateZ(seconds * (i ? -1.07 : 1.36))
    }
    if (shell.visible || orbitals[0].visible) {
      face.updateWorldMatrix(true, true)
      field.update(camera, seconds)
    }
    surface.visible = reveal + pulse > 0.003
    surface.scale.setScalar(h * (0.116 * reveal + 0.208 * pulse))
    time.value = seconds
    scan.value = reveal
    wave.value = pulse
    flare.scale.set(h * 0.49, h * 0.095, 1)
    flare.material.opacity = drive
    flash.scale.setScalar(h * 0.19)
    const merge = previous === 'split' ? 0 : 5 * split * (1 - split) ** 4
    flash.material.opacity = 0.95 * drive + 1.4 * captured * (1 - captured) + merge

    lamp.position.copy(red.position).applyQuaternion(beam.quaternion).add(anchor)
    lamp.color.copy(lightColor).lerp(hotColor, drive)
    lamp.intensity =
      (1.48 + 0.25 * Math.sin(seconds * 1.74)) *
      (1 - 0.87 * reveal - 0.45 * split + 0.85 * drive + 0.4 * pulse * beat)
    cold.position.copy(blue.position).applyQuaternion(beam.quaternion).add(anchor)
    cold.intensity = 1.2 * split + 0.5 * bind + 1.9 * reveal
  }

  function dispose() {
    for (const ball of [red, blue, gold]) ball.userData.dispose()
    beam.traverse((node) => {
      if (node instanceof T.Mesh || node instanceof T.Line || node instanceof T.Points)
        node.geometry.dispose()
      if ('material' in node && node.material instanceof T.Material) node.material.dispose()
    })
    scene.remove(beam, lamp, cold)
  }
  return {
    draw,
    dispose,
    get speed() {
      return 0.084 + 0.38 * drive
    },
  }
}
