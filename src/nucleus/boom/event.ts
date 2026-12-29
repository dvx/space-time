import * as T from 'three'
import { sound } from '@audio/playback'
import { identity as tag, wrap } from '@game/reactions'
import { isEndpoint, makeDetector, type DetectorHit } from '@render/detector'
import { pos, shot, spacing } from '@render/orbits'
import { campaign, persist } from '../campaign/campaign'
import { rememberReaction } from '../campaign/discoveries'
import { ease, type Point } from '../chamber/inspection'
import type { Lens } from '../chamber/lens'
import type { ChamberStage } from '../chamber/stage'
import { DETECTOR_MARGIN, FLIGHT_DURATION, type Flight, type Session } from '../session'
import { confirmDiscard } from '../ui/discard'
import type { Hud } from '../ui/hud'
import { reticle } from '../ui/reticle'
import {
  emptyRun,
  outcomeLabel,
  previewShape,
  readings,
  type EventRow,
  type Outcome,
} from './boom'
import { lawView } from './law-view'

const SPREAD = 2.08
const DISSOLVE_DURATION = 1.2
const RETURN_COLLAPSE = 0.75
const RETURN_HOLD = 0.25

export function createBoomEvent(
  s: Session,
  hud: Hud,
  chamberStage: ChamberStage,
  lens: Lens,
) {
  function overEvent() {
    if (!s.reading || s.reading.running || s.reading.returning) return null
    const display = s.reading.laws?.active ? s.reading.laws : s.reading.det
    return display.hit(s.mouse.x, s.mouse.y)
  }

  function readTrack(hit: DetectorHit | null) {
    if (!s.reading) return
    const laws = s.reading.laws?.active ? s.reading.laws : null
    reticle.point((laws ?? s.reading.det).target(hit))
    let label: string | undefined
    if (s.reading.hit !== hit) {
      const previous = s.reading.hit
      s.reading.hit = hit
      if (hit?.gate) label = 'Singularity'
      else if (hit?.product != null) {
        label = laws ? laws.label(hit.product) : outcomeLabel(s.reading.outcomes[hit.product])
      } else if (isEndpoint(previous)) hud.hideNotice()
      if (s.level.control === 'combine' && (previous?.product != null || hit?.product != null))
        hud.teach('boom')
      s.hooks.invalidate()
    }
    if (isEndpoint(hit)) hud.trackTooltip(label)
    s.canvas.style.cursor = isEndpoint(hit) ? 'pointer' : hit ? 'crosshair' : 'grab'
  }

  function toggleLaws() {
    if (s.drag || s.look || s.build || s.slide || s.busy() || !s.reading?.laws) return
    readTrack(null)
    s.last = performance.now()
    if (s.reading.laws.toggle()) hud.dialogue('singularity_entered')
  }

  // BOOM keeps its orbit while the player inspects a result.
  function openEvent(row: EventRow, origin: Point | null) {
    s.turn = null
    chamberStage.highlight(null)
    const outcomes = readings(row, s.proof)
    // Reserve room for the return label across this whole run, including nested tracks.
    const track = outcomes.find((o) => o.destination)?.destination ?? 'EXP-0'
    const extra = Math.max(0, track.length - 'EXP-0'.length)
    s.extract.style.setProperty('--extract-width', String(240 + 12 * extra))
    const orbit = new T.Quaternion()
    const laws =
      row.mode === 'empty' && s.proof.theorems().length > 0
        ? lawView(s.proof, s.lab, s.fx, orbit, () => {
            hud.dismiss()
            hud.hideNotice()
            s.hooks.controls()
            if (!s.reading?.running) hud.teach('boom', true)
          })
        : null
    const det = makeDetector(s.fx, {
      mode: row.mode,
      products: outcomes,
      canAnnihilate: outcomes.some((o) => o.node?.rule === 'id'),
      gate: laws?.gate,
    })
    s.reading = {
      det,
      laws,
      outcomes,
      row,
      t: 0,
      running: true,
      yaw: 0,
      pitch: 0,
      orbit,
      hit: null,
      origin,
      first: true,
    }
    s.wheel.clear()
    s.last = performance.now()
    s.hooks.controls()
  }

  function inspectOutcome(
    index: number,
    previous?: { z: number; goal: number },
    draft?: Outcome,
    hasNewDraft = false,
  ) {
    if (!s.reading) return
    const law = s.reading.laws?.inspect(index)
    const branch = s.reading.outcomes[index]
    const item = law?.outcome ?? draft ?? branch
    const ball = law?.ball ?? s.reading.det.resolve(index)
    if (!ball) return
    s.reading.selection = { index, outcome: item, hasNewDraft: law?.hasNewDraft ?? hasNewDraft }
    const shape = previewShape(item)
    const inspection = lens.begin(
      { ball, key: item.key, id: item.node ? tag(item.node) : '', node: item.node },
      previous?.goal ?? 1,
      'result',
      shape,
      law,
    )
    if (!inspection) return
    // A draft fills the preview. The original detector branch stays clouded
    // for the whole run, whichever part of the fork the player clicked.
    if (law) inspection.resultCue = 'law'
    else if (branch.destination) inspection.resultCue = 'wormhole'
    else if (branch.edit) inspection.resultCue = 'cloud'
    else inspection.resultCue = 'particle'
    if (previous) {
      inspection.z = previous.z
      if (inspection.approach) inspection.approach.from = previous.z
    }
    return inspection
  }

  function pickCount() {
    const event = s.reading
    if (!event?.selection || !s.look?.goal || s.busy() || s.build) return 0
    return event.laws?.active ? event.laws.count : event.outcomes.length
  }

  function stepPick(direction: -1 | 1) {
    const count = pickCount()
    const selection = s.reading?.selection
    const look = s.look
    if (count < 2 || !selection || !look || s.slide || s.drag || s.dialog.open) return
    const index = (selection.index + direction + count) % count
    const switchPick = () => {
      if (s.look !== look || s.reading?.selection !== selection) return
      lens.panTo(index, direction, () => inspectOutcome(index, look))
    }
    if (selection.hasNewDraft && !s.reading?.laws?.active) confirmDiscard('boom', switchPick)
    else switchPick()
  }

  function resolvePick(hit: DetectorHit | null | undefined) {
    if (!s.reading || s.reading.running || s.look || !hit) return
    hud.hideNotice()
    hud.dismiss()
    if (hit.gate) return toggleLaws()
    if (hit.product == null) return hud.notify('Debris · No particle detected')
    if (inspectOutcome(hit.product)) lens.resultSound(true)
  }

  // Keep the detector and the exact fork under inspection. Edits change only
  // this draft. The original outcomes remain available for Reset.
  function selectedCloud() {
    if (s.look?.source !== 'result' || !s.resolved() || !s.reading?.selection) return null
    const material = s.reading.laws?.active
      ? s.reading.laws.edit(s.mouse, s.look.eye, s.w, s.h)
      : s.reading.selection.outcome.edit
    return material ? { event: s.reading, ...s.reading.selection, inspection: s.look, material } : null
  }

  function chamber() {
    if (!s.reading || s.look) return
    const returning = s.reading.returning
    hud.hideNotice()
    s.reading.laws?.dispose()
    s.reading.det.dispose()
    hud.dismiss()
    s.reading = null
    s.mouse.x = -1000
    s.canvas.style.cursor = 'grab'
    s.wheel.hold()
    s.time(FLIGHT_DURATION, s.state.solved ? 4 : -1)
    s.hooks.controls()
    if (!returning) hud.teach('resume', true)
  }

  function resetEvent() {
    if (!s.reading || s.look) return
    s.reading.yaw = s.reading.pitch = 0
    s.reading.orbit.identity()
    readTrack(null)
    s.hooks.controls()
  }

  function collect() {
    if (s.build || s.slide || s.extract.hidden || !s.reading || s.reading.returning) return
    if (s.look?.source !== 'result' || !s.resolved()) return
    const outcome = s.reading.selection?.outcome
    if (!outcome?.step) return
    if (outcome.destination) {
      const annihilate = outcome.node?.rule === 'id'
      s.reading.returning = { outcome, progress: 0, burn: annihilate ? 0 : undefined }
      sound(annihilate ? 'annihilation' : 'wormhole')
      hud.dismiss()
      lens.depth(0)
      return
    }
    const step = outcome.step
    const extract = () => {
      if (s.reading?.selection?.outcome !== outcome) return
      lens.leave()
      chamber()
      // The finishing extraction is recorded with the victory, after delivery.
      if (s.hooks.record(step, { x: s.w / 2, y: s.h / 2 }) && !s.proof.complete())
        rememberReaction(outcome)
    }
    if (s.reading.laws?.hasOtherDrafts) confirmDiscard('boom', extract)
    else extract()
  }

  function start() {
    if (
      s.build ||
      s.play ||
      s.look ||
      s.reading ||
      s.drag ||
      !s.ready ||
      s.state.solved ||
      s.level.workshop
    )
      return
    const method = s.experimentMode()
    if (!method && (!s.proof.canRunEmpty() || s.actors.length)) return
    hud.hideNotice()
    s.transfer.clear()
    hud.dismiss()
    if (s.proof.apply(['reopen'], s.state.steps.length)) {
      s.state.steps.push(['reopen'])
      s.hooks.drawProof()
    }
    s.state.runs++
    // The first empty run teaches access even if the player chooses the cloud.
    if (!method && s.level.teaches?.includes('singularity') && s.proof.theorems().length)
      (campaign.reactions ??= {}).singularity = true
    if (s.state.staged) delete s.state.staged[s.proof.current().id]
    persist()
    s.turn = null
    chamberStage.highlight(null)
    s.wheel.clear()
    const started = performance.now()
    if (!method) {
      s.play = { motion: 'empty', started }
      sound('blackout')
    } else {
      const [a, b] = s.actors
      s.play = {
        row: s.proof.react(method, a.id, b?.id),
        started,
        pan: wrap(s.anchor - chamberStage.launchCenter(s.az)),
        from: s.az,
        motion: method,
        inputs: s.actors.map(({ key, angle, lane, node }) => ({
          key,
          angle,
          lane,
          virtual: !!node?.deps.length,
        })),
        impact: s.anchor,
      }
    }
    s.last = started
    s.time(FLIGHT_DURATION, 0)
    s.hooks.controls()
  }

  function advance(g: Flight, elapsed: number) {
    s.time(Math.max(0, FLIGHT_DURATION - elapsed), elapsed >= FLIGHT_DURATION ? 1 : 0)
    if (g.motion === 'empty') {
      if (elapsed >= FLIGHT_DURATION) {
        s.play = null
        sound('impact')
        openEvent(emptyRun(), null)
      }
      return
    }
    if (!g.trail) {
      chamberStage.clearStage()
      g.trail = shot(s.scene, s.fx, g.inputs, g.impact, g.motion)
      sound('launch')
    }
    // Align while the beams accelerate, without adding a variable pre-roll.
    s.az = g.from + g.pan * ease(elapsed / 0.38)
    const t = elapsed < FLIGHT_DURATION ? elapsed / FLIGHT_DURATION : 1 + (elapsed - FLIGHT_DURATION)
    if (t >= 1 && !g.flashed) {
      sound('impact')
      g.flashed = true
      g.trail.frame(1.016, s.lights)
    } else if (elapsed >= FLIGHT_DURATION + 0.17) {
      g.trail.clear()
      s.play = null
      openEvent(
        g.row,
        pos(g.impact, g.row.mode === 'collision' ? 0 : g.inputs[0].lane * spacing).project(
          s.camera,
        ),
      )
    } else g.trail.frame(t, s.lights)
  }

  function stepReturn(dt: number) {
    const r = s.reading?.returning
    if (!r) return
    s.hooks.invalidate()
    // Let the camera clear the sample before the tracks burn away. Start
    // closing the wormhole as the wave reaches the two Bond forks.
    if (r.burn != null) {
      if (s.look) return
      r.burn = Math.min(1, r.burn + dt / DISSOLVE_DURATION)
      if (r.burn < 0.72) return
    }
    if (r.progress < 1) r.progress = Math.min(1, r.progress + dt / RETURN_COLLAPSE)
    else r.hold = (r.hold ?? 0) + dt
    if ((r.hold ?? 0) >= RETURN_HOLD) {
      const { outcome } = r
      chamber()
      if (outcome.step && s.hooks.record(outcome.step) && !s.proof.complete())
        rememberReaction(outcome)
    }
  }

  function drawEvent(dt: number) {
    const r = s.reading
    if (!r) return
    if (r.running) {
      if (!r.first) r.t = Math.min(1, r.t + dt / SPREAD)
      r.first = false
      s.time(0, r.t < 0.16 ? 1 : r.t < 1 ? 2 : 3)
      if (r.t === 1) {
        r.running = false
        s.hooks.controls()
        if (r.row.mode === 'empty' || s.level.control === 'beam')
          hud.dialogue('boom_ready', () => hud.teach('boom'))
        else hud.teach('boom')
      } else s.hooks.request()
    }
    if (r.t >= 0.51) r.origin = null
    r.det.update({
      t: r.t,
      burn: r.returning?.burn,
      orbit: r.orbit,
      w: s.w,
      h: s.h,
      hover: r.laws?.active ? null : r.hit,
      origin: r.origin,
      margin: DETECTOR_MARGIN,
    })
    if (!r.laws?.active) reticle.point(r.det.target(r.hit))
    if (r.origin && r.t < 0.166) {
      s.lights.forEach((l) => (l.intensity = 4.2 * (1 - ease(r.t / 0.13))))
      s.placeCamera()
      s.renderer.render(s.scene, s.camera)
      s.renderer.autoClear = false
      s.renderer.clearDepth()
    }
    r.det.draw(s.renderer, r.returning?.progress)
    s.renderer.autoClear = true
  }

  return {
    overEvent,
    readTrack,
    toggleLaws,
    openEvent,
    inspectOutcome,
    pickCount,
    stepPick,
    resolvePick,
    selectedCloud,
    chamber,
    resetEvent,
    collect,
    start,
    advance,
    stepReturn,
    drawEvent,
  }
}

export type BoomEvent = ReturnType<typeof createBoomEvent>
