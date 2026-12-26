import * as T from 'three'
import { dropParticle, sound } from '@audio/playback'
import { particleName } from '@game/particle-names'
import { clamp } from '@ui/wheel'
import { materialize, type Material } from '../boom/boom'
import type { BoomEvent } from '../boom/event'
import { campaign, persist } from '../campaign/campaign'
import { mainCount } from '../campaign/levels'
import { materialHint } from '../campaign/experiment-lessons'
import { setChamberCamera } from '../chamber/inspection'
import type { Lens } from '../chamber/lens'
import type { ChamberStage } from '../chamber/stage'
import type { Drag, Session } from '../session'
import { tutorialText } from '../tutorial'
import { scene as dialogueScene, speak } from '../ui/dialogue'
import { confirmDiscard } from '../ui/discard'
import { $, element } from '../ui/dom'
import type { Hud } from '../ui/hud'
import { reticle } from '../ui/reticle'
import { construction, type SynthItem, type SynthProposal } from './construction'
import {
  explainModelPart,
  forms,
  fromLibrary,
  rememberModel,
  renderDrawer,
  renderEditorControls,
  renderPreview,
  savedModels,
  type Builder,
  type EditorPurpose,
} from './synth-panel'

export function createSynthController(
  s: Session,
  hud: Hud,
  chamberStage: ChamberStage,
  lens: Lens,
  boomEvent: BoomEvent,
  grab: (e: PointerEvent, g: { type: 'drawer' } | { type: 'build'; part: SynthItem }) => void,
  dropPreview: (g: Drag, inside: boolean) => void,
) {
  // Accumulate adjacent triangles as one polygon so their shared edges never
  // show seams. The outline's vertices run counterclockwise from the top.
  const keyFill = s.creator.querySelector('polygon')!
  const corners = $('synthHex').getAttribute('points')!.trim().split(/\s+/)
  const wedges = corners.map((_, i) => (i ? '10,11 ' + corners.slice(0, i + 1).join(' ') : ''))
  wedges.push(corners.join(' '))

  function drawSynthKey(progress: number) {
    const points = wedges[Math.round(progress * corners.length)]
    if (keyFill.getAttribute('points') !== points) keyFill.setAttribute('points', points)
  }

  function templates() {
    return s.level.workshop ? [] : savedModels().map((f) => fromLibrary(f, s.level.atoms))
  }

  function draggablePart(p?: SynthItem | null) {
    if (!p || !s.build) return false
    if (s.build.firstPart) return !s.build.key() && p.f === s.build.firstPart
    if (s.build.onlyPart && !p.fromModel) return !s.build.key() && p.f === s.build.onlyPart
    if (s.build.material && s.level.control === 'orientation' && !p.fromModel)
      return !s.build.key()
    if (!p.fromModel) return !(s.level.workshop && p.f === s.level.goal)
    return p.whole || p.peel || !!p.path
  }

  function leavingLosesDraft() {
    return !!s.build && !s.build.material && !s.level.workshop && s.build.hasNewDraft
  }

  function warnOnUnload(event: BeforeUnloadEvent) {
    event.preventDefault()
    event.returnValue = true
  }

  function saveDraft() {
    if (!s.build?.key()) return false
    if (rememberModel(s.build.key())) return true
    hud.notify('Could not save draft. Check local storage.')
    return false
  }

  function requestSynthExit(leave: () => void) {
    if (!leavingLosesDraft()) return leave()
    // Changing experiments can start in the picker. Stay returns to the draft.
    if (s.dialog.open) s.dialog.close()
    confirmDiscard('synth', leave)
  }

  const chooser = $('arrange')
  const choices = $('arrangeChoices')
  const cue = $('formCue')

  function closeForms(cancel = true) {
    if (!s.picking) return
    s.picking = null
    chooser.hidden = true
    if (cancel) s.build?.cancelPreview()
    if (chooser.contains(document.activeElement)) s.canvas.focus({ preventScroll: true })
    s.hooks.invalidate()
  }

  function commitForm(p: SynthProposal) {
    if (!p || !s.build) return
    closeForms(false)
    if (s.build.accept(p)) {
      if (p.edit) sound('contact', 0.095)
      else dropParticle(true)
      if (!s.inLesson()) hud.dismiss()
      refreshBuilder()
    } else s.hooks.invalidate()
  }

  function showForms({ target, path, piece }: SynthProposal) {
    if (!s.build || !target || path === undefined || (s.inLesson() && s.state.solved)) return
    if (!s.inLesson()) hud.dismiss()
    const selected = piece ? '' : s.build.link(target)
    const anchor = { target, path, piece, stationary: true }
    s.picking = anchor
    cue.hidden = true
    chooser.setAttribute('aria-label', piece ? 'Choose form' : 'Change form')
    $('arrangePair').textContent = particleName(target) + (piece ? ' + ' + particleName(piece) : '')
    const rows: HTMLButtonElement[] = []
    for (const [op, name] of Object.entries(forms)) {
      if (!s.build.links.includes(op)) continue
      const choice = s.build.form(path, op, piece)
      if (!choice || choice.error) continue
      const button = element('button', name)
      button.type = 'button'
      if (selected === op) button.setAttribute('aria-current', 'true')
      // Only the real model is previewed. The selected occurrence never
      // follows the pointer into the popup or across another nucleus.
      const preview = () => {
        if (!s.build || s.picking !== anchor) return
        s.build.propose(op === selected ? anchor : choice)
        s.hooks.invalidate()
      }
      button.onpointerenter = preview
      button.onfocus = preview
      button.onclick = () => {
        if (s.picking === anchor) commitForm(choice)
      }
      rows.push(button)
    }
    choices.replaceChildren(...rows)
    s.build.propose(anchor)
    chooser.hidden = false
    chooser.focus({ preventScroll: true })
    s.hooks.invalidate()
  }

  function unpreview() {
    if (!s.build || !s.picking) return
    s.build.propose(s.picking)
    s.hooks.invalidate()
  }
  choices.onpointerleave = unpreview
  chooser.oncontextmenu = (e) => e.preventDefault()
  chooser.onkeydown = (e) => {
    if (!['ArrowUp', 'ArrowDown', 'Tab'].includes(e.key)) return
    e.preventDefault()
    const list = [...choices.querySelectorAll('button')]
    const idx = list.findIndex((button) => button === document.activeElement)
    const step = e.shiftKey || e.key === 'ArrowUp' ? -1 : 1
    list[
      idx < 0 ? (step < 0 ? list.length - 1 : 0) : (idx + step + list.length) % list.length
    ].focus()
  }
  // Cancel without detaching or drilling into whatever lies behind the popup.
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (!s.picking || (e.target instanceof Node && chooser.contains(e.target))) return
      closeForms()
      if (e.target === s.canvas && e.button === 0) {
        e.stopPropagation()
        e.preventDefault()
      }
    },
    true,
  )

  function explainPart(p: SynthItem) {
    if (!s.build) return
    explainModelPart(s.build, s.level, p)
    s.hooks.invalidate()
  }

  function previewDrag(g: Drag & { type: 'build' }) {
    if (!s.build) return
    const p = g.part
    const next = s.build.dropAt(p, s.mouse.x, s.mouse.y)
    dropPreview(g, p.fromModel ? !next?.removed : !!next && !next.error)
    s.build.propose(next)
    if (next?.stationary) s.transfer.move(g.x + 30, g.y - 26, 19)
    else
      s.transfer.move(
        g.x,
        g.y,
        next?.f && !p.fromModel
          ? 0
          : p.fromModel && p.peel && p.hit
            ? Math.max(36, Math.min(85, p.hit.radius * 0.85))
            : 34,
      )
    s.hooks.invalidate()
  }

  function turnDrawer(direction: number) {
    if (!s.build || s.drag || s.picking || s.inLesson() || s.benchUI.inert) return
    s.build.drawer.turn(direction)
    s.hooks.invalidate()
  }

  // Accumulate small trackpad deltas, but accept every wheel notch in a long spin.
  let lastRoll = 0
  let roll = 0
  function wheelDrawer(e: WheelEvent) {
    if (
      !s.build ||
      e.ctrlKey ||
      s.drag ||
      s.picking ||
      s.dialog.open ||
      s.benchUI.inert ||
      s.inLesson() ||
      !(e.target instanceof Node) ||
      !(e.target === s.canvas || $('tray').contains(e.target))
    )
      return
    if (e.clientY - s.stageOrigin.y < s.layout.top) return
    e.preventDefault()
    const now = performance.now()
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
    if (now - lastRoll > 125 || roll * delta < 0) roll = 0
    lastRoll = now
    roll += delta * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? s.h : 1)
    if (Math.abs(roll) >= 48) {
      turnDrawer(Math.sign(roll))
      roll = 0
    }
  }

  function settleBench() {
    if (!s.slide) return
    const { opening, instrument } = s.slide
    s.slide = null
    drawSynthKey(opening ? 1 : 0)
    if (!opening) {
      instrument.dispose()
      s.benchUI.hidden = true
      $('trayLabels').replaceChildren()
      if (s.view === 'synth') location.assign('./')
    }
    s.benchUI.style.removeProperty('--reveal')
    s.benchUI.inert = false
    document.body.classList.remove('movingBench')
    s.hooks.invalidate()
    if (opening && s.build?.purpose === 'shape') {
      hud.dialogue('shape_opened')
    } else if (
      !opening &&
      s.view === 'chamber' &&
      s.look?.source === 'result' &&
      s.reading?.laws?.active &&
      s.reading.selection?.outcome.step &&
      !campaign.seen?.tesseractInjected
    ) {
      ;(campaign.seen ??= {}).tesseractInjected = true
      persist()
      speak(dialogueScene('common', 'tesseract_injected')?.lines ?? [])
    }
  }

  function moveBench(opening: boolean) {
    if (!s.build) return
    reticle.clear()
    const progress = s.slide?.progress ?? (opening ? 0 : 1)
    const keyProgress = s.slide?.keyProgress ?? progress
    s.slide = { opening, instrument: s.build, progress, keyProgress, last: 0 }
    document.body.classList.add('movingBench')
    s.benchUI.inert = true
    s.benchUI.style.setProperty('--reveal', String(progress))
    sound(opening ? 'slide-up' : 'slide-down')
    s.hooks.invalidate()
  }

  function paintBuilder(now: number, instrument: Builder, progress = 1, opening = true) {
    setChamberCamera(s.camera, s.fill, s.az, null)
    const complete = instrument.firstPart
      ? instrument.key() === instrument.firstPart
      : instrument.purpose === 'lesson' && s.state.solved
    instrument.draw(s.camera, s.layout, s.az, now, s.mouse, false, progress)
    const dragging = !complete && s.drag?.type === 'build' && s.drag.moved && draggablePart(s.drag.part)
    if (opening)
      renderPreview({
        build: instrument,
        mouse: s.mouse,
        picking: !!s.picking,
        complete,
        dragging,
        draggablePart,
      })
    const source = s.drag?.type === 'build' && !s.drag.part.fromModel ? s.drag.part.slot : undefined
    renderDrawer(instrument, s.layout, progress, complete, s.palette.picker, s.mouse, source)
    instrument.render(s.renderer, s.camera, s.layout, now, false, dragging, progress, opening)
    s.hooks.invalidate()
  }

  function travel(now: number) {
    if (!s.slide) return
    const { opening, instrument } = s.slide
    const elapsed = s.slide.last ? now - s.slide.last : 0
    s.slide.last = now
    const delta = elapsed / (opening ? 700 : -550)
    const progress = clamp(s.slide.progress + delta, 0, 1)
    s.slide.progress = progress
    s.slide.keyProgress = clamp(s.slide.keyProgress + 2 * delta, 0, 1)
    drawSynthKey(s.slide.keyProgress)
    if (opening ? progress === 1 : progress === 0) {
      settleBench()
      if (s.build) paintBuilder(now, s.build)
      return
    }
    const reveal = T.MathUtils.smoothstep(progress, 0.64, 0.9)
    s.benchUI.style.setProperty('--reveal', String(reveal))
    s.benchUI.inert = !opening || progress < 0.8
    paintBuilder(now, instrument, progress, opening)
    s.hooks.invalidate()
  }

  function refreshBuilder() {
    if (!s.build) return
    s.hooks.measure()
    closeForms()
    if (s.level.workshop && !s.state.solved && s.build.key() === s.level.goal) {
      s.state.model = s.level.goal
      s.hooks.finish()
      s.hooks.controls()
    }
    if (s.build.firstPart) {
      if (s.state.solved) hud.dismiss()
      else hud.dialogue('synth_opened')
    } else if (s.build.purpose === 'shape') {
      const hint = materialHint(s.level.id, { model: s.build.key() }, true)
      if (hint) hud.tip('shape', hint, true)
      else hud.dismiss()
    } else if (s.suspended && s.build.material) {
      const { event, index } = s.suspended
      const key = s.build.key()
      const draft = key ? materialize(s.proof, event.row, s.build.material, key) : null
      s.suspended.outcome = draft ?? event.outcomes[index]
      const material = s.suspended.outcome.edit
      const hint = material && (!key || draft) ? materialHint(s.level.id, material) : null
      if (hint) hud.tip('materialize', hint, true)
      else hud.dismiss()
    }
    renderEditorControls({
      build: s.build,
      level: s.level,
      state: s.state,
      materialized:
        s.build.purpose === 'shape'
          ? !!s.suspended?.event.laws?.fits(s.build.key())
          : !!s.suspended?.outcome.step,
      dismiss: hud.dismiss,
      workshopTip: hud.workshopTip,
    })
    if (leavingLosesDraft()) window.addEventListener('beforeunload', warnOnUnload)
    else window.removeEventListener('beforeunload', warnOnUnload)
    s.hooks.invalidate()
  }

  function closeEditor() {
    if (!s.build) return
    if (s.build.firstPart) $('completion').hidden = true
    window.removeEventListener('beforeunload', warnOnUnload)
    closeForms()
    moveBench(false)
    s.build = null
    document.body.classList.remove('building', 'training')
    hud.dismiss()
    s.mouse.x = -1000
    s.canvas.style.cursor = 'grab'
    s.hooks.controls()
  }

  function resumeReading() {
    if (!s.suspended || !s.build) return
    const { event, index, outcome, inspection: original } = s.suspended
    if (event.laws?.active && !event.laws.assign(s.build.key(), s.build.hasNewDraft))
      return hud.notify('This particle is too large.')
    // BOOM retains the edited cloud until the player leaves inspection.
    const hasNewDraft = !!outcome.edit?.model && s.build.hasNewDraft
    closeEditor()
    // Restore the original radius before creating the lens for the edited model.
    lens.releaseInspection(original, event)
    s.reading = event
    s.suspended = null
    s.wheel.hold()
    const inspection = boomEvent.inspectOutcome(index, outcome, hasNewDraft)
    if (inspection) {
      inspection.z = original.z
      inspection.goal = original.goal
    }
  }

  function finishBuilder() {
    if (!s.build || (s.build.firstPart && s.state.solved)) return
    if (s.suspended) return resumeReading()
    if (s.level.workshop && !s.build.firstPart) {
      if (s.state.solved) hud.nextLevel()
      return
    }
    requestSynthExit(() => {
      closeEditor()
      if (s.view === 'synth') return
      if (!s.state.solved && s.objectivesMet()) {
        s.hooks.finish()
        s.hooks.controls()
      } else {
        hud.teach(s.actors.length ? 'stage' : 'resume', true)
      }
    })
  }

  function openEditor(purpose: EditorPurpose = 'model', material?: Material) {
    if (s.look || s.reading || s.busy() || s.drag || s.build) return
    hud.dismiss()
    hud.hideNotice()
    s.turn = null
    chamberStage.highlight(null)
    s.transfer.clear()
    if (
      s.slide &&
      !s.slide.opening &&
      s.slide.instrument.purpose === 'model' &&
      purpose === 'model' &&
      !s.slide.instrument.firstPart &&
      !s.slide.instrument.hasNewDraft
    ) {
      s.build = s.slide.instrument
    } else {
      if (s.slide) settleBench()
      s.build = Object.assign(
        construction({
          level: s.level,
          proof: s.proof,
          palette: s.palette,
          fx: s.fx,
          purpose,
          material,
          templates: templates(),
        }),
        { purpose, material, help: '' },
      )
      s.build.reset()
      if (s.level.workshop && s.state.solved) s.build.set(s.state.model!, false)
      else if (material?.model) s.build.set(material.model, false)
    }
    s.benchUI.hidden = false
    if (purpose !== 'lesson') moveBench(true)
    else drawSynthKey(1)
    document.body.classList.add('building')
    document.body.classList.toggle('training', s.level.workshop)
    s.hooks.controls()
    refreshBuilder()
    if (!material && !s.level.workshop && s.level.control !== 'beam' && s.index < mainCount && s.inventory.size < 5) {
      hud.tip('edit-free', tutorialText('common', 'edit-free'))
    }
  }

  function editCloud() {
    const cloud = boomEvent.selectedCloud()
    if (!cloud) return
    s.suspended = cloud
    lens.leave()
    s.reading = null
    openEditor(cloud.event.laws?.active ? 'shape' : 'materialize', cloud.material)
  }

  $('tray').onpointerdown = (e) => {
    if (
      !s.build ||
      s.build.firstPart ||
      s.drag ||
      s.picking ||
      e.button !== 0 ||
      s.inLesson() ||
      s.benchUI.inert
    )
      return
    if (!(e.target instanceof Element) || e.target.closest('button')) return
    e.preventDefault()
    grab(e, { type: 'drawer' })
    s.build.drawer.grab(e.timeStamp)
    $('tray').setAttribute('data-panning', '')
    s.hooks.invalidate()
  }
  $('trayLabels').onpointerdown = (e) => {
    if (!s.build || e.button !== 0 || s.drag || s.picking || s.build.drawer.turning) return
    if (!(e.target instanceof HTMLButtonElement) || e.target.disabled) return
    const part = s.build.drawer.visible[Number(e.target.dataset.index)]
    if (part) grab(e, { type: 'build', part })
  }
  $('trayLabels').onclick = (e) => {
    if (
      !s.build ||
      s.drag ||
      s.picking ||
      s.build.drawer.turning ||
      !(e.target instanceof HTMLButtonElement)
    )
      return
    const { index, forget } = e.target.dataset
    if (forget) {
      campaign.models = savedModels().filter((f) => fromLibrary(f, s.level.atoms) !== forget)
      persist()
      s.build.setSaved(templates())
      refreshBuilder()
    } else if (!e.detail) {
      const part = s.build.drawer.visible[Number(index)]
      if (part) explainPart(part)
    }
  }

  s.creator.onclick = () => {
    if (s.build) return finishBuilder()
    if (!s.reading) openEditor()
  }
  const saveButton = $('saveModel')
  const saveFace = saveButton.querySelector<HTMLElement>('.btnFace')!
  // Move the entire button face inside its stationary hitbox (same feel as #run).
  saveButton.onpointermove = (event) => {
    if (saveButton.disabled) return
    const box = saveButton.getBoundingClientRect()
    const x = (event.clientX - box.left - box.width / 2) * 0.06
    const y = (event.clientY - box.top - box.height / 2) * 0.13
    saveFace.style.translate = x + 'px ' + y + 'px'
  }
  saveButton.onpointerleave = () => saveFace.style.removeProperty('translate')
  saveButton.onclick = () => {
    if (!s.build) return
    if (s.suspended) {
      resumeReading()
      return
    }
    if (!saveDraft()) return
    s.build.setSaved(templates(), s.build.key())
    refreshBuilder()
  }
  $('wholeModel').onclick = () => {
    s.build?.focus('')
    refreshBuilder()
  }
  $('editUndo').onclick = () => {
    s.build?.undo()
    refreshBuilder()
  }
  $('editClear').onclick = () => {
    if (!s.build || s.drag) return
    if (s.inLesson() && s.state.solved) return s.hooks.selectLevel(s.index, true)
    s.build.reset(true)
    refreshBuilder()
  }

  return {
    draggablePart,
    leavingLosesDraft,
    warnOnUnload,
    requestSynthExit,
    closeForms,
    showForms,
    explainPart,
    previewDrag,
    turnDrawer,
    wheelDrawer,
    settleBench,
    paintBuilder,
    travel,
    refreshBuilder,
    openEditor,
    closeEditor,
    finishBuilder,
    editCloud,
  }
}

export type SynthController = ReturnType<typeof createSynthController>

