import { sound } from '@audio/playback'
import * as T from 'three'
import { particleName } from '@game/particle-names'
import { wrap } from '@game/reactions'
import { makeModel } from '@render/nucleus'
import { chooseEffect } from '@render/phase'
import { clamp } from '@ui/wheel'
import type { Session, Reading } from '../session'
import { storyText } from '../story'
import { confirmDiscard } from '../ui/discard'
import { $ } from '../ui/dom'
import type { Hud } from '../ui/hud'
import { reticle } from '../ui/reticle'
import {
  containsParticle,
  ease,
  focusResult,
  inspectionBounds,
  placeInspection,
  type Actor,
  type Inspection,
  type Sample,
} from './inspection'
import type { ChamberStage } from './stage'

const mix = T.MathUtils.lerp

export function createLens(s: Session, hud: Hud, chamberStage: ChamberStage) {
  const aim = $('aim')

  function glowCloud(active: boolean) {
    const cloud = s.look?.model.cloud
    if (cloud) cloud.synthHover = active
    s.creator.toggleAttribute('data-cloud', active)
  }

  function insideParticle() {
    return containsParticle(s.look, s.mouse, s.w, s.h)
  }

  // Only the inspected result has an editable cloud. In a Superposition
  // the orbit and the original particle are separate, non-editable hits.
  function overCloud() {
    const draft = s.reading?.selection?.outcome.edit
    if (s.look?.source !== 'result' || !s.resolved() || s.slide) return false
    if (s.creator.hidden || s.dialog.open || $('clearDialog').open) return false
    if (s.reading?.laws?.active) return s.reading.laws.point(s.mouse, s.look.eye, s.w, s.h)
    if (!draft) return false
    const hit = s.look.model.pickPart(s.mouse.x, s.mouse.y, s.look.eye, s.w, s.h)
    return !!hit && (!draft.fork || hit.path.startsWith(String(draft.fork.side)))
  }

  const inLens = () =>
    s.look && !s.reading && s.look.source !== 'compare' && s.level.virtuals && !s.state.solved

  function aimPart() {
    if (!s.look || !inLens() || !s.resolved()) return null
    const hit = s.look.model.pickPart(s.mouse.x, s.mouse.y, s.look.eye, s.w, s.h)
    if (!hit) return null
    // The first click on a complex nucleus selects all of it, including
    // shells on its own parts. Clicking deeper follows just that branch.
    const parent = s.look.selection?.path || ''
    const n = hit.path.startsWith(parent) ? parent.length + 1 : 1
    const path = hit.path.slice(0, n)
    const part = s.look.model.region(path)
    return part && { ...part, g: part.cluster || part.g }
  }

  function focusCursor() {
    const look = s.look
    if (!look || s.slide || look.pan) return
    const cloud = !s.drag?.moved && overCloud()
    glowCloud(!!cloud)
    const selected = look.selection
    const over = s.drag ? null : aimPart()
    const p = selected || over
    // Keep framing the inspected particle throughout travel, even when the
    // pointer stayed behind on the tile that launched the camera.
    const locked = selected && s.resolved() ? selected : null
    reticle.select(locked ? inspectionBounds(look, locked.path, s.w, s.h) : null)
    if (cloud && typeof cloud === 'object') {
      reticle.point(cloud)
    } else if (over && over.path !== locked?.path) {
      reticle.point(inspectionBounds(look, over.path, s.w, s.h))
    } else if (locked || look.source === 'compare') {
      reticle.point(null)
    } else {
      reticle.point(inspectionBounds(look, '', s.w, s.h), 'inspect')
    }
    look.model.illuminate(p)
    aim.hidden = !p || !s.resolved()
    if (p) {
      const text = particleName(p.key)
      const label = p.path === selected?.path ? 'Selected' : 'Inspect'
      if (aim.dataset.key !== label + text) {
        aim.dataset.key = label + text
        aim.dataset.fixed = String(label === 'Selected')
        aim.firstElementChild!.textContent = label + ' · ' + text
      }
    }

    s.canvas.style.cursor =
      over || cloud
        ? 'pointer'
        : insideParticle()
          ? look.goal >= 1
            ? 'default'
            : 'zoom-in'
          : 'zoom-out'
  }

  // Keep the same cue through Synth edits and discard confirmation.
  let cue: 'law' | 'cloud' | 'particle' | 'wormhole' = 'particle'
  function resultSound(entering: boolean) {
    if (!s.reading || s.reading.returning) return
    if (cue === 'particle') sound(entering ? 'enter-low' : 'leave-low')
    else sound(entering ? cue + '-in' : cue + '-out')
  }

  // A single lens opens staged samples, inventory tiles, goals, and products.
  function begin(
    item: Actor | Sample,
    goal: number,
    source: Inspection['source'] = 'staged',
    shape?: { key: string; wildcardPath?: string },
    law?: { model: Inspection['model']; name: string },
  ) {
    if (s.play || s.look || !s.ready || !item || s.reading?.running) return
    s.turn = null
    chamberStage.highlight(null)
    const model = law?.model ?? makeModel(shape?.key ?? item.key, s.fx, shape?.wildcardPath)
    const detector = source === 'result' ? (s.reading?.laws?.detector ?? s.reading?.det) : null
    const world = detector?.scene ?? s.scene
    const eye = detector ? detector.camera.clone(false) : s.camera
    eye.near = 0.003
    item.ball.getWorldPosition(model.root.position)
    world.add(model.root)
    item.ball.traverse((o) => o.layers.set(1))
    const inspection: Inspection = {
      item,
      model,
      source,
      world,
      eye,
      dt: 0,
      name: law?.name ?? (item.key ? particleName(item.key) : '未確定'),
      radius: item.ball.scale.x,
      z: 0,
      goal,
      at: performance.now(),
      reveal: 0,
      pull: new T.Vector2(),
      velocity: new T.Vector2(),
    }
    s.look = inspection
    const outcome = s.reading?.selection?.outcome
    const destination = outcome?.destination
    if (source === 'result') {
      const selection = s.reading?.selection
      const cloud = selection && s.reading?.outcomes[selection.index]?.edit
      if (destination) cue = 'wormhole'
      else cue = law ? 'law' : cloud ? 'cloud' : 'particle'
    }
    hud.hideNotice()
    const button = $('collect')
    button.disabled = !outcome?.step
    if (destination) inspection.approach = { from: 0, elapsed: 0 }
    const targetTrack = destination ?? outcome?.extractTo
    button.textContent = targetTrack
      ? storyText('common', 'return-action', { destination: targetTrack })
      : storyText('common', 'extract-action')
    hud.dismiss()
    hud.teach(s.reading ? 'result' : 'inspect', true)
    if (s.level.control === 'beam' && s.reading && item.key === 'A~~') hud.dialogue('rho2')
    if (s.level.control === 'transfer' && !s.reading && item.key === 'AB>') hud.dialogue('pion')
    s.plot.pickChannels()
    s.canvas.style.cursor = 'zoom-in'
    s.hooks.controls()
    return inspection
  }

  function inspectTile(key: string, target: boolean) {
    if (s.build || s.look || s.reading || s.play || !s.ready) return
    const onTrack = !target && s.actors.find((o) => o.id === key && o.visible)
    if (onTrack) return begin(onTrack, 1)
    const origin = target
      ? $('target')
      : Array.from(s.strip.querySelectorAll<HTMLButtonElement>('button.tile[data-key]')).find(
          (b) => b.dataset.key === key && !b.closest('[inert]'),
        )?.firstElementChild
    const rect = origin?.getBoundingClientRect()
    if (!rect) return
    const item = chamberStage.spawn(key, s.az)
    item.temp = true
    item.ball.scale.setScalar(0.039)
    s.placeCamera()
    item.ball.updateMatrixWorld()
    const inspection = begin(item, 1, target ? 'target' : 'tile')
    if (!inspection) return
    // Project the tile onto the near rail and move it with the lens.
    const anchorPoint = item.ball.position.clone().project(s.camera)
    anchorPoint.x = (2 * (rect.left + rect.width / 2)) / s.w - 1
    anchorPoint.y = 1 - (2 * (rect.top + rect.height / 2)) / s.h
    inspection.from = anchorPoint.unproject(s.camera)
    inspection.to = item.ball.position.clone()
  }

  function compare() {
    if (s.look || s.busy() || s.reading || !s.ready) return
    s.dialog.close()
    document.body.classList.add('comparing')
    $('compare').hidden = false
    const item = chamberStage.spawn('?QP>', s.az)
    item.temp = true
    item.ball.scale.setScalar(0.039)
    const inspection = begin(item, 1, 'compare')
    if (!inspection) return
    inspection.z = 1
    inspection.model.fit = 0.265
  }

  function finishPan(look: Inspection) {
    const departing = look.pan?.departing
    if (departing) {
      departing.model.dispose()
      departing.marker.visible = true
    }
    delete look.pan
  }

  function releaseInspection(look: Inspection, event: Reading | null, keepModel = false) {
    const { model, item, radius } = look
    finishPan(look)
    if (!keepModel) model.dispose()
    item.ball.traverse((o) => o.layers.set(0))
    item.ball.visible = true
    item.ball.scale.setScalar(radius)
    if ('temp' in item && item.temp) chamberStage.remove(item)
    if (event) {
      event.hit = null
      if (!event.laws?.active) event.det.resolve(null)
    }
  }

  function leave(reason: 'exit' | 'switch' = 'exit') {
    if (!s.look) return
    glowCloud(false)
    reticle.clear()
    if (s.look.source === 'compare') {
      document.body.classList.remove('comparing')
      $('compare').hidden = true
      if (location.hash === '#compare') history.replaceState(null, '', '?view=chamber')
    }
    // The doors still need the original lens, its particle and the defocused detector.
    if (s.look !== s.suspended?.inspection) {
      releaseInspection(s.look, s.reading, reason === 'switch')
      if (s.reading) {
        s.reading.laws?.leave(reason)
        s.reading.selection = undefined
      }
    }
    s.look = null
    aim.hidden = true
    if (reason === 'switch') return
    s.extract.hidden = s.panel.hidden = true
    hud.dismiss()
    hud.hideNotice()
    s.readyAfter = performance.now() + 115
    s.mouse.x = -1000
    s.canvas.style.cursor = 'grab'
    s.hooks.controls()
    if (!s.suspended && !s.reading?.returning)
      hud.teach(s.reading ? 'boom' : s.actors.length ? 'stage' : 'resume', true)
  }

  function panTo(index: number, open: () => Inspection | undefined) {
    const previous = s.look
    const event = s.reading
    if (!previous || !event?.selection) return
    const from = previous.eye.position.clone()
    // Repeated steps retarget the camera from its last rendered position.
    // Keep only the model that's still in view on the departure side.
    const carry = previous.pan && previous.pan.progress < 0.5 && previous.pan.departing
    const departing = carry || {
      model: previous.model,
      marker: event.laws?.active ? previous.item.ball : event.det.indicator(event.selection.index),
      index: event.selection.index,
    }
    if (carry) {
      carry.marker.visible = true
      delete previous.pan
    }
    leave('switch')
    if (carry) previous.model.dispose()
    const next = open()
    if (!next || departing.index === index) departing.model.dispose()
    if (!next) return
    const pan: NonNullable<Inspection['pan']> = {
      from,
      progress: 0,
      speed: 0,
      motion: new T.Vector2(),
    }
    if (departing.index !== index) {
      departing.marker.visible = false
      pan.departing = departing
    }
    next.pan = pan
    next.eye.position.copy(from)
    $('collect').disabled = true
    s.canvas.style.cursor = 'default'
    s.hooks.request()
  }

  for (const id of ['vcr', 'matrix', 'compareClose'])
    $(id).onclick = () => {
      if (id !== 'compareClose') chooseEffect(id)
      if (s.look?.source === 'compare') leave()
    }

  function depth(level: number) {
    if (!s.look || s.play || s.slide) return
    const goal = level < 1e-8 ? 0 : clamp(level, 0, 1)
    if (goal === s.look.goal) return
    if (!goal && s.reading?.selection?.hasNewDraft) {
      const event = s.reading
      s.wheel.hold()
      s.look.goal = 1
      s.hooks.request()
      return confirmDiscard('boom', () => {
        event.selection = undefined
        depth(0)
      })
    }
    if (
      s.look.source === 'staged' &&
      goal < s.look.z &&
      !s.look.returning &&
      'angle' in s.look.item
    ) {
      s.look.returning = { start: s.look.z, angle: s.az, delta: wrap(s.look.item.angle - s.az) }
    }
    const inspectionChanged = !goal || !s.look.goal
    if (s.look.approach) s.look.approach = { from: s.look.z, elapsed: 0 }
    s.look.goal = goal
    if (s.reading && inspectionChanged) {
      resultSound(goal > 0)
      s.hooks.controls()
    }
    if (!goal) {
      s.look.selection = null
      s.wheel.hold()
      s.hooks.measure()
    }
    s.hooks.request()
  }

  function focusFrame(now: number) {
    const f = s.look
    if (!f) return
    const wasFocused = f.z === 1
    const dt = clamp(now - f.at, f.z === 0 ? 12 : 1, 95)
    f.at = now
    f.dt = Math.min(dt, 48) / 1000
    if (f.pan) {
      f.pan.progress += f.dt / 0.235
      if (f.pan.progress >= 1) {
        finishPan(f)
        $('collect').disabled = !s.reading?.selection?.outcome.step
      }
    }
    if (f.approach) {
      // Ease in from the exact diameter of the lens and reverse from the current
      // camera depth, including when the player backs out partway through.
      const { from } = f.approach
      const duration = (f.goal > from ? 805 : 540) * Math.max(0.32, Math.abs(f.goal - from))
      f.approach.elapsed += Math.min(dt, 48)
      f.z =
        f.approach.elapsed >= duration
          ? f.goal
          : mix(from, f.goal, ease(f.approach.elapsed / duration))
    } else {
      const speed = f.goal === 0 ? 0.02 : 0.009
      f.z = mix(f.z, f.goal, 1 - Math.exp(-dt * speed))
      if (Math.abs(f.z - f.goal) < (f.goal === 0 ? 0.012 : 0.002)) f.z = f.goal
    }
    if (f.returning) {
      const { start, angle, delta } = f.returning
      const t = ease((start - f.z) / Math.min(start, 0.28))
      f.returning.progress = Math.max(f.returning.progress || 0, t)
      s.az = angle + delta * f.returning.progress
    }
    if (f.z !== f.goal) s.hooks.request()
    if (!f.z && !f.goal) leave()
    else if (
      f.z === 1 &&
      f.goal === 1 &&
      s.view === 'chamber' &&
      s.reading?.laws?.active &&
      !s.reading.selection?.outcome.step &&
      !wasFocused
    ) {
      hud.dialogue('law_inspected')
    }
    s.dirty = true
  }

  function drawInspection(now: number) {
    const look = s.look
    if (!look) return
    // Rebase every frame so a cursor tug never feeds back into the camera.
    look.item.ball.getWorldPosition(look.model.root.position)
    if (s.reading) {
      const detector = s.reading.laws?.detector ?? s.reading.det
      focusResult(look, detector.camera, s.w, s.h)
      // Briefly bring the tesseract's edges back through the defocused layer.
      s.reading.laws?.detector?.setDepth(look.z * (1 - 0.72 * (look.pan?.speed ?? 0)))
      look.pan?.departing?.model.animate(look.eye, now * 0.001)
    } else {
      s.placeCamera()
      for (const o of s.actors) chamberStage.updateActor(o)
    }
    placeInspection(look, {
      w: s.w,
      h: s.h,
      unit: s.layout.unit,
      mouse: s.mouse,
      still: s.dialog.open || !!s.drag || !look.item.key,
      resolved: s.resolved(),
      panel: s.panel,
      extract: s.extract,
      plot: s.plot,
    })
    look.model.animate(look.eye, now * 0.001, look.pull)
    focusCursor()
    const isCompare = look.source === 'compare'
    const virtual =
      !!look.item.node?.deps.length ||
      (look.source === 'result' && !!s.reading?.selection?.outcome.virtual)
    const event = s.reading
    const lens = look.approach
      ? event?.det.lens &&
        ((renderer: T.WebGLRenderer, scene: T.Scene, camera: T.Camera, zoom: number) =>
          event.det.lens!(renderer, scene, camera, zoom, event.returning?.progress ?? 0))
      : undefined
    s.focus(look.z, look.world, look.eye, isCompare || virtual, isCompare, lens, look.pan?.motion)
    s.hooks.request()
  }

  return {
    glowCloud,
    insideParticle,
    overCloud,
    aimPart,
    focusCursor,
    resultSound,
    begin,
    inspectTile,
    compare,
    releaseInspection,
    leave,
    panTo,
    depth,
    focusFrame,
    drawInspection,
  }
}

export type Lens = ReturnType<typeof createLens>
