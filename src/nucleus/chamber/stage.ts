import * as T from 'three'
import { formulaOf, wrap } from '@game/reactions'
import { pos, spacing, tint } from '@render/orbits'
import { clamp } from '@ui/wheel'
import { persist } from '../campaign/progress'
import { completesLesson } from '../campaign/tour'
import { bend, type Frame } from '../scopes'
import type { Session } from '../session'
import { activeModal } from '../ui/dom'
import type { Hud } from '../ui/hud'
import { reticle } from '../ui/reticle'
import type { Placement } from './guides'
import { ease, type Actor } from './inspection'
import { stagedParticle } from './staged'

const virtualReach = 0.085

export function createChamberStage(s: Session, hud: Hud) {
  const v = new T.Vector3()

  function highlight(o: Actor | null) {
    if (s.hover === o) return
    s.hover?.ball.userData.highlight(false)
    s.hover = o
    s.hover?.ball.userData.highlight(true)
    s.canvas.style.cursor = s.drag ? 'grabbing' : o ? 'zoom-in' : 'grab'
    s.hooks.invalidate()
  }

  function spawn(id: string, angle: number): Actor {
    const key = formulaOf(id)
    const node = s.inventory.get(id)
    const ball = stagedParticle(key, s.fx, !!node?.deps.length)
    ball.position.copy(pos(angle))
    s.scene.add(ball)
    const item: Actor = {
      ball,
      key,
      id,
      node,
      angle,
      lane: 0,
      x: 0,
      y: 0,
      px: 0,
      visible: false,
      grow: 1,
    }
    s.actors.push(item)
    return item
  }

  function remove(o: Actor) {
    if (!o) return
    if (s.hover === o) highlight(null)
    o.ball.userData.dispose()
    s.actors.splice(s.actors.indexOf(o), 1)
  }

  function clearStage() {
    highlight(null)
    while (s.actors.length) remove(s.actors[0])
    s.turn = null
  }

  function updateActor(o: Actor) {
    const obj = o.ball
    if (!o.temp) {
      const at = s.drag?.preview?.get(o) ?? o
      pos(at.angle, s.cues.height(at.lane) * spacing, obj.position)
    }
    obj.quaternion.copy(s.camera.quaternion)
    v.copy(obj.position).applyMatrix4(s.camera.matrixWorldInverse)
    const depth = -v.z
    const scale = (s.h * s.camera.projectionMatrix.elements[5] * 0.5) / Math.max(0.01, depth)
    const r = clamp(0.039 * scale, 7, 24)
    if (s.settling.has(o) || (s.drag?.type === 'move' && s.drag.moved && s.drag.obj === o)) {
      obj.visible = false
      o.visible = false
      return
    }
    obj.visible = true
    if (s.look?.item === o) {
      obj.scale.setScalar(s.look.radius * (1 - s.look.reveal))
      obj.visible = s.look.reveal < 1
    } else obj.scale.setScalar((r / scale) * o.grow)
    obj.userData.animate(s.camera, s.last * 0.001)
    v.copy(obj.position).project(s.camera)
    o.x = ((1 + v.x) * s.w) / 2
    o.y = ((1 - v.y) * s.h) / 2
    o.px = r
    const delta = Math.abs(wrap(o.angle - s.az))
    o.visible =
      depth > 0 &&
      o.x > -r &&
      o.y > -r &&
      o.x < s.w + r &&
      o.y < s.h + r &&
      delta < 2.06 &&
      o.grow > 0.96
  }

  function locate() {
    if (s.play || s.look || s.turn || s.drag || !s.ready || performance.now() < s.readyAfter)
      return null
    let over: Actor | null = null
    let best = Infinity
    for (const o of s.actors) {
      if (!o.visible) continue
      const d = Math.hypot(o.x - s.mouse.x, o.y - s.mouse.y)
      if (d < Math.max(24, o.px * 1.62) && d < best) {
        best = d
        over = o
      }
    }
    return over
  }

  function pickChamber() {
    const item = locate()
    highlight(item)
    const hit =
      !item && s.tracks.root.visible && !s.turn && !s.drag && !s.play
        ? s.tracks.hit(s.mouse.x, s.mouse.y, s.w, s.h)
        : undefined
    if (hit !== s.hoveredTrack) {
      s.hoveredTrack = hit
      s.canvas.style.cursor = hit ? 'pointer' : item ? 'zoom-in' : 'grab'
      s.hooks.invalidate()
    }
  }

  function face(angle: number) {
    if (s.play || s.look || s.reading) return
    highlight(null)
    s.turn = { from: s.az, by: wrap(angle - s.az), start: performance.now() }
    s.hooks.invalidate()
  }

  function trackAngle(frame: Frame) {
    // Aim at impact with the first input at the branch head, clear of the bend.
    if (frame.parent !== null) return T.MathUtils.degToRad(frame.head) + virtualReach
    // Keep the last join and its approach in view on completion.
    const offset =
      s.proof.complete() && s.proof.tracks.length > 1 ? Math.min(frame.head / 2, 10) : 0
    return T.MathUtils.degToRad(frame.head - offset)
  }

  function stagingCenter() {
    const frame = s.proof.current()
    if (frame.parent === null) return s.az
    const view = s.turn ? s.turn.from + s.turn.by : s.az
    const first = view - virtualReach
    const offset = T.MathUtils.radToDeg(wrap(first - T.MathUtils.degToRad(frame.start)))
    if (offset >= bend && offset <= Math.max(140, frame.head - frame.start)) return view
    const center = trackAngle(frame)
    face(center)
    return center
  }

  function plan(items: { key: string }[], center: number): Placement[] {
    const reach = s.proof.current().parent === null ? 0.17 : virtualReach
    return items.map(({ key }, i) => ({
      key,
      angle: center + (i ? reach : -reach),
      lane: items.length === 1 ? 0 : i ? -1 : 1,
    }))
  }

  function positionItem(o: Actor, angle: number, lane: number) {
    o.angle = angle
    o.lane = lane
    pos(angle, lane * spacing, o.ball.position)
  }

  function arrange(center: number) {
    s.anchor = center
    plan(s.actors, s.anchor).forEach(({ angle, lane }, i) => positionItem(s.actors[i], angle, lane))
    s.hooks.controls()
  }

  function updateStagingHint() {
    hud.dismiss()
    hud.teach('stage')
  }

  // Keep each track's inputs with its proof, including when another track
  // is in view. Inspection creates temporary actors that are never inputs.
  function saveStage() {
    const track = s.proof.current().id
    const staged = (s.state.staged ??= {})
    const ids = s.actors.filter((actor) => !actor.temp).map((actor) => actor.id)
    if (ids.length) staged[track] = ids
    else delete staged[track]
    persist()
  }

  function stageItem(key: string) {
    if (!s.canAdd() || !s.inventory.has(key) || s.play || s.reading || s.look)
      return s.hooks.controls()
    hud.dismiss()
    highlight(null)
    spawn(key, s.az)
    saveStage()
    arrange(stagingCenter())
    hud.teach('stage')
  }

  function unstage(item: Actor) {
    remove(item)
    if (completesLesson(s.level, 'unload', item.key)) {
      hud.dismiss()
      return s.hooks.finish()
    }
    saveStage()
    arrange(s.anchor)
    updateStagingHint()
  }

  function restoreStage() {
    const active = s.proof.current()
    const keys = s.state.staged?.[active.id] ?? []
    for (const id of keys) if (s.inventory.has(id) && s.canAdd()) spawn(id, s.az)
    if (s.actors.length) arrange(trackAngle(active))
  }

  // Switching tracks changes which collection is active. The proof itself stays intact.
  function visit(id: number) {
    if (s.busy() || s.reading || s.look || s.drag || s.build || activeModal()) return
    const current = s.proof.current()
    if (id === current.id) return face(trackAngle(current))
    const change = s.proof.focus(id)
    if (!change) return
    clearStage()
    s.transfer.clear()
    hud.dismiss()
    hud.hideNotice()
    s.hooks.drawProof(change)
    restoreStage()
    face(trackAngle(s.proof.current()))
    s.hooks.controls()
    // Only an unfinished experiment needs a resume position.
    if (s.state.solved) return
    if (s.state.steps.at(-1)?.[0] === 'focus') s.state.steps.pop()
    s.state.steps.push(['focus', id])
    persist()
    hud.teach('stage')
  }

  function trackPoint(at: Placement) {
    const p = pos(at.angle, at.lane * spacing).project(s.camera)
    return { x: ((p.x + 1) * s.w) / 2, y: ((1 - p.y) * s.h) / 2 }
  }

  function land(item: Actor) {
    s.settling.add(item)
    s.transfer.snap(trackPoint(item), () => {
      s.settling.delete(item)
      s.hooks.invalidate()
    })
  }

  function stepTurn(now: number) {
    if (!s.turn) return
    const u = clamp((now - s.turn.start) / 460, 0, 1)
    s.az = s.turn.from + s.turn.by * ease(u)
    if (u === 1) {
      s.turn = null
      s.needPick = true
    } else s.hooks.request()
    s.dirty = true
  }

  function drawChamber(elapsed: number) {
    s.placeCamera()
    if (s.play?.motion === 'empty') {
      reticle.clear()
      s.ignition?.(elapsed, s.az, false)
      return
    }
    if (
      s.tracks.root.visible &&
      s.tracks.draw(s.proof, s.az, s.last, false, !!s.drag?.insideDrop, s.hoveredTrack?.id)
    )
      s.hooks.invalidate()
    for (const o of s.actors) updateActor(o)
    if (s.needPick) {
      s.needPick = false
      pickChamber()
    }
    const destination = s.drag?.insideDrop && s.cues.destination
    if (destination) {
      v.copy(destination).project(s.camera)
      reticle.point({ x: ((1 + v.x) * s.w) / 2, y: ((1 - v.y) * s.h) / 2, r: 23 }, 'drop')
    } else {
      reticle.point(
        !s.play && !s.turn && !s.drag?.moved && s.hover?.visible
          ? { x: s.hover.x, y: s.hover.y, r: s.hover.px }
          : null,
      )
    }
    if (!s.play?.trail) {
      const nearby = s.actors
        .slice()
        .sort((a, b) => Math.abs(wrap(a.angle - s.az)) - Math.abs(wrap(b.angle - s.az)))
      s.lights.forEach((l, i) => {
        const o = nearby[i]
        l.intensity = o ? (o === s.hover ? 0.74 : 0.35) : 0
        if (o) {
          l.position.copy(o.ball.position)
          l.color.set(tint(o.key))
        }
      })
    }
    if (s.softNow && !s.play && !s.turn && !(s.drag?.type === 'rotate' && s.drag.moved)) s.cache()
    else s.renderer.render(s.scene, s.camera)
  }

  return {
    highlight,
    spawn,
    remove,
    clearStage,
    updateActor,
    locate,
    pickChamber,
    face,
    trackAngle,
    stagingCenter,
    plan,
    arrange,
    updateStagingHint,
    stageItem,
    unstage,
    restoreStage,
    visit,
    trackPoint,
    land,
    stepTurn,
    drawChamber,
  }
}

export type ChamberStage = ReturnType<typeof createChamberStage>
