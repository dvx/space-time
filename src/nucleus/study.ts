// Coordinate the campaign, chamber, detector and Synth. Scopes owns proof state.
import * as T from 'three'
import { sound } from '@audio/playback'
import { makeLab } from '@game/reactions'
import { staticDepth } from '@render/depth'
import { focusPass } from '@render/focus'
import { assets } from '@render/orbits'
import { watchPhases } from '@render/phase'
import { installVessel } from '@render/vessel'
import { zeroPoint } from '@render/zero-point'
import { clamp } from '@ui/wheel'

import { createBoomEvent } from './boom/event'
import {
  beginLevel,
  campaign,
  completeLevel,
  fresh,
  missing,
  persist,
  prepareLevel,
  resumeEntry,
} from './campaign/campaign'
import { preview, previewExperiment } from './campaign/preview'
import { pendingDiscovery } from './campaign/discoveries'
import { byId, isExperiment, levels } from './campaign/levels'
import { makeGuides } from './chamber/guides'
import { focusResult, type Point } from './chamber/inspection'
import { createLens } from './chamber/lens'
import { createChamberStage } from './chamber/stage'
import { isNestedDelta } from './campaign/experiment-lessons'
import { experimentId, makeTracks, trackColor } from './chamber/tracks'
import { makeVictory } from './chamber/victory'
import { createInput } from './input'
import { experiment, type Change, type Collection, type Step } from './scopes'
import { createSession, FLIGHT_DURATION, type GameView } from './session'
import { createSynthController } from './synth/controller'
import { transfers } from './synth/transfers'
import { consoleLayout } from './synth/workbench'
import { showBerkeley } from './ui/berkeley'
import { renderControls, renderInventory } from './ui/controls'
import { confirmDiscard } from './ui/discard'
import { $, element } from './ui/dom'
import { createHud } from './ui/hud'
import { makePalette } from './ui/palette'
import { createResultNav } from './ui/pick-arrows'
import { reticle } from './ui/reticle'

let frame = 0
let submitted: WebGLSync | null = null
let submittedAt = 0

function invalidate() {
  s.dirty = true
  request()
}

function request() {
  if (!frame) frame = requestAnimationFrame(paint)
}

function measure() {
  // The canvas fills the stage. Read its origin here so dragging never
  // forces a layout of the moving drawer just to translate pointer events.
  const rect = s.stage.getBoundingClientRect()
  s.stageOrigin.x = rect.left
  s.stageOrigin.y = rect.top
  const x = Math.round(rect.width)
  const y = Math.round(rect.height)
  const drafting = !!(s.build || s.slide)
  const resized = x !== s.w || y !== s.h
  if (!x || !y || (!resized && drafting === s.layout.drafting)) return
  s.w = x
  s.h = y
  s.layout = consoleLayout(s.w, s.h, drafting)
  const style = document.body.style
  style.setProperty('--tray-height', s.layout.drawer + 'px')
  if (!resized) return
  style.setProperty('--ui', s.layout.unit + 'px')
  style.setProperty('--deck-height', s.layout.deck + 'px')
  style.setProperty('--tray-pitch', s.layout.pitch + 'px')
  style.setProperty('--pick-size', s.layout.pickSize + 'px')
  style.setProperty('--target-size', s.layout.targetSize + 'px')
  s.camera.aspect = s.w / s.h
  s.camera.fov = T.MathUtils.radToDeg(
    2 * Math.atan(Math.max(0.62, (s.level?.virtuals ? 1.08 : 0.79) / s.camera.aspect)),
  )
  s.camera.updateProjectionMatrix()
  s.renderer.setDrawingBufferSize(s.w, s.h, Math.min(2, devicePixelRatio || 1))
  invalidate()
}

const s = createSession({
  invalidate,
  request,
  measure,
  controls,
  drawProof,
  record,
  finish,
  selectLevel,
  openLetter,
  bindTile: (b, key, target) => input.bindTile(b, key, target),
})

const input = createInput(s)
const hud = createHud(s, input.cancelDrag)
const chamberStage = createChamberStage(s, hud)
const lens = createLens(s, hud, chamberStage)
const boomEvent = createBoomEvent(s, hud, chamberStage, lens)
const showResultNav = createResultNav(boomEvent.stepPick)
const synth = createSynthController(
  s,
  hud,
  chamberStage,
  lens,
  boomEvent,
  input.grab,
  input.dropPreview,
)
input.install({ hud, chamberStage, lens, boomEvent, synth })

// Committing and replaying experiments share the same proof engine.
function drawProof(change?: Change) {
  const slot = renderInventory(
    {
      level: s.level,
      state: s.state,
      proof: s.proof,
      reading: s.reading,
      inventory: s.inventory,
      palette: s.palette,
      bindTile: input.bindTile,
      visit: chamberStage.visit,
    },
    change,
  )
  s.hoveredTrack = undefined
  s.cues.rings(s.proof.tracks.length === 1 && !s.state.solved)
  const active = s.proof.current()
  const kind = active.kind
  const hue = trackColor(active)
  document.body.style.setProperty('--track-color', hue)
  const complete = s.state.solved && isExperiment(s.level)
  $('completion').hidden = !complete
  const shifting = s.vessel.setMode(complete ? 'complete' : kind, s.az, false, hue)
  // Loading a level restores the lights without a track transition.
  if (shifting && change) sound(kind === 'normal' || change.closed ? 'spin-down' : 'spin-up')
  document.body.dataset.mode = kind
  invalidate()
  return { shifting, slot }
}

function record(step: Step, origin?: Point) {
  if (s.state.solved) return false
  const change = s.proof.apply(step, s.state.steps.length)
  if (!change) return false
  if (!change.duplicate) s.state.steps.push(step)
  if (change.opened || change.closed) chamberStage.clearStage()
  hud.dismiss()
  const { shifting, slot } = drawProof(change)
  const complete = s.objectivesMet()
  if (change.closed && !complete) chamberStage.restoreStage()
  if (!change.closed && !complete) {
    if (!shifting && !change.opened) sound('extract')
    if (!shifting && change.opened?.assumption) sound('contact')
  }
  if (change.node && (origin || change.closed)) {
    persist()
    hud.deliver(change, change.node, slot, origin)
  } else if (complete) finish(change)
  else persist()
  if (s.proof.tracks.length > 1 && !change.duplicate)
    chamberStage.face(chamberStage.trackAngle(s.proof.current()))
  controls()
  if (!change.closed && !complete) {
    if (s.level.control === 'bring-home' && change.node?.f === 'C' && change.node.deps.length > 0)
      hud.dialogue('virtual_sigma', () => hud.teach('move'))
    else if (
      s.level.control === 'empty-chamber' &&
      change.opened?.kind === 'cd' &&
      change.opened.depth === 1 &&
      change.opened.assumption.f === 'B'
    ) {
      hud.dialogue('track_opened', () => hud.teach('move'), { track: experimentId(change.opened) })
    } else if (s.level.control === 'nested' && isNestedDelta(s.proof.current(), s.proof.tracks)) {
      if (change.opened) hud.dialogue('nested_opened', () => hud.teach('move'))
      else if (change.node?.f === 'C') hud.dialogue('nested_sigma', () => hud.teach('move'))
      else hud.teach('move')
    } else hud.teach('move')
  }
  return true
}

function controls() {
  if (!s.ready || !s.state) return
  const staged = s.actors.filter((o) => !o.temp)
  const selected = s.reading?.selection
  showResultNav(
    selected?.index,
    boomEvent.pickCount(),
    !!s.reading?.laws?.active && !selected?.outcome.step,
  )
  renderControls({
    level: s.level,
    state: s.state,
    proof: s.proof,
    reading: s.reading,
    index: s.index,
    staged,
    build: !!s.build,
    drag: !!s.drag,
    look: !!s.look,
    play: !!s.play,
    busy: s.busy(),
    standalone: s.view === 'synth',
  })
  if (s.level.workshop) $('completion').hidden = !s.state.solved || s.victory.active
  s.tracks.root.visible = s.level.virtuals && !s.look && !s.reading && !s.build
  if (s.look || s.reading || s.level.workshop) s.cues.hide()
  else if (s.play) s.cues.launch()
  else s.cues.show(staged, staged.length ? s.anchor : null)
  measure()
  invalidate()
}

function openLetter(done: () => void) {
  s.letter = showBerkeley(s.fx, invalidate, () => {
    s.letter = undefined
    s.last = performance.now()
    done()
    invalidate()
  })
}

function finish(change?: Change) {
  const discovery = pendingDiscovery(s.index)
  completeLevel(s.index)
  chamberStage.clearStage()
  s.time(0, 4)
  const showChoices = () => {
    $('completion').hidden = false
  }
  function matched() {
    if (isExperiment(s.level)) {
      s.vessel.setMode('complete', s.az)
      s.cues.finish(false)
    }
    sound('contact', 0.13)
    sound('victory')
  }
  function done() {
    controls()
    hud.markDiscovery(discovery)
    if (s.build?.firstPart) {
      $('completion').hidden = true
      hud.dialogue('rho_placed', showChoices)
    } else if (s.level.workshop) {
      $('completion').hidden = true
      hud.dialogue('draft_done', showChoices)
    } else if (change?.closed) {
      $('completion').hidden = true
      hud.dialogue('track_return', showChoices, { track: experimentId(change.closed) })
    } else if (s.state.steps.at(-1)?.[0] === 'theorem') {
      $('completion').hidden = true
      hud.dialogue('theorem_complete', showChoices)
    } else showChoices()
  }

  // Capture the displayed target before the solved state retires its tile.
  // In the Synth the result is already on the workbench.
  if (s.build?.draft && s.level.workshop) {
    const target = $('trayLabels').querySelector('[data-section="target"] .trayParticle')
    s.victory.matchDraft(s.level.goal, s.build.draft, target && hud.center(target), matched, done)
  } else if (change?.node) {
    const from = hud.samplePosition(change.node)
    s.victory.play(s.level.goal, from, hud.center($('target')), matched, done)
  } else {
    sound('contact')
    done()
  }
}

// The menu tools need a chamber and a palette, but don't start a lesson.
function openTool() {
  s.index = resumeEntry()?.index ?? levels.length - 1
  s.state = fresh()
  s.level = {
    ...prepareLevel(levels[0]),
    lesson: undefined,
    title: 'Particle Synth',
    workshop: false,
    control: 'synth',
    givens: [],
    seed: undefined,
  }
  s.lab = makeLab(s.level)
  s.proof = experiment(s.level, s.lab, s.inventory)
  measure()
  s.tracks.root.visible = false
  s.vessel.power('standby')
  $('goal').hidden = true
  if (s.view === 'synth') {
    $('title').textContent = s.level.title
    document.title = 'Spacetime · ' + s.level.title
    synth.openEditor()
    if (preview) {
      s.build?.set(preview.initial, false)
      if (preview.id === 'complex') s.build?.setSaved(campaign.models ?? [], preview.initial)
      synth.refreshBuilder()
    }
  } else {
    $('rail').hidden = $('deck').hidden = true
    if (s.view === 'experiments') hud.showLevels()
    else hud.showBook()
  }
}

function selectLevel(i: number, restart = false) {
  if (s.look || !levels[i] || s.busy() || missing(levels[i]).length) return
  synth.requestSynthExit(() => enterLevel(i, restart))
}

function switchView(view: GameView) {
  s.view = view
  const url = new URL(location.href)
  url.searchParams.set('view', view)
  url.hash = ''
  history.replaceState(null, '', url)
}

function browseExperiments() {
  switchView('experiments')
  openTool()
}

function enterLevel(i: number, restart: boolean) {
  // Verify the whole attempt before replacing the active chamber or save.
  const level = prepareLevel(levels[i])
  const lab = makeLab(level)
  const inventory: Collection = new Map()
  const proof = experiment(level, lab, inventory)
  const state = (!restart && campaign.states[level.id]) || fresh(level)
  if (!Array.isArray(state.steps) || !state.steps.every((step, at) => proof.apply(step, at))) {
    if (!s.proof) browseExperiments()
    hud
      .modal('Could not resume')
      .append(
        element(
          'p',
          'The saved proof could not be verified. Restart this experiment or choose another.',
        ),
      )
    hud.action('Experiments', hud.showLevels, 'neutral')
    hud.action('Restart level', () => selectLevel(i, true), 'danger')
    return
  }
  s.victory.clear()
  reticle.clear()
  if (s.view !== 'chamber') {
    switchView('chamber')
    $('rail').hidden = $('deck').hidden = false
  }
  if (previewExperiment) {
    const url = new URL(location.href)
    if (level.previewTitle) url.searchParams.set('experiment', level.id)
    else url.searchParams.delete('experiment')
    history.replaceState(null, '', url)
  }
  hud.markDiscovery()
  if (s.suspended) {
    lens.releaseInspection(s.suspended.inspection, s.suspended.event)
    s.suspended.event.laws?.dispose()
    s.suspended.event.det.dispose()
    s.suspended = null
  }
  if (s.build) synth.closeEditor()
  if (s.slide) synth.settleBench()
  hud.hideNotice()
  if (s.reading) {
    s.reading.laws?.dispose()
    s.reading.det.dispose()
    s.reading = null
  }
  s.dialog.close()
  hud.dismiss()
  s.transfer.clear()
  chamberStage.clearStage()
  if (s.drag) input.clearDrag()
  s.mouse.x = -1000
  s.wheel.clear()
  s.az = 0
  s.tracks.reset()
  s.index = i
  s.level = level
  s.lab = lab
  s.inventory = inventory
  s.proof = proof
  s.state = beginLevel(levels[i], state, restart)
  document.body.classList.toggle('tips', !s.state.tipsOff)
  s.w = 0
  measure()
  if (s.level.virtuals) s.ignition ??= zeroPoint(s.renderer, s.camera, s.vessel.steelwork, s.fx)
  s.strip.replaceChildren()
  s.az = chamberStage.trackAngle(s.proof.current())
  s.tracks.draw(s.proof, s.az, 0, true)
  s.state.solved = s.objectivesMet()
  if (s.state.solved) completeLevel(s.index)
  else chamberStage.restoreStage()
  drawProof()
  $('number').textContent = s.level.id
  $('title').textContent = s.level.title
  document.title = 'Spacetime · ' + s.level.title
  s.time(FLIGHT_DURATION, s.state.solved ? 4 : -1)
  controls()
  const firstDraft = !!s.level.lesson?.firstPart
  function beginAssignment() {
    const firstLight = firstDraft && (!campaign.chamberLit || restart)
    if (firstLight) campaign.chamberLit = true
    s.vessel.power(firstLight ? 'start' : firstDraft || isExperiment(s.level) ? 'on' : 'standby')
    if (firstLight) sound('spin-up', 0.195)
    persist()
    if (s.level.workshop && (!firstDraft || s.state.solved)) synth.openEditor('lesson')
    else if (!s.state.solved) hud.teach('enter', true)
    if (!s.state.solved && !firstDraft && s.level.control !== 'beam') hud.dialogue('entry')
    invalidate()
  }
  // The first visit can also start in the experiment picker. Restarting 0.01
  // replays the full introduction including the Berkeley letter.
  if (firstDraft && (!campaign.chamberLit || restart)) openLetter(beginAssignment)
  else beginAssignment()
}

function submitFrame(gl: WebGL2RenderingContext, now: number) {
  submittedAt = now
  submitted = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
  gl.flush()
}

function paint(now: number) {
  frame = 0
  if (!s.ready) return
  const gl = s.renderer.getContext() as WebGL2RenderingContext
  if (submitted) {
    if (gl.clientWaitSync(submitted, 0, 0) === gl.TIMEOUT_EXPIRED) {
      if (now - submittedAt > 120) s.softNow = true
      request()
      return
    }
    gl.deleteSync(submitted)
    submitted = null
  }
  const intro = s.letter?.(s.renderer, s.w, s.h, now)
  if (intro === 'page') return
  if (intro === 'space') {
    submitFrame(gl, now)
    request()
    return
  }
  if (s.slide && (s.play || (s.look && !s.reading))) synth.settleBench()
  if (s.look && !s.slide) lens.focusFrame(now)
  const dt = clamp((now - s.last) / 1000, 0, 0.42)
  s.last = now
  boomEvent.stepReturn(dt)
  if (s.vessel.updateMode(now)) invalidate()
  if (!s.reading && !s.look && !s.play && !s.build && s.cues.animate(now, false)) invalidate()
  const elapsed = s.play ? Math.max(0, (now - s.play.started) / 1000) : 0
  if (s.play) {
    if (s.play.motion !== 'empty' && s.play.trail && now - submittedAt > 260) s.softNow = true
    boomEvent.advance(s.play, elapsed)
    s.dirty = true
    request()
  }
  chamberStage.stepTurn(now)
  if (s.needPick && !s.dirty && !s.reading && !s.look) {
    s.needPick = false
    chamberStage.pickChamber()
  }
  if (!s.dirty && !s.reading?.running && !s.reading?.laws && !s.look && !s.build) return
  s.dirty = false
  if (s.look) {
    lens.drawInspection(now)
  } else if (s.reading?.laws && !s.build) {
    const active = s.reading.laws.active
    s.reading.laws.draw(s.renderer, dt, s.w, s.h, s.reading.hit, s.reading.det.camera, () =>
      boomEvent.drawEvent(dt),
    )
    if (active && !s.reading.laws.active) s.reading.hit = null
    if (active && !s.drag && !s.slide && !s.dialog.open && !$('clearDialog').open)
      boomEvent.readTrack(boomEvent.overEvent())
    request()
  } else if (s.reading && !s.build) boomEvent.drawEvent(dt)
  else if (s.slide && s.suspended) {
    const { inspection, event } = s.suspended
    const { eye, model, world, z, pull } = inspection
    if (eye.aspect !== s.w / s.h) {
      inspection.item.ball.getWorldPosition(model.root.position)
      focusResult(inspection, event.laws?.detector?.camera ?? event.det.camera, s.w, s.h)
    }
    model.animate(eye, now * 0.001, pull)
    s.focus(z, world, eye, !!event.selection?.outcome.virtual)
  } else if (s.build && !s.slide) synth.paintBuilder(now, s.build)
  else chamberStage.drawChamber(elapsed)
  if (s.slide) synth.travel(now)
  if (s.look?.source !== 'compare' && s.transfer.draw(s.renderer, s.camera, s.w, s.h, now))
    invalidate()
  if (s.victory.draw(s.renderer, s.camera, s.w, s.h, now)) invalidate()
  submitFrame(gl, now)
}

// Dialog, menu, and footer button bindings.
$('close').onclick = () => s.dialog.close()
s.dialog.onclose = () => {
  if (!s.dialog.open && (s.view === 'experiments' || s.view === 'discoveries'))
    location.replace('./')
}
s.dialog.onclick = (e) => {
  if (e.target === s.dialog) {
    const r = s.dialog.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      s.dialog.close()
  }
}
$('back').onclick = () => lens.depth(0)
$('advance').onclick = hud.nextLevel
$('retry').onclick = () => selectLevel(s.index, true)
$('run').onclick = () => boomEvent.start()
$('clear').onclick = () => {
  if ($('clear').hidden) return
  confirmDiscard('chamber', () => {
    chamberStage.clearStage()
    chamberStage.saveStage()
    controls()
    chamberStage.updateStagingHint()
  })
}
$('exit').onclick = () => {
  boomEvent.chamber()
  chamberStage.updateStagingHint()
}
$('collect').onclick = boomEvent.collect
$('gameMenu').querySelector('a')!.onclick = (event) => {
  if (
    !synth.leavingLosesDraft() ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    event.altKey
  )
    return
  event.preventDefault()
  $('gameMenu').hidePopover()
  synth.requestSynthExit(() => {
    window.removeEventListener('beforeunload', synth.warnOnUnload)
    location.assign('./')
  })
}
$('gameMenu').addEventListener(
  'click',
  (e) => {
    if (e.target instanceof Element && e.target.closest('button')) $('gameMenu').hidePopover()
  },
  true,
)
$('restart').onclick = () => {
  if (s.level.workshop || !s.state.steps.length || s.state.solved) return selectLevel(s.index, true)
  hud
    .modal('Restart ' + s.level.title + '?')
    .append(
      element(
        'p',
        'Reset this level’s particles and run count. Your discoveries and best scores stay unlocked.',
      ),
    )
  hud.action('Restart level', () => selectLevel(s.index, true), 'danger')
}

async function boot() {
  s.renderer = new T.WebGLRenderer({
    canvas: s.canvas,
    antialias: true,
    powerPreference: 'high-performance',
  })
  s.scene = new T.Scene()
  s.camera = new T.PerspectiveCamera(67, 1, 0.003, 32)
  s.lights = [0, 1].map(() => new T.PointLight(0xaaccff, 0, 3.1, 2))
  s.fill = new T.PointLight(0xc5deff, 0.072, 4, 2)
  s.scene.add(...s.lights, s.fill)
  const manager = new T.LoadingManager()
  const textures = new Promise<void>((resolve) => (manager.onLoad = resolve))
  s.fx = assets(invalidate, manager)
  ;[s.vessel] = await Promise.all([
    installVessel(s.scene, s.renderer),
    textures,
    document.fonts.load('600 18px Space'),
    // Track IDs are painted once into WebGL textures.
    document.fonts.load('64px Share').catch(() => null),
  ])
  s.fx.steel = s.vessel.steel
  s.fx.steelNormal = s.vessel.steelNormal
  s.softNow = s.vessel.soft
  s.cache = staticDepth(s.renderer, s.scene, s.camera)
  s.focus = focusPass(s.renderer, s.scene, s.camera)
  s.transfer = transfers(s.fx)
  s.victory = makeVictory(s.fx)
  s.palette = makePalette(s.fx, input.bindTile)
  s.cues = makeGuides(s.scene, s.fx)
  s.tracks = makeTracks(s.scene, s.camera)
  s.ready = true
  watchPhases((now) => {
    if (s.letter) return
    if (s.dialog.open || (!s.build && !s.slide && !s.play && !s.reading?.running))
      s.palette.animate(now, s.softNow && !!submitted)
    if (
      !s.play &&
      !s.look &&
      !s.build &&
      !s.dialog.open &&
      !s.reading?.running &&
      (!s.reading || s.reading.det.animated) &&
      now - submittedAt > (s.softNow ? 125 : 30)
    )
      invalidate()
  })
  for (const b of document.querySelectorAll<HTMLButtonElement>('#toolbar button'))
    b.disabled = false
  if (s.view === 'chamber') {
    const requested = previewExperiment && byId.get(previewExperiment)
    const direct = requested && requested.previewTitle && !missing(requested).length
    const entry = direct ? requested : resumeEntry()
    if (entry) selectLevel(entry.index, !!direct && campaign.states[entry.id]?.solved)
    else browseExperiments()
  } else openTool()
  new ResizeObserver(measure).observe(s.stage)
  s.loading.hidden = true
  if (location.hash === '#compare') lens.compare()
  window.addEventListener('hashchange', () => {
    if (location.hash === '#compare') lens.compare()
  })
}

for (const b of document.querySelectorAll<HTMLButtonElement>('#toolbar button')) b.disabled = true
s.time(FLIGHT_DURATION, -1)

export function startGame(initial: GameView) {
  s.view = initial
  boot().catch((e) => {
    console.error(e)
    s.loading.textContent = 'The chamber could not open. ' + e.message
  })
}
