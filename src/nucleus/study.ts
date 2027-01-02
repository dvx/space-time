// Coordinate the campaign, chamber, detector and Synth. Scopes owns proof state.
import * as T from 'three'
import { sound } from '@audio/playback'
import { makeLab } from '@game/reactions'
import { assets } from '@render/orbits'
import { watchPhases } from '@render/phase'
import { loadSteel } from '@render/vessel'
import { zeroPoint } from '@render/zero-point'
import { assetBatch } from '@render/loading'
import { clamp } from '@ui/wheel'

import { createBoomEvent } from './boom/event'
import {
  beginLevel,
  campaign,
  completeLevel,
  currentMain,
  fresh,
  hasUnfinishedWork,
  missing,
  persist,
  pendingDiscovery,
  prepareLevel,
  rememberTool,
  resumeEntry,
} from './campaign/progress'
import { byId, levels, preview, type Entry } from './campaign/levels'
import { isExperiment, usesTrack } from './campaign/tour'
import { focusResult, type Point } from './chamber/inspection'
import { createLens } from './chamber/lens'
import { createChamberStage } from './chamber/stage'
import { intro } from './story/intro/sequence'
import { trackColor } from './chamber/tracks'
import { makeVictory } from './chamber/victory'
import { createInput } from './input'
import { locations } from './locations'
import { playCinematic, recordings } from './cinematic'
import { finishLoading, loading, loadingStage } from './ui/loading'
import { experiment, type Change, type Collection, type Step } from './scopes'
import { createSession, FLIGHT_DURATION, type GameView } from './session'
import { createSynthController } from './synth/controller'
import { transfers } from './synth/transfers'
import { consoleLayout } from './synth/workbench'
import { prepareTransmission } from './ui/transmission'
import { renderControls, renderInventory } from './ui/controls'
import { confirmDiscard } from './ui/discard'
import { $, activeModal, element } from './ui/dom'
import { createHud } from './ui/hud'
import { makePalette } from './ui/palette'
import { createResultNav } from './ui/pick-arrows'
import { renderScale, sizeScene } from './ui/render-scale'
import { reticle } from './ui/reticle'

let requestedExperiment = new URLSearchParams(location.search).get('experiment')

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
  resizeScene()
}

function resizeScene() {
  sizeScene(s.renderer, s.w, s.h)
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
  visitQuarters,
  mainMenu: () => location.assign('./'),
  bindTile: (b, key, target) => input.bindTile(b, key, target),
})

const rooms = locations(s)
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

// Committing and replaying experiments share the same proof engine.
function drawProof(change?: Change) {
  if (!s.level) throw new Error('Cannot draw a proof outside an experiment')
  const slot = renderInventory(
    {
      level: s.level,
      proof: s.proof,
      palette: s.palette,
      bindTile: input.bindTile,
      visit: chamberStage.visit,
    },
    change,
  )
  s.hoveredTrack = undefined
  s.cues.rings(s.proof.tracks.length === 1 && !s.state.solved)
  const active = s.proof.current()
  const mode = active.assumption ? 'cd' : 'normal'
  const hue = trackColor(active)
  document.body.style.setProperty('--track-color', hue)
  const complete = s.state.solved && usesTrack(s.level)
  $('completion').hidden = !complete
  const shifting = s.vessel.setMode(complete ? 'complete' : mode, s.az, false, hue)
  // Loading a level restores the lights without a track transition.
  if (shifting && change) sound(!active.assumption || change.closed ? 'spin-down' : 'spin-up')
  document.body.dataset.mode = mode
  invalidate()
  return { shifting, slot }
}

function record(step: Step, origin?: Point) {
  if (s.state.solved) return false
  const change = s.proof.apply(step)
  if (!change) return false
  if (!change.duplicate) s.state.steps.push(step)
  if (change.opened || change.closed) chamberStage.clearStage()
  hud.dismiss()
  const { shifting, slot } = drawProof(change)
  const complete = s.objectivesMet()
  if (!complete && change.node) rememberTool(change.node.rule)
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
  if (!change.closed && !complete) hud.teach('move', change)
  return true
}

function controls() {
  if (!s.ready || !s.state) return
  const staged = s.actors.filter((o) => !o.temp)
  showResultNav(s.reading?.selection, boomEvent.pickCount())
  renderControls({
    mapLocked: s.view === 'synth',
    synthLocked: s.view === 'quarters' && !campaign.chamberLit,
    level: s.level,
    state: s.state,
    reading: s.reading,
    staged,
    build: !!s.build,
    drag: !!s.drag,
    look: !!s.look,
    play: !!s.play,
    busy: s.busy(),
    runMode: s.runMode(),
  })
  if (!s.level) {
    s.canvas.style.cursor = 'default'
    measure()
    invalidate()
    return
  }
  if (s.level.workshop) $('completion').hidden = !s.state.solved || s.victory.active
  s.tracks.root.visible = !!s.level?.virtuals && !s.look && !s.reading && !s.build
  if (s.look || s.reading || !usesTrack(s.level)) s.cues.hide()
  else if (s.play) s.cues.launch()
  else s.cues.show(staged, staged.length ? s.anchor : null)
  measure()
  invalidate()
}

function finish(change?: Change) {
  if (!s.level) return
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
    $('completion').hidden = true
    hud.teach('complete', change, showChoices)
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

function openTool() {
  s.state = fresh()
  $('goal').hidden = $('completion').hidden = true
  if (s.view === 'synth') {
    $('number').textContent = ''
    $('title').textContent = 'Particle Synth'
    document.title = 'Spacetime · Particle Synth'
    synth.openEditor()
    if (preview) {
      s.build?.set(preview.initial, false)
      if (preview.revealInitial) s.build?.setSaved(campaign.models ?? [], preview.initial)
      synth.refreshBuilder()
    }
  } else {
    $('deck').hidden = true
    $('mainMenu').disabled = false
    if (s.view === 'experiments') hud.showLevels()
    else hud.showBook()
  }
}

function selectLevel(i: number, restart = false) {
  const entry = levels[i]
  if (loading() || s.look || !entry || s.busy() || missing(entry).length) return
  synth.requestExit(() => assignmentScene(entry, restart)?.())
}

// Preloading never enters an assignment. Commit Orientation only after arrival or Skip.
function assignmentScene(entry: Entry, restart = false) {
  if (entry.id === intro.start && (restart || !campaign.states[entry.id])) {
    return () => playCinematic(s, recordings.arrival, () => enterQuarters(entry, restart)?.())
  }
  if (entry.location === 'quarters') return enterQuarters(entry, restart)
  // Next, Discoveries and campaign reloads follow the same rule as the map.
  return enterLab(entry, restart || !hasUnfinishedWork(entry.id))
}

function visitQuarters() {
  if (loading() || s.look || s.busy()) return
  synth.requestExit(() => enterQuarters())
}

function switchView(view: GameView, entry?: Entry) {
  s.view = view
  const url = new URL(location.href)
  url.searchParams.set('view', view)
  if (entry && requestedExperiment) url.searchParams.set('experiment', entry.id)
  else url.searchParams.delete('experiment')
  url.hash = ''
  history.replaceState(null, '', url)
}

function browseExperiments() {
  switchView('experiments')
  openTool()
}

function leaveAssignment() {
  s.victory.clear()
  reticle.clear()
  $('deck').hidden = false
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
  s.panels.close()
  hud.dismiss()
  s.transfer.clear()
  chamberStage.clearStage()
  if (s.drag) input.clearDrag()
  s.mouse.x = -1000
  s.wheel.clear()
  s.az = 0
  if (s.level) s.tracks.reset()
  s.assignment = undefined
  s.level = undefined
  s.last = performance.now()
  s.needPick = false
  s.strip.replaceChildren()
  $('completion').hidden = true
}

function enterQuarters(entry?: Entry, restart = false) {
  switchView('quarters', entry)
  leaveAssignment()
  // Travel alone must never start or complete a campaign assignment.
  if (entry) {
    s.assignment = entry
    const saved = !restart && campaign.states[entry.id]
    s.state = beginLevel(entry, saved || fresh(entry), restart)
  } else {
    s.state = fresh()
    campaign.location = 'quarters'
    persist()
  }
  $('number').textContent = entry?.id ?? '-.--'
  $('title').textContent = entry?.title ?? 'Quarters'
  document.title = 'Spacetime · ' + $('title').textContent
  document.body.classList.remove('tips')
  controls()
  if (entry) return () => hud.dialogue('entry', () => hud.tip('map', entry.quest, true))
}

function enterLab(entry: Entry, restart: boolean) {
  const saved = !restart && campaign.states[entry.id]
  const state = saved || fresh(entry)
  // Verify the whole attempt before replacing the active chamber or save.
  const level = prepareLevel(entry)
  const lab = makeLab(level)
  const inventory: Collection = new Map()
  const proof = experiment(level, lab, inventory)
  if (!Array.isArray(state.steps) || !state.steps.every((step) => proof.apply(step))) {
    if (!s.proof) browseExperiments()
    hud.modal('Could not resume').append(element('p', 'Restart this experiment or choose another.'))
    hud.action('Experiments', hud.showLevels)
    hud.action('Restart level', () => selectLevel(entry.index, true), 'emergency')
    return
  }
  switchView('chamber', entry)
  leaveAssignment()
  document.title = 'Spacetime · ' + entry.title
  s.assignment = entry
  s.state = beginLevel(entry, state, restart)
  s.level = level
  s.canvas.style.cursor = 'grab'
  s.lab = lab
  s.inventory = inventory
  s.proof = proof
  document.body.classList.toggle('tips', !s.state.tipsOff)
  s.w = 0
  measure()
  if (s.level.virtuals) s.ignition ??= zeroPoint(s.renderer, s.camera, s.vessel.steelwork, s.fx)
  s.az = chamberStage.trackAngle(s.proof.current())
  s.tracks.draw(s.proof, s.az, 0, true)
  s.state.solved = s.objectivesMet()
  if (s.state.solved) completeLevel(s.index)
  else chamberStage.restoreStage()
  drawProof()
  $('number').textContent = s.level.id
  $('title').textContent = s.level.title
  s.time(FLIGHT_DURATION, s.state.solved ? 4 : -1)
  controls()
  const firstLight = level.workshop === 'place' && (!campaign.chamberLit || restart)
  s.vessel.power(firstLight ? 'start' : level.workshop === 'save' ? 'standby' : 'on')
  if (firstLight) {
    campaign.chamberLit = true
    sound('spin-up', 0.195)
    persist()
  }
  invalidate()
  if (level.workshop === 'save' || (level.workshop && state.solved)) synth.openEditor('lesson')
  else return () => hud.teach('enter')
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
  const cinematic = s.cinematic?.draw(s.renderer, s.w, s.h, now)
  if (cinematic === 'idle') return
  if (cinematic === 'drawn') {
    submitFrame(gl, now)
    request()
    return
  }
  const dt = clamp((now - s.last) / 1000, 0, 0.42)
  s.last = now
  if (!s.level) {
    if (s.panels.open) return
    if (s.build && !s.slide) synth.paintBuilder(now, s.build)
    else if (s.view === 'quarters') {
      rooms.drawHome(dt)
      request()
    } else s.renderer.clear()
    if (s.slide) synth.travel(now)
    submitFrame(gl, now)
    return
  }
  if (s.slide && (s.play || (s.look && !s.reading))) synth.settleBench()
  if (s.look && !s.slide) lens.focusFrame(now)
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
    if (active && !s.drag && !s.slide && !activeModal()) boomEvent.readTrack(boomEvent.overEvent())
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
  if (s.transfer.draw(s.renderer, s.camera, s.w, s.h, now)) invalidate()
  if (s.victory.draw(s.renderer, s.camera, s.w, s.h, now)) invalidate()
  submitFrame(gl, now)
}

// Dialog and footer button bindings.
s.panels.onClose(() => {
  s.wheel.hold()
  if (!s.ready || loading() || s.panels.open || s.cinematic) return
  if (s.view === 'experiments' || s.view === 'discoveries') s.hooks.mainMenu()
  else invalidate()
})
$('advance').onclick = hud.nextLevel
$('retry').onclick = () => selectLevel(s.index, true)
$('run').onclick = () => boomEvent.start()
$('restart').onclick = () => confirmDiscard('restart', () => selectLevel(s.index, true))
$('exit').onclick = () => {
  if (s.look) return lens.depth(0)
  if (s.reading?.laws?.active) return boomEvent.toggleLaws()
  boomEvent.chamber()
  chamberStage.updateStagingHint()
}
$('collect').onclick = boomEvent.collect
$('mainMenu').onclick = () => {
  if ($('mixer').open) $('mixer').api.close()
  if (s.view === 'discoveries' && $('reader').open) return $('reader').api.close()
  if (s.view === 'experiments' && $('mapDialog').open) return $('mapDialog').api.close()
  confirmDiscard(synth.draftWarning() ? 'menuDraft' : 'menu', s.hooks.mainMenu)
}

export async function initializeGame(showMenu: () => void) {
  // Three's loaders share images and file buffers across the station, flight and menu.
  T.Cache.enabled = true
  await loadingStage('Loading particles and materials')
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
  const { manager, loaded } = assetBatch()
  s.fx = { ...assets(invalidate, manager), ...loadSteel(manager) }
  await Promise.all([
    loaded,
    document.fonts.load('600 18px Space'),
    // Track IDs are painted once into WebGL textures.
    document.fonts.load('64px Share').catch(() => null),
  ])
  s.transfer = transfers(s.fx)
  s.victory = makeVictory(s.fx)
  s.palette = makePalette(s.fx, input.bindTile)
  measure()
  await rooms.prepare()

  await loadingStage('Preparing Particle Synth')
  synth.prepare()

  await loadingStage('Preparing transmissions')
  await prepareTransmission()
  await finishLoading(s.renderer)

  s.hooks.mainMenu = () => {
    if (!s.ready) return
    s.ready = false
    s.cinematic?.stop()
    requestedExperiment = null
    window.removeEventListener('beforeunload', synth.warnOnUnload)
    lens.leave('switch')
    leaveAssignment()
    showMenu()
  }
  input.install({ hud, chamberStage, lens, boomEvent, synth })
  watchPhases((now) => {
    if (!s.ready || s.cinematic || (s.view === 'quarters' && !s.build)) return
    if (s.panels.open || (!s.build && !s.slide && !s.play && !s.reading?.running))
      s.palette.animate(now, s.softNow && !!submitted)
    if (
      !s.play &&
      !s.look &&
      !s.build &&
      !s.panels.open &&
      !s.reading?.running &&
      (!s.reading || s.reading.det.animated) &&
      now - submittedAt > (s.softNow ? 125 : 30)
    )
      invalidate()
  })
  new ResizeObserver(measure).observe(s.stage)
  renderScale.addEventListener('valuecommit', resizeScene)
}

export function openView(initial: GameView) {
  s.view = initial
  s.ready = true
  s.time(FLIGHT_DURATION, -1)
  measure()
  if (initial !== 'chamber' && initial !== 'quarters') return openTool

  const requested = requestedExperiment && byId.get(requestedExperiment)
  if (requested && !missing(requested).length)
    return assignmentScene(requested, campaign.states[requested.id]?.solved)

  // Continue and reload follow Next Assignment, even when leaving from Quarters.
  const main = currentMain()
  if (main) return assignmentScene(main)

  const entry = resumeEntry()
  // A visit home can resume an existing assignment there, never start a new one.
  if (initial === 'quarters' || (campaign.selected && campaign.location === 'quarters')) {
    if (entry?.location !== 'quarters' || !campaign.states[entry.id]) return enterQuarters()
  }
  return entry ? assignmentScene(entry) : browseExperiments
}
