import { sound } from '@audio/playback'
import { computePosition, flip, offset, shift } from '@floating-ui/dom'
import { toast } from '@ui-sdk/web/toast'
import { identity as tag } from '@game/reactions'
import { campaign, persist } from '../campaign/progress'
import { playCinematic, recordings } from '../cinematic'
import { discoveries } from './discoveries'
import { showMap } from './map'
// import { addBeaconTip } from './map/beacon'
import { renderGuide } from './guide'
import { createLessons } from './lessons'
import { intro } from '../story/intro/sequence'
import { preview } from '../campaign/levels'
import type { Point } from '../chamber/inspection'
import { trackColor } from '../chamber/tracks'
import type { Change } from '../scopes'
import { DETECTOR_MARGIN, type Session } from '../session'
import { storyMarkup, storyText } from '../story'
import { scene as dialogueScene, speak } from './dialogue'
import { $ } from './dom'

export function createHud(s: Session, cancelDrag: () => void) {
  let newDiscovery: string | undefined
  const tipLabel = $('reactionTip')
  const pointer = new DOMRect()
  const anchor = { getBoundingClientRect: () => pointer, contextElement: s.canvas }

  function markDiscovery(id?: string) {
    newDiscovery = id
    const catalog = $('catalog')
    catalog.toggleAttribute('data-new', !!id)
    catalog.title = id ? 'New discovery' : 'Discoveries'
    catalog.setAttribute('aria-label', catalog.title)
  }

  function hideNotice() {
    toast.dismiss('hud')
    tipLabel.hidden = true
  }

  // A fork has one label, even when the pointer moves between its beams.
  function trackTooltip(label?: string) {
    const x = s.mouse.x + s.stageOrigin.x
    const y = s.mouse.y + s.stageOrigin.y
    if (label) {
      hideNotice()
      tipLabel.textContent = label
      tipLabel.hidden = false
    } else if (tipLabel.hidden || (x === pointer.x && y === pointer.y)) return
    pointer.x = x
    pointer.y = y
    const gap = 18 * s.layout.unit
    void computePosition(anchor, tipLabel, {
      placement: 'top-start',
      middleware: [offset({ mainAxis: gap, crossAxis: gap }), flip(), shift({ padding: gap })],
    }).then(({ x, y }) => {
      tipLabel.style.translate = Math.round(x) + 'px ' + Math.round(y) + 'px'
    })
  }

  function notify(message: string) {
    tipLabel.hidden = true
    toast(message, { id: 'hud', duration: 2300, dismissible: false })
  }

  function modal(title: string) {
    if (s.drag) cancelDrag()
    return s.panels.show(title)
  }

  const { action } = s.panels

  // Hints read the live experiment but never supply proof steps.
  const callout = $('lesson')
  const hint = $('hint')
  let stopDialogue: (() => void) | undefined

  function markHintSeen() {
    const id = callout.dataset.hint
    if (!id || !s.assignment || campaign.seen?.[id]) return
    ;(campaign.seen ??= {})[id] = true
    persist()
  }

  function showHint(open: boolean) {
    document.body.classList.toggle('tips', open)
    hint.setAttribute('aria-expanded', String(open))
    if (open) markHintSeen()
  }

  function dismiss() {
    stopDialogue?.()
    stopDialogue = undefined
    callout.hidden = true
    hint.setAttribute('aria-expanded', 'false')
  }

  function tip(id: string, body: string | string[], again = false) {
    if (!s.assignment) return false
    id = s.assignment.id + '-' + id
    if (campaign.seen?.[id] && !again) return false
    callout.dataset.hint = id
    callout.querySelector('strong')!.textContent = storyText('common', 'guide-name')
    const message = callout.querySelector('div')!
    message.replaceChildren(...[body].flat().map(storyMarkup))
    callout.hidden = false
    showHint((!!s.level?.workshop || !s.state.solved) && !s.state.tipsOff)
    return true
  }

  function dialogue(beat: string, onDone?: () => void, values?: Record<string, string>) {
    if (!s.assignment || preview) return onDone?.()
    const scene = dialogueScene(s.assignment.id, beat, values)
    if (scene?.prompt) tip(beat, scene.prompt, true)
    if (!scene?.lines.length || s.state.dialogue?.includes(beat)) return onDone?.()
    ;(s.state.dialogue ??= []).push(beat)
    persist()
    stopDialogue = speak(scene.lines, () => {
      stopDialogue = undefined
      onDone?.()
    })
  }

  const { teach, previewReading } = createLessons(s, tip, dialogue)

  function showLevels() {
    showMap({
      active: s.assignment,
      inQuarters: s.view === 'quarters',
      orientation: s.assignment?.lesson === 'map' ? dialogue : undefined,
      enter: (entry, restart) => s.hooks.selectLevel(entry.index, restart),
      visitQuarters: s.hooks.visitQuarters,
      replay: (recording, done) => playCinematic(s, recording, done),
    })
  }

  const catalog = discoveries({
    modal,
    action,
    selectLevel: s.hooks.selectLevel,
    showLevels,
    current: () => ({
      level: s.level,
      palette: s.palette,
      inspecting: !!s.look,
    }),
  })

  function showGuide() {
    const body = modal(s.assignment?.title ?? 'Particle Synth')
    if (s.assignment?.lesson === 'map') {
      body.append(storyMarkup(s.assignment.quest))
    } else {
      renderGuide({
        body,
        level: s.level,
        capacity: s.capacity(),
        build: !!s.build,
        solved: s.state.solved,
        diagram: catalog.diagram,
      })
    }
    // if (s.view !== 'synth') addBeaconTip(body)
    if (intro.letter.some((id) => id === s.level?.id))
      action(storyText('common', 'guide-letter'), () =>
        playCinematic(s, recordings.arrival, showGuide),
      )
  }

  function center(node: Element) {
    const r = node.getBoundingClientRect()
    return {
      x: r.left - s.stageOrigin.x + r.width * 0.5,
      y: r.top - s.stageOrigin.y + r.height * 0.5,
    }
  }

  function sampleSlot(node: NonNullable<Change['node']>) {
    return [...s.strip.querySelectorAll<HTMLButtonElement>('button.tile[data-key]')].find(
      (b) => b.dataset.key === tag(node) && !b.closest('[inert]'),
    )
  }

  function samplePosition(node: NonNullable<Change['node']>) {
    return center(sampleSlot(node)?.firstElementChild ?? s.rack)
  }

  function deliver(
    change: Change,
    node: NonNullable<Change['node']>,
    slot: HTMLButtonElement | undefined,
    origin?: Point,
  ) {
    const icon = slot?.firstElementChild
    function onArrive() {
      s.delivering = false
      slot?.style.removeProperty('visibility')
      if (change.closed) sound('contact', 0.14, 1.2)
      if (s.objectivesMet()) s.hooks.finish(change)
      else if (change.closed) teach('move', change)
      s.hooks.controls()
    }

    if (!slot || !icon) return onArrive()
    s.delivering = true
    // Keep the tile in layout while the experiment sections expand or collapse.
    if (!change.duplicate) {
      slot.classList.remove('new')
      slot.style.visibility = 'hidden'
    }
    const source = origin ?? { x: s.w / 2, y: (s.h - DETECTOR_MARGIN) / 2 }
    s.transfer.fly(node.f, source, () => center(icon), {
      ms: change.closed ? 1100 : change.opened ? 510 : 420,
      virtual: node.deps.length > 0,
      color: change.closed ? trackColor(s.proof.current()) : undefined,
      onArrive,
    })
  }

  hint.onclick = () => {
    if (callout.hidden) return showGuide()
    s.state.tipsOff = document.body.classList.contains('tips')
    showHint(!s.state.tipsOff)
    persist()
  }
  $('dismiss').onclick = () => {
    s.state.tipsOff = true
    showHint(false)
    persist()
  }
  $('guide').onclick = showGuide
  $('levels').onclick = () => {
    if (s.drag) cancelDrag()
    showLevels()
  }
  $('catalog').onclick = () => {
    if (!newDiscovery) return catalog.showBook()
    catalog.showLaw(newDiscovery, true)
    markDiscovery()
  }

  return {
    markDiscovery,
    hideNotice,
    trackTooltip,
    notify,
    modal,
    action,
    dismiss,
    tip,
    dialogue,
    previewReading,
    teach,
    showLevels,
    showBook: catalog.showBook,
    nextLevel: catalog.nextLevel,
    center,
    samplePosition,
    deliver,
  }
}

export type Hud = ReturnType<typeof createHud>
