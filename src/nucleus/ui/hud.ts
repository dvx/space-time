import { sound } from '@audio/playback'
import { identity as tag } from '@game/reactions'
import type { Formula } from '@logic/formula'
import { campaign, persist } from '../campaign/campaign'
import { discoveries } from '../campaign/discoveries'
import { renderGuide } from '../campaign/guide'
import { explainExperiment, explainWorkshop, type LessonEvent } from '../campaign/teaching'
import type { Point } from '../chamber/inspection'
import { trackColor } from '../chamber/tracks'
import type { Change } from '../scopes'
import { DETECTOR_MARGIN, type Session } from '../session'
import { tutorialMarkup, tutorialText } from '../tutorial'
import { scene as dialogueScene, speak, type Beat } from './dialogue'
import { $, element, type DialogAction } from './dom'

export function createHud(s: Session, cancelDrag: () => void) {
  let newDiscovery: string | undefined
  let noticeTimer: number | undefined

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
  }

  function showNotice(message: string) {
    hideNotice()
    $('notice').firstElementChild!.textContent = message
    $('notice').hidden = false
  }

  function notify(message: string) {
    showNotice(message)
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
    callout.querySelector('strong')!.textContent = tutorialText('common', 'ai-name')
    const message = callout.querySelector('div')!
    message.replaceChildren(...[body].flat().map(tutorialMarkup))
    callout.hidden = false
    showHint((s.level.workshop || !s.state.solved) && !s.state.tipsOff)
    return true
  }

  function dialogue(beat: Beat, onDone?: () => void) {
    if (s.view !== 'chamber') return onDone?.()
    const scene = dialogueScene(s.level.id, beat)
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
    if (s.level.control === 'build-rho') return dialogue('entry')
    explainExperiment(guidance(), event, again)
  }

  const catalog = discoveries({
    modal,
    action,
    selectLevel: (i) => s.hooks.selectLevel(i),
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
    if (s.level.control === 'build-rho' || s.level.control === 'beam')
      action(tutorialText('common', 'guide-letter'), () => s.hooks.openLetter(showGuide), 'neutral')
  }

  function center(node: Element) {
    const r = node.getBoundingClientRect()
    return {
      x: r.left - s.stageOrigin.x + r.width * 0.5,
      y: r.top - s.stageOrigin.y + r.height * 0.5,
    }
  }

  function sampleSlot(node: NonNullable<Change['node']>) {
    return [...s.strip.querySelectorAll<HTMLButtonElement>(':scope > button')].find(
      (b) => b.dataset.key === tag(node),
    )
  }

  function samplePosition(node: NonNullable<Change['node']>) {
    return center(sampleSlot(node)?.firstElementChild ?? s.rack)
  }

  // Reserve the slot now, but reveal it and start the match only on contact.
  function deliver(change: Change, node: NonNullable<Change['node']>) {
    s.delivering = true
    const slot = sampleSlot(node)
    if (slot) {
      slot.classList.remove('new')
      slot.style.visibility = 'hidden'
    }
    const source = { x: s.w / 2, y: (s.h - DETECTOR_MARGIN) / 2 }
    const target = center(slot?.firstElementChild ?? s.rack)
    s.transfer.emerge(node.f, source, target, trackColor(s.proof.current()), () => {
      s.delivering = false
      if (slot) slot.style.removeProperty('visibility')
      sound('contact', 0.14, 1.2)
      if (s.objectivesMet()) s.hooks.finish(change)
      else teach('move')
      s.hooks.controls()
    })
  }

  function fly(f: Formula, from: Point, to: Point, ms = 420, delay = 0) {
    if (!from || !to) return
    s.transfer.fly(f, from, to, ms, delay)
    s.hooks.invalidate()
  }

  function animateChange(change: Change, origin?: Point) {
    const { node, opened } = change
    if (!node) return
    const final = samplePosition(node)
    if (opened) fly(node.f, origin ?? { x: s.w / 2, y: s.h / 2 }, final, 510)
    else if (origin) fly(node.f, origin, final)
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
    showNotice,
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
    animateChange,
  }
}

export type Hud = ReturnType<typeof createHud>
