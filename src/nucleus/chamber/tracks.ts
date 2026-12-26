import * as T from 'three'
import { wrap } from '@game/reactions'
import { beam } from './beam'
import { trackLabel } from './track-label'
import type { Experiment, Frame } from '../scopes'

export function experimentId(frame: Pick<Frame, 'code'>) {
  return frame.code
}

// Color follows the track ID, even if the branch is reopened or moves in the list.
// Keep alternate tracks strictly in the indigo / violet / orchid / magenta band
// (230°–315°) so they never collide with victory mint, danger red, Run amber, or Synth cyan.
const trackColors = ['#89c5ee', '#c3a0ff', '#95a8ff', '#e09bff', '#b3b8ff', '#e896dc']
export function trackColor(frame: Frame) {
  return (trackColors[frame.id] ??= (() => {
    const hue = (232 + ((frame.id * 53) % 83)) / 360
    const light = 0.72 + ((frame.id % 3) - 1) * 0.04
    return '#' + new T.Color().setHSL(hue, 0.88, light, T.SRGBColorSpace).getHexString()
  })())
}

export const returnDuration = 480
const radialStep = -0.065

interface Lane {
  frame: Frame
  path: ReturnType<typeof beam>
  label: ReturnType<typeof trackLabel>
  from: number
  to: number
  fromR: number
  toR: number
  dr: number
  closed: boolean
  returnAt?: number
}

// Natural pre-order tree order: EXP-0, EXP-1, EXP-1-1, EXP-2, ...
export function trackRows(root: Frame) {
  const stack = [root],
    result: Frame[] = []
  while (stack.length) {
    const frame = stack.pop()!
    result.push(frame)
    for (let i = frame.children.length - 1; i >= 0; i--) stack.push(frame.children[i])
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
    const maxDepth = frames.reduce((best, f) => Math.max(best, Math.abs(f.depth - active.depth)), 1)
    const step = Math.min(Math.abs(radialStep), 0.2 / maxDepth) * Math.sign(radialStep)
    for (const [frame, lane] of lanes) {
      if (frames.includes(frame)) continue
      remove(lane)
      lanes.delete(frame)
    }
    for (const [row, frame] of frames.entries()) {
      const to = (center - row) * gap
      const toR = (frame.depth - active.depth) * step
      const lane = lanes.get(frame)
      if (lane) {
        lane.from = lane.path.root.position.y
        lane.to = to
        lane.fromR = lane.dr
        lane.toR = toR
        continue
      }
      const path = beam(frame)
      const label = trackLabel(experimentId(frame))
      root.add(path.root, label.sprite)
      const above = lanes.get(frames[row - 1])?.from
      const below = lanes.get(frames[row + 1])?.from
      const from =
        !focus || above === undefined ? to : below === undefined ? above - gap : (above + below) / 2
      const parentR = frame.parent === null ? toR : (lanes.get(frames.find((f) => f.id === frame.parent)!)?.dr ?? toR)
      lanes.set(frame, {
        frame,
        path,
        label,
        from,
        to,
        fromR: focus ? parentR : toR,
        toR,
        dr: focus ? parentR : toR,
        closed: frame.end !== null,
      })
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
      lane.path.root.position.y = T.MathUtils.lerp(lane.from, lane.to, t)
      lane.dr = T.MathUtils.lerp(lane.fromR, lane.toR, t)
    }
    for (const frame of frames) {
      const lane = lanes.get(frame)!
      if (frame.returns.length > lane.path.capacity) {
        lane.path.dispose()
        lane.path = beam(frame)
        lane.path.root.position.y = T.MathUtils.lerp(lane.from, lane.to, t)
        root.add(lane.path.root)
      }
      const { path } = lane
      const closed = frame.end !== null
      if (closed !== lane.closed) {
        lane.closed = closed
        lane.returnAt = closed ? now : undefined
      }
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
      const available = proof.frames.includes(frame)
      lane.label.place(
        camera,
        frame,
        az,
        path.root.position.y,
        lane.dr,
        gap,
        color,
        highlighted,
        available,
      )
      // Before the first fork, the staging guide already draws the orbit.
      path.root.visible =
        frames.length > 1 &&
        (end === null ||
          Math.abs(wrap(az - T.MathUtils.degToRad((start + end) / 2))) <
            T.MathUtils.degToRad(100 + (end - start) / 2))
      if (path.root.visible)
        path.draw(
          rise,
          lane.dr,
          parent ? parent.dr : lane.dr,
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
