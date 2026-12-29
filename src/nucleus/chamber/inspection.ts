import * as T from 'three'
import { clamp } from '@ui/wheel'
import type { ParticleModel, ParticleRegion } from '@render/nucleus'
import type { zoomPlot } from '@ui/zoom-plot'
import type { Placement } from './guides'
import type { Particle } from '@game/reactions'
import type { Formula } from '@logic/formula'

export interface Point {
  x: number
  y: number
}
export interface Sample {
  ball: T.Group
  key: Formula
  id: string
  node?: Particle
}
export interface Actor extends Sample, Placement, Point {
  visible: boolean
  grow: number
  px: number
  temp?: boolean
}

export interface Inspection {
  item: Sample | Actor
  model: ParticleModel
  source: 'staged' | 'tile' | 'target' | 'compare' | 'result'
  world: T.Scene
  eye: T.PerspectiveCamera
  radius: number
  z: number
  goal: number
  at: number
  reveal: number
  approach?: { from: number; elapsed: number }
  pan?: {
    from: T.Vector3
    progress: number
    speed: number
    motion: T.Vector2
    departing?: { model: ParticleModel; marker: T.Group; index: number }
  }
  pull: T.Vector2
  velocity: T.Vector2
  dt: number
  name: string
  from?: T.Vector3
  to?: T.Vector3
  selection?: ParticleRegion | null
  returning?: { start: number; angle: number; delta: number; progress?: number }
}

const mix = T.MathUtils.lerp
const v = new T.Vector3()
export const ease = (t: number) => {
  t = clamp(t, 0, 1)
  return t * t * (3 - 2 * t)
}

// Move down the selected sightline from the first frame. A staged particle
// can be off-axis. Preserve the entry yaw, and rebase the return path behind
// the defocused nucleus as the player starts to pull away.
const inward = new T.Vector3(),
  right = new T.Vector3()
export function setChamberCamera(
  camera: T.PerspectiveCamera,
  fill: T.PointLight,
  a: number,
  look: Inspection | null,
) {
  if (look) {
    const { item, model, radius, z } = look
    const center = look.to ?? item.ball.position
    const depth = 4.4 - center.x * Math.sin(a) - center.z * Math.cos(a)
    const lateral = center.x * Math.cos(a) - center.z * Math.sin(a)
    const scale = radius / model.radius
    const close = (radius * camera.projectionMatrix.elements[5]) / (2 * model.fit)
    const pace = mix(z, 1 - (1 - z) ** 5, 0.43)
    const approach = ease(z / 0.36)
    const distance = depth * Math.pow(close / depth, pace)
    const offset = ((1 - approach) * distance) / depth
    // Palette particles start at their tile's projection in the 3D scene.
    if (look.from && look.to) {
      item.ball.position.lerpVectors(look.to, look.from, offset)
      model.root.position.copy(item.ball.position)
    }
    model.root.scale.setScalar(scale)
    look.reveal = model.open(z)
    right.set(Math.cos(a), 0, -Math.sin(a))
    inward.set(-Math.sin(a), 0, -Math.cos(a))
    camera.position
      .copy(center)
      .addScaledVector(inward, -distance)
      .addScaledVector(right, model.offset.x * scale - lateral * offset)
    camera.position.y += model.offset.y * scale + (0.22 - center.y) * offset
    inward.y = -0.05 * (1 - approach)
    camera.lookAt(inward.add(camera.position))
  } else {
    camera.position.set(4.4 * Math.sin(a), 0.22, 4.4 * Math.cos(a))
    camera.lookAt(0, 0, 0)
  }
  camera.updateMatrixWorld(true)
  fill.position.copy(camera.position).multiplyScalar(0.95)
  if (look) {
    look.model.root.quaternion.copy(camera.quaternion)
    look.model.root.updateMatrixWorld(true)
  }
}
export function focusResult(look: Inspection, home: T.PerspectiveCamera, w: number, h: number) {
  const { eye, model, z, item, radius } = look

  eye.aspect = w / h
  eye.updateProjectionMatrix()
  const approach = ease(z / 0.32)
  eye.projectionMatrix.elements[9] = home.projectionMatrix.elements[9] * (1 - approach)
  eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
  // Retain the exact detector orbit. Close the distance and center the
  // selected vertex in camera space without turning the camera.
  const dest = model.root.position
  eye.quaternion.copy(home.quaternion)
  const reveal = (look.reveal = model.open(z))
  item.ball.visible = reveal < 1
  item.ball.scale.setScalar(radius * (1 - reveal))
  model.root.scale.setScalar(radius / model.radius)
  model.root.quaternion.copy(eye.quaternion)
  model.root.updateMatrixWorld(true)
  const local = v.copy(dest).applyMatrix4(home.matrixWorldInverse)
  const base = -local.z,
    close = (radius * eye.projectionMatrix.elements[5]) / (2 * model.fit)
  const distance = base * Math.pow(close / base, z)
  const offset = ((1 - approach) * distance) / base
  local.set(-local.x * offset, -local.y * offset, distance)
  eye.position.copy(dest).add(local.applyQuaternion(eye.quaternion))
  const pan = look.pan
  if (pan) {
    // Both lenses use the same detector orbit. Travel between their actual
    // positions, including depth, without returning to the overview.
    const t = pan.progress
    // Normalized velocity of smootherstep drives the blur and detector lights.
    pan.speed = 16 * t * t * (1 - t) * (1 - t)
    local.subVectors(eye.position, pan.from).transformDirection(home.matrixWorldInverse)
    pan.motion.set(local.x, -local.y).multiplyScalar(h * 0.048 * pan.speed)
    eye.position.lerp(pan.from, 1 - T.MathUtils.smootherstep(t, 0, 1))
  }
  eye.updateMatrixWorld(true)
}
// Inspect in the same 3D location, while leaving the lens and the click
// target for Extract steady. Only the charge responds to the pointer.
const screen = new T.Vector3(),
  attraction = new T.Vector2()
interface InspectionDisplay {
  w: number
  h: number
  unit: number
  mouse: Point
  still: boolean
  resolved: boolean
  panel: HTMLElement
  extract: HTMLElement
  plot: ReturnType<typeof zoomPlot>
}

export function placeInspection(
  look: Inspection,
  { w, h, unit, mouse, still, resolved, panel, extract, plot }: InspectionDisplay,
) {
  const { model, eye, source, z, goal, radius, pull, velocity, dt } = look
  const inspecting = source !== 'compare' && goal > 0
  panel.hidden = !inspecting
  if (inspecting) {
    // Reserve the same space for the largest nucleus and its gutter in every view.
    const offset = Math.round(h * 0.46)
    const width = clamp(w * 0.5 - offset - 24 * unit, 176 * unit, 282 * unit)
    panel.style.width = Math.round(width) + 'px'
    panel.style.left = Math.round(Math.min(w - width - 24 * unit, w * 0.5 + offset)) + 'px'
    extract.style.setProperty('--offset', offset + 'px')
    const lock = look.pan ? ease(look.pan.progress) : 1
    plot.draw(z * lock, goal, look.name)
  }
  extract.hidden = !inspecting || source !== 'result' || (!resolved && !look.pan)
  if (look.pan) return
  // Damped spring with a limited reach. It never moves the pointer itself.
  const origin = model.root.position
  screen.copy(origin).applyMatrix4(eye.matrixWorldInverse)
  const scale = (h * eye.projectionMatrix.elements[5]) / (-2 * screen.z)
  const size = radius * scale
  screen.applyMatrix4(eye.projectionMatrix)
  const x = ((1 + screen.x) * w) / 2,
    y = ((1 - screen.y) * h) / 2
  const reach = Math.max(64, size * 1.55)
  attraction.set(mouse.x - x, mouse.y - y)
  const strength =
    !inspecting || z <= 0.26 || still
      ? 0
      : 0.15 * (1 - ease((attraction.length() / reach - 0.43) / 0.95))
  attraction.multiplyScalar(strength)
  velocity.addScaledVector(attraction.sub(pull), dt * 330).multiplyScalar(Math.exp(-dt * 20))
  pull.addScaledVector(velocity, dt)
  if (pull.lengthSq() > 0.001) {
    screen.x += (2 * pull.x) / w
    screen.y -= (2 * pull.y) / h
    origin.copy(screen.unproject(eye))
    model.root.updateMatrixWorld(true)
  }
}
function cloudBounds({ model, reveal, radius, eye }: Inspection, w: number, h: number) {
  v.copy(model.root.position).applyMatrix4(eye.matrixWorldInverse)
  const r = (radius * (1 - reveal) * h * eye.projectionMatrix.elements[5]) / (-2 * v.z)
  v.applyMatrix4(eye.projectionMatrix)
  return { x: ((1 + v.x) * w) / 2, y: ((1 - v.y) * h) / 2, r }
}

export function containsParticle(look: Inspection | null, mouse: Point, w: number, h: number) {
  if (!look) return false
  if (look.reveal < 1) {
    const { x, y, r } = cloudBounds(look, w, h)
    if (Math.hypot(mouse.x - x, mouse.y - y) < r + 8) return true
  }
  return look.model.contains(mouse.x, mouse.y, look.eye, w, h)
}

// Frame the incoming cloud until the expanding model fills more of the lens.
// Resolve the path afresh because each unfolding layer replaces its proxy.
export function inspectionBounds(look: Inspection, path: string, w: number, h: number) {
  const { model, eye, reveal } = look
  let bounds = model.bounds(path, eye, w, h)
  while (!bounds && path) {
    path = path.slice(0, -1)
    bounds = model.bounds(path, eye, w, h)
  }
  if (reveal >= 1) return bounds
  const cloud = cloudBounds(look, w, h)
  return bounds && bounds.r > cloud.r ? bounds : cloud
}
