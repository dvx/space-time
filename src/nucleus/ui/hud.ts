import { sound } from '@audio/playback'
import { computePosition, flip, offset, shift } from '@floating-ui/dom'
import { identity as tag } from '@game/reactions'
import type { Formula } from '@logic/formula'
import { campaign, persist } from '../campaign/campaign'
import { discoveries } from '../campaign/discoveries'
import { renderGuide } from '../campaign/guide'
import { explainExperiment, explainWorkshop, type LessonEvent } from '../campaign/teaching'
import type { Point } from '../chamber/inspection'
import { isNestedDelta } from '../campaign/experiment-lessons'
import { trackColor } from '../chamber/tracks'
import type { Change } from '../scopes'
import { DETECTOR_MARGIN, type Session } from '../session'
import { storyMarkup, storyText } from '../story'
import { scene as dialogueScene, speak, type Beat } from './dialogue'
import { $, element, type DialogAction } from './dom'

export function createHud(s: Session, cancelDrag: () => void) {
  let newDiscovery: string | undefined
  let noticeTimer: number | undefined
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
    clearTimeout(noticeTimer)
    $('notice').hidden = true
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
    hideNotice()
    $('notice').firstElementChild!.textContent = message
    $('notice').hidden = false
    noticeTimer = setTimeout(hideNotice, 2300)
  }

  function modal(title: string) {
    if (s.drag) cancelDrag()
    $('modalTitle').textContent = title
    $('modalActions').replaceChildren()
    $('modalBody').replaceChildren()
    if (!s.dialog.open) s.dialog.showModal()
    return $('modalBody')
  }

  const action: DialogAction = (text, fn, intent) => {
    const b = element('button', text, 'eu-btn')
    b.dataset.variant = 'primary'
    b.dataset.intent = intent
    b.onclick = () => {
      s.dialog.close()
      fn()
    }
    $('modalActions').append(b)
  }

  // Hints read the live experiment but never supply proof steps.
  const callout = $('lesson')
  const hint = $('hint')

  function markHintSeen() {
    const id = callout.dataset.hint
    if (!id || s.view !== 'chamber' || campaign.seen?.[id]) return
    ;(campaign.seen ??= {})[id] = true
    persist()
  }

  function showHint(open: boolean) {
    document.body.classList.toggle('tips', open)
    hint.setAttribute('aria-expanded', String(open))
    if (open) markHintSeen()
  }

  function dismiss() {
    callout.hidden = true
    hint.setAttribute('aria-expanded', 'false')
  }

  function tip(id: string, body: string | string[], again = false) {
    id = s.level.id + '-' + id
    if (campaign.seen?.[id] && !again) return false
    callout.dataset.hint = id
    callout.querySelector('strong')!.textContent = storyText('common', 'guide-name')
    const message = callout.querySelector('div')!
    message.replaceChildren(...[body].flat().map(storyMarkup))
    callout.hidden = false
    showHint((s.level.workshop || !s.state.solved) && !s.state.tipsOff)
    return true
  }

  function dialogue(beat: Beat, onDone?: () => void, values?: Record<string, string>) {
    if (s.view !== 'chamber') return onDone?.()
    const scene = dialogueScene(s.level.id, beat, values)
    if (scene?.prompt) tip(beat, scene.prompt, true)
    if (!scene?.lines.length || s.state.dialogue?.includes(beat)) return onDone?.()
    ;(s.state.dialogue ??= []).push(beat)
    persist()
    speak(scene.lines, onDone)
  }

  const guidance = () => ({
    level: s.level,
    tip,
    dialogue,
    inventory: s.inventory,
    actors: s.actors,
    reading: s.reading,
    look: s.look,
    proof: s.proof,
  })

  function workshopTip(f: Formula) {
    if (s.build) explainWorkshop(guidance(), f)
  }

  function teach(event: LessonEvent, again = false) {
    if (s.state.solved || s.build || s.play) return
    if (s.level.lesson?.firstPart) return dialogue('entry')
    explainExperiment(guidance(), event, again)
  }

  const catalog = discoveries({
    modal,
    action,
    selectLevel: s.hooks.selectLevel,
    current: () => ({
      index: s.index,
      browsing: s.view !== 'chamber',
      palette: s.palette,
      inspecting: !!s.look,
    }),
  })

  function showGuide() {
    renderGuide({
      body: modal(s.level.title),
      level: s.level,
      capacity: s.capacity(),
      build: !!s.build,
      solved: s.state.solved,
      diagram: catalog.diagram,
    })
    if (s.level.lesson?.firstPart || s.level.control === 'beam')
      action(storyText('common', 'guide-letter'), () => s.hooks.openLetter(showGuide), 'neutral')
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
      else if (change.closed) {
        if (
          s.level.control === 'nested' &&
          isNestedDelta(change.closed, s.proof.tracks) &&
          change.closed.parent === s.proof.current().id &&
          node.f === 'BC>'
        )
          dialogue('nested_return', () => teach('move'))
        else teach('move')
      }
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
  $('levels').onclick = catalog.showLevels
  $('book').onclick = () => catalog.showBook()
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
    workshopTip,
    teach,
    showGuide,
    showLevels: catalog.showLevels,
    showBook: catalog.showBook,
    nextLevel: catalog.nextLevel,
    center,
    samplePosition,
    deliver,
  }
}

export type Hud = ReturnType<typeof createHud>
