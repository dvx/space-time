import * as T from 'three'
import { wrap } from '@game/reactions'
import { beam } from './beam'
import { trackLabel } from './track-label'
import type { Experiment, Frame } from '../scopes'

export function experimentId(id: number) {
  return 'EXP-' + String(id + 1).padStart(3, '0')
}

// Color follows the track ID, even if the branch is reopened or moves in the list.
const trackColors = ['#89c5ee', '#c3a0ff', '#5de4cf', '#ffb265', '#ff89b1', '#afdc6a']
export function trackColor(frame: Frame) {
  return (trackColors[frame.id] ??=
    '#' + new T.Color().setHSL((frame.id * 0.618034) % 1, 0.8, 0.72, T.SRGBColorSpace).getHexString())
}

export const returnDuration = 480

interface Lane {
  frame: Frame
  path: ReturnType<typeof beam>
  label: ReturnType<typeof trackLabel>
  from: number
  to: number
  closed: boolean
  returnAt?: number
}

// The most recent fork sits nearest its parent, leaving the earlier paths intact.
export function trackRows(root: Frame) {
  const stack = [root],
    result: Frame[] = []
  while (stack.length) {
    const frame = stack.pop()!
    result.push(frame)
    stack.push(...frame.children)
  }
  return result
}

export function makeTracks(scene: T.Scene, camera: T.PerspectiveCamera) {
  const root = new T.Group()
  scene.add(root)
  const lanes = new Map<Frame, Lane>()
  let focus: Frame | undefined
  let moved = 0
  let gap = 0.155

  function remove(lane: Lane) {
    lane.path.dispose()
    lane.label.dispose()
  }

  function reset() {
    for (const lane of lanes.values()) remove(lane)
    lanes.clear()
    focus = undefined
  }

  function layout(frames: Frame[], active: Frame, now: number) {
    const center = frames.indexOf(active)
    const spread = Math.max(1, center, frames.length - center - 1)
    gap = Math.min(0.155, 0.465 / spread)
    for (const [frame, lane] of lanes) {
      if (frames.includes(frame)) continue
      remove(lane)
      lanes.delete(frame)
    }
    for (const [row, frame] of frames.entries()) {
      const to = (center - row) * gap
      const lane = lanes.get(frame)
      if (lane) {
        lane.from = lane.path.root.position.y
        lane.to = to
        continue
      }
      const path = beam(frame)
      const label = trackLabel(experimentId(frame.id))
      root.add(path.root, label.sprite)
      const above = lanes.get(frames[row - 1])?.from
      const below = lanes.get(frames[row + 1])?.from
      const from =
        !focus || above === undefined ? to : below === undefined ? above - gap : (above + below) / 2
      lanes.set(frame, { frame, path, label, from, to, closed: frame.end !== null })
    }
    moved = focus ? now : -Infinity
    focus = active
  }

  function draw(
    proof: Experiment,
    az: number,
    now: number,
    still: boolean,
    receiving = false,
    hovered?: number,
  ) {
    const frames = trackRows(proof.tracks[0])
    const active = proof.current()
    if (focus !== active || lanes.size !== frames.length) layout(frames, active, now)
    const t = still ? 1 : T.MathUtils.smoothstep(now - moved, 0, 460)
    let moving = t < 1
    for (const frame of frames) {
      const lane = lanes.get(frame)!
      if (frame.returns.length > lane.path.capacity) {
        lane.path.dispose()
        lane.path = beam(frame)
        root.add(lane.path.root)
      }
      const { path, from, to } = lane
      const closed = frame.end !== null
      if (closed !== lane.closed) {
        lane.closed = closed
        lane.returnAt = closed ? now : undefined
      }
      path.root.position.y = T.MathUtils.lerp(from, to, t)
      const parent = frame.parent === null ? undefined : lanes.get(proof.tracks[frame.parent])
      const rise = parent ? parent.path.root.position.y - path.root.position.y : 0
      const color = receiving && frame.id === (hovered ?? active.id) ? '#a2faff' : trackColor(frame)
      let pulse = -1
      if (lane.returnAt !== undefined) {
        const progress = (now - lane.returnAt) / returnDuration
        if (still || progress >= 1) lane.returnAt = undefined
        else {
          moving = true
          if (progress >= 0) pulse = -0.34 + progress * 1.68
        }
      }
      const { start, end } = frame
      const highlighted = hovered === frame.id
      const available = frame === active || active.parent === frame.id
      lane.label.place(camera, frame, az, path.root.position.y, gap, color, highlighted, available)
      // Before the first fork, the staging guide already draws the orbit.
      path.root.visible =
        frames.length > 1 &&
        (end === null ||
          Math.abs(wrap(az - T.MathUtils.degToRad((start + end) / 2))) <
            T.MathUtils.degToRad(100 + (end - start) / 2))
      if (path.root.visible)
        path.draw(
          rise,
          parent ? trackColor(parent.frame) : color,
          color,
          highlighted || available,
          pulse,
        )
    }
    return moving
  }

  const eye = new T.Matrix4(),
    cursor = new T.Vector3(),
    nearest = new T.Vector3()
  const segment = new T.Line3()

  // Pick the projected curve, including the bends and the gaps between dots.
  function hit(x: number, y: number, w: number, h: number) {
    if (!root.visible) return
    cursor.set(x, y, 0)
    let selected: Frame | undefined
    let best = T.MathUtils.clamp(h * 0.025, 14, 24) ** 2
    for (const { frame, path, label } of lanes.values()) {
      if (label.hit(x, y)) return frame
      if (!path.root.visible) continue
      eye.multiplyMatrices(camera.matrixWorldInverse, path.root.matrixWorld)
      const { vertices, geometry } = path
      const color = geometry.getAttribute('color')
      let connected = false
      let group = 1
      for (let i = 0; i < geometry.drawRange.count; i++) {
        if (i === geometry.groups[group]?.start) {
          connected = false
          group++
        }
        const p = segment.end.fromBufferAttribute(vertices, i).applyMatrix4(eye)
        if (p.z < -3.7 || color.getX(i) + color.getY(i) + color.getZ(i) < 0.08) {
          connected = false
          continue
        }
        p.applyMatrix4(camera.projectionMatrix)
        p.set(((1 + p.x) * w) / 2, ((1 - p.y) * h) / 2, 0)
        if (connected) {
          segment.closestPointToPoint(cursor, true, nearest)
          const d = nearest.distanceToSquared(cursor)
          if (d < best) {
            selected = frame
            best = d
          }
        }
        segment.start.copy(p)
        connected = true
      }
    }
    return selected
  }

  return { root, draw, hit, reset }
}
