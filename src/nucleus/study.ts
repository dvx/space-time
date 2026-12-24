// Coordinate the campaign, chamber, detector and Synth. Scopes owns proof state.
import * as T from 'three'
import { wrap, makeLab, identity as tag, formulaOf, type Lab } from '@game/reactions'
import { confirmDiscard } from './discard'
import { materialHint } from './experiment-lessons'
import {
  readings,
  outcomeLabel,
  materialize,
  type Material,
  emptyRun,
  previewShape,
  type Outcome,
  type EventRow,
} from './boom'
import { type Formula } from '@logic/formula'
import { sound, holdParticle, releaseParticle, hoverDrop, dropParticle } from '@audio/playback'
import { staticDepth } from '@render/depth'
import { makeDetector, isEndpoint, type DetectorHit } from '@render/detector'
import { focusPass } from '@render/focus'
import { clamp, Wheel } from '@ui/wheel'
import { particleName } from '@game/particle-names'
import { makeModel, type ParticleRegion } from '@render/nucleus'
import { assets, tint, pos, shot, spacing } from '@render/orbits'
import { stagedParticle } from './staged'
import { watchPhases, chooseEffect } from '@render/phase'
import { installVessel } from '@render/vessel'
import { zeroPoint } from '@render/zero-point'
import { zoomPlot } from '@ui/zoom-plot'

import { campaign, completeLevel, persist, unlocks, gate, fresh, type Progress } from './campaign'
import { construction, transfers, type SynthItem, type SynthProposal } from './construction'
import { renderInventory, renderControls } from './controls'
import { makeTracks, trackColor } from './tracks'
import { makeVictory } from './victory'
import { clock } from './dial'
import { discoveries, pendingDiscovery, rememberReaction } from './discoveries'
import { lawView } from './law-view'
import { $, element, type DialogAction } from './dom'
import { renderGuide } from './guide'
import { makeGuides, type Placement } from './guides'
import { reticle } from './reticle'
import {
  ease,
  setChamberCamera,
  focusResult,
  placeInspection,
  containsParticle,
  inspectionBounds,
  type Point,
  type Inspection,
  type Actor,
  type Sample,
} from './inspection'
import { isExperiment, levels, mainCount, type Level } from './levels'
import { makePalette } from './palette'
import {
  bend,
  experiment,
  type Step,
  type Experiment,
  type Run,
  type RunMode,
  type Change,
  type Collection,
  type Frame,
} from './scopes'
import {
  renderEditorControls,
  renderPreview,
  renderDrawer,
  explainModelPart,
  forms,
  rememberModel,
  savedModels,
  fromLibrary,
  type EditorPurpose,
  type Builder,
} from './synth-panel'
import { explainWorkshop, explainExperiment, type LessonEvent } from './teaching'
import { consoleLayout, type WorkbenchTextures } from './workbench'
import { scene as dialogueScene, speak, type Beat } from './dialogue'
import { tutorialMarkup, tutorialText } from './tutorial'
import { showBerkeley } from './berkeley'

interface Reading {
  det: ReturnType<typeof makeDetector>
  laws: ReturnType<typeof lawView>
  row: EventRow
  outcomes: Outcome[]
  selection?: { index: number; outcome: Outcome; hasNewDraft: boolean }
  returning?: { outcome: Outcome; progress: number }
  t: number
  running: boolean
  yaw: number
  pitch: number
  orbit: T.Quaternion
  hit: DetectorHit | null
  origin: Point | null
  first: boolean
}
type Flight = BeamFlight | { motion: 'empty'; started: number }
interface BeamFlight {
  row: Run
  started: number
  pan: number
  from: number
  motion: RunMode
  inputs: Placement[]
  impact: number
  trail?: ReturnType<typeof shot>
  flashed?: boolean
}
type DragSource =
  | { type: 'drawer' }
  | { type: 'move'; obj: Actor; key: string }
  | { type: 'tile'; key: string; target: boolean }
  | { type: 'rotate'; hit?: DetectorHit | null; awaitEvent?: boolean }
  | { type: 'look'; inside: boolean; cloud: boolean; part?: ParticleRegion | null }
  | { type: 'build'; part: SynthItem }
type Drag = DragSource &
  Point & {
    id: number
    moved: boolean
    holdTimer?: number
    holding?: boolean
    insideDrop?: boolean
    preview?: Map<{ key: string }, Placement>
  }

type GameView = 'chamber' | 'synth' | 'experiments' | 'discoveries'
let view: GameView
let level: Level, lab: Lab, state: Progress, index: number, proof: Experiment
const settling = new Set<Actor>()
const canvas = $('chamber'),
  stage = $('stage'),
  loading = $('loading')
const extract = $('resultActions')
const creator = $('creator')
const panel = $('phasePanel')
const plot = zoomPlot(panel)
const resolved = () => look && look.goal > 0 && look.z > 0.6
const reduced = matchMedia('(prefers-reduced-motion: reduce)')

const mix = T.MathUtils.lerp
const wheel = new Wheel()
const mouse = { x: -1000, y: -1000 }
const time = clock(),
  inventory: Collection = new Map()
const dialog = $('dialog')
const experimentMode = () =>
  actors.length === 1 ? 'solo' : actors.length === 2 ? 'collision' : null
let delivering = false
const busy = () => !!play || !!reading?.running || !!reading?.returning || delivering || victory?.active
const capacity = () => (level.control === 'beam' ? 1 : 2)
const canAdd = () =>
  isExperiment(level) && level.control !== 'orientation' && !state.solved && actors.length < capacity()
const flight = 1.5,
  spread = 2.08,
  detectorMargin = 46
const stagedByTrack = new Map<number, string[]>()
let tracks: ReturnType<typeof makeTracks>,
  victory: ReturnType<typeof makeVictory>,
  palette: ReturnType<typeof makePalette>,
  cues: ReturnType<typeof makeGuides>,
  anchor = 0,
  reading: Reading | null = null
const rack = $('rack'),
  strip = $('palette')
let scene: T.Scene, camera: T.PerspectiveCamera, renderer: T.WebGLRenderer
let vessel: Awaited<ReturnType<typeof installVessel>>,
  ignition: ReturnType<typeof zeroPoint>,
  cache: ReturnType<typeof staticDepth>,
  focus: ReturnType<typeof focusPass>
let fx: WorkbenchTextures, lights: T.PointLight[], fill: T.PointLight
let letter: ReturnType<typeof showBerkeley> | undefined
let submitted: WebGLSync | null = null,
  softNow = false,
  submittedAt = 0
let w = 1,
  h = 1,
  az = 0
let layout = consoleLayout(w, h)
const stageOrigin = { x: 0, y: 0 }
const actors: Actor[] = []
let ready = false,
  hover: Actor | null = null,
  hoveredTrack: Frame | undefined,
  drag: Drag | null = null
let look: Inspection | null = null,
  play: Flight | null = null,
  turn: { from: number; by: number; start: number } | null = null,
  frame = 0,
  last = 0
let dirty = true,
  needPick = false,
  readyAfter = 0
function invalidate() {
  dirty = true
  request()
}
function request() {
  if (!frame) frame = requestAnimationFrame(paint)
}
function measure() {
  // The canvas fills the stage. Read its origin here so dragging never
  // forces a layout of the moving drawer just to translate pointer events.
  const rect = stage.getBoundingClientRect()
  stageOrigin.x = rect.left
  stageOrigin.y = rect.top
  const x = Math.round(rect.width),
    y = Math.round(rect.height)
  const drafting = !!(build || slide)
  const resized = x !== w || y !== h
  if (!x || !y || (!resized && drafting === layout.drafting)) return
  w = x
  h = y
  layout = consoleLayout(w, h, drafting)
  const style = document.body.style
  style.setProperty('--tray-height', layout.drawer + 'px')
  if (!resized) return
  style.setProperty('--ui', layout.unit + 'px')
  style.setProperty('--deck-height', layout.deck + 'px')
  style.setProperty('--tray-pitch', layout.pitch + 'px')
  style.setProperty('--pick-size', layout.pickSize + 'px')
  style.setProperty('--target-size', layout.targetSize + 'px')
  camera.aspect = w / h
  camera.fov = T.MathUtils.radToDeg(
    2 * Math.atan(Math.max(0.62, (level?.virtuals ? 1.08 : 0.79) / camera.aspect)),
  )
  camera.updateProjectionMatrix()
  renderer.setDrawingBufferSize(w, h, Math.min(2, devicePixelRatio || 1))
  invalidate()
}

function placeCamera() {
  setChamberCamera(camera, fill, az, look)
}

function spawn(id: string, angle: number): Actor {
  const key = formulaOf(id),
    node = inventory.get(id)
  const ball = stagedParticle(key, fx, !!node?.deps.length)
  ball.position.copy(pos(angle))
  scene.add(ball)
  const item = { ball, key, id, node, angle, lane: 0, x: 0, y: 0, px: 0, visible: false, grow: 1 }
  actors.push(item)
  return item
}

function remove(o: Actor) {
  if (!o) return
  if (hover === o) highlight(null)
  o.ball.userData.dispose()
  actors.splice(actors.indexOf(o), 1)
}
const v = new T.Vector3()
function updateActor(o: Actor) {
  const obj = o.ball
  if (!o.temp) {
    const at = drag?.preview?.get(o) ?? o
    pos(at.angle, cues.height(at.lane) * spacing, obj.position)
  }
  obj.quaternion.copy(camera.quaternion)
  v.copy(obj.position).applyMatrix4(camera.matrixWorldInverse)
  const depth = -v.z,
    scale = (h * camera.projectionMatrix.elements[5] * 0.5) / Math.max(0.01, depth)
  const r = clamp(0.039 * scale, 7, 24)
  if (settling.has(o) || (drag?.type === 'move' && drag.moved && drag.obj === o)) {
    obj.visible = false
    o.visible = false
    return
  }
  obj.visible = true
  if (look?.item === o) {
    obj.scale.setScalar(look.radius * (1 - look.reveal))
    obj.visible = look.reveal < 1
  } else obj.scale.setScalar((r / scale) * o.grow)
  obj.userData.animate(camera, reduced.matches ? 0 : last * 0.001)
  v.copy(obj.position).project(camera)
  o.x = ((1 + v.x) * w) / 2
  o.y = ((1 - v.y) * h) / 2
  o.px = r
  const delta = Math.abs(wrap(o.angle - az))
  o.visible =
    depth > 0 && o.x > -r && o.y > -r && o.x < w + r && o.y < h + r && delta < 2.06 && o.grow > 0.96
}

function locate() {
  if (play || look || turn || drag || !ready || performance.now() < readyAfter) return null
  let over = null,
    best = Infinity
  for (const o of actors) {
    if (!o.visible) continue
    const d = Math.hypot(o.x - mouse.x, o.y - mouse.y)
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
    !item && tracks.root.visible && !turn && !drag && !play
      ? tracks.hit(mouse.x, mouse.y, w, h)
      : undefined
  if (hit !== hoveredTrack) {
    hoveredTrack = hit
    canvas.style.cursor = hit ? 'pointer' : item ? 'zoom-in' : 'grab'
    invalidate()
  }
}

function highlight(o: Actor | null) {
  if (hover === o) return
  hover?.ball.userData.highlight(false)
  hover = o
  hover?.ball.userData.highlight(true)
  canvas.style.cursor = drag ? 'grabbing' : o ? 'zoom-in' : 'grab'
  invalidate()
}

function dialogue(beat: Beat, onDone?: () => void) {
  if (view !== 'chamber') return onDone?.()
  const scene = dialogueScene(level.id, beat)
  if (scene?.prompt) tip(beat, scene.prompt, true)
  if (!scene?.lines.length || state.dialogue?.includes(beat)) return onDone?.()
  ;(state.dialogue ??= []).push(beat)
  persist()
  speak(scene.lines, onDone)
}

// Only extraction counts as recovery. Finishing the Synth lesson awards no reaction.
function objectivesMet() {
  return level.workshop ? state.model === level.goal : proof.complete()
}

// Committing and replaying experiments share the same proof engine.
function drawProof(change?: Change) {
  renderInventory({ level, state, proof, reading, inventory, palette, bindTile, visit }, change)
  hoveredTrack = undefined
  cues.rings(proof.tracks.length === 1 && !state.solved)
  const active = proof.current()
  const kind = active.kind
  const hue = trackColor(active)
  document.body.style.setProperty('--track-color', hue)
  const complete = state.solved && isExperiment(level)
  $('completion').hidden = !complete
  const shifting = vessel.setMode(complete ? 'complete' : kind, az, reduced.matches, hue)
  // Loading a level restores the lights without a track transition.
  if (shifting && change) sound(kind === 'normal' || change.closed ? 'spin-down' : 'spin-up')
  document.body.dataset.mode = kind
  invalidate()
  return shifting
}

function record(step: Step, origin?: Point) {
  if (state.solved) return false
  const previous = proof.current().id
  const change = proof.apply(step, state.steps.length)
  if (!change) return false
  if (!change.duplicate) state.steps.push(step)
  if (change.opened || change.closed) {
    if (change.opened && previous !== proof.current().id)
      stagedByTrack.set(
        previous,
        actors.map((a) => a.id),
      )
    clearStage()
  }
  dismiss()
  const shifting = drawProof(change)
  if (change.closed && change.node) {
    persist()
    if (!objectivesMet()) restoreStage()
    deliver(change, change.node)
  } else if (objectivesMet()) finish(change)
  else {
    if (!shifting && !change.opened) sound('extract')
    if (!shifting && change.opened?.assumption) sound('contact')
    persist()
  }
  if (proof.tracks.length > 1 && !change.duplicate) face(trackAngle(proof.current()))
  controls()
  if (!change.closed && !state.solved) {
    animateChange(change, origin)
    teach('move')
  }
  return true
}

function trackAngle(frame: Frame) {
  // Keep the last join and its approach in view on completion.
  const offset =
    proof.complete() && frame.id === 0 && proof.tracks.length > 1 ? Math.min(frame.head / 2, 10) : 0
  return T.MathUtils.degToRad(frame.head - offset)
}

function restoreStage(pair?: string[]) {
  const active = proof.current()
  const keys = pair ?? stagedByTrack.get(active.id) ?? []
  stagedByTrack.delete(active.id)
  for (const id of keys) if (inventory.has(id) && canAdd()) spawn(id, az)
  if (actors.length) arrange(launchCenter(trackAngle(active)))
}

// Switching tracks changes which collection is active. The proof itself stays intact.
function visit(id: number) {
  if (busy() || reading || look || drag || build || dialog.open) return
  const next = proof.tracks[id]
  if (!next) return
  if (next.archived || state.solved || next === proof.current()) return face(trackAngle(next))
  const old = proof.current().id
  const step: Step = ['focus', id]
  const change = proof.apply(step, state.steps.length)
  if (!change) return
  stagedByTrack.set(
    old,
    actors.map((a) => a.id),
  )
  clearStage()
  transfer.clear()
  dismiss()
  hideNotice()
  if (level.control !== 'orientation' && state.steps.at(-1)?.[0] === 'focus') state.steps.pop()
  state.steps.push(step)
  drawProof(change)
  restoreStage()
  face(trackAngle(next))
  if (proof.complete()) {
    finish()
    return
  }
  controls()
  persist()
  teach('focus', true)
}

// The menu tools need a chamber and a palette, but don't start a lesson.
function openTool() {
  index = campaign.index
  state = fresh()
  level = {
    ...levels[0],
    title: 'Particle Synth',
    workshop: false,
    control: 'synth',
    givens: [],
    seed: undefined,
  }
  lab = makeLab(level, unlocks)
  proof = experiment(level, lab, inventory)
  measure()
  tracks.root.visible = false
  vessel.power('standby')
  $('goal').hidden = true
  if (view === 'synth') {
    $('title').textContent = level.title
    document.title = 'Spacetime · ' + level.title
    openEditor()
  } else {
    $('rail').hidden = $('deck').hidden = true
    if (view === 'experiments') showLevels()
    else showBook()
  }
}

function selectLevel(i: number, restart = false) {
  if (look || !levels[i] || busy() || gate(i) !== null) return
  requestSynthExit(() => enterLevel(i, restart))
}

function enterLevel(i: number, restart: boolean) {
  victory.clear()
  reticle.clear()
  const fromDialog = dialog.open
  if (view !== 'chamber') {
    view = 'chamber'
    history.replaceState(null, '', '?view=chamber')
    $('rail').hidden = $('deck').hidden = false
  }
  markDiscovery()
  if (suspended) {
    releaseInspection(suspended.inspection, suspended.event)
    suspended.event.laws?.dispose()
    suspended.event.det.dispose()
    suspended = null
  }
  if (build) closeEditor()
  if (slide) settleBench()
  hideNotice()
  if (reading) {
    reading.laws?.dispose()
    reading.det.dispose()
    reading = null
  }
  dialog.close()
  dismiss()
  transfer.clear()
  clearStage()
  if (drag) clearDrag()
  mouse.x = -1000
  wheel.clear()
  az = 0
  tracks.reset()
  stagedByTrack.clear()
  campaign.index = index = i
  level = levels[i]
  if (restart) campaign.states[level.id] = fresh()
  state = campaign.states[level.id] ??= fresh()
  document.body.classList.toggle('tips', !state.tipsOff)
  w = 0
  measure()
  if (level.virtuals) ignition ??= zeroPoint(renderer, camera, vessel.steelwork, fx)
  lab = makeLab(level, unlocks)
  strip.replaceChildren()
  proof = experiment(level, lab, inventory)
  let applied = 0
  for (const step of state.steps) {
    if (!proof.apply(step, applied)) break
    applied++
  }
  state.steps.length = applied
  az = trackAngle(proof.current())
  tracks.draw(proof, az, 0, true)
  state.solved = objectivesMet()
  if (state.solved && campaign.best[level.id] == null) completeLevel(index)
  drawProof()
  $('number').textContent =
    i < mainCount ? 'Ch. ' + level.chapter + ' · ' + level.number : 'Bonus ' + (i + 1 - mainCount)
  $('title').textContent = level.title
  document.title = 'Spacetime · ' + level.title
  time(flight, state.solved ? 4 : -1)
  controls()
  if (restart && campaign.seen) {
    for (const key of Object.keys(campaign.seen))
      if (key.startsWith(level.id + '-')) delete campaign.seen[key]
  }
  const firstDraft = level.control === 'build-rho'
  function beginAssignment() {
    const firstLight = firstDraft && (!campaign.chamberLit || restart)
    if (firstLight) campaign.chamberLit = true
    vessel.power(firstLight ? 'start' : firstDraft || isExperiment(level) ? 'on' : 'standby')
    if (firstLight) sound('spin-up', 0.195)
    persist()
    if (level.workshop && (!firstDraft || state.solved)) openEditor('lesson')
    else if (!state.solved) teach('enter', true)
    if (fromDialog && !build)
      (state.solved ? $('advance') : canvas).focus({ preventScroll: true })
    if (!state.solved && !firstDraft && level.control !== 'beam') dialogue('entry')
    invalidate()
  }
  // The first visit can also start in the experiment picker.
  if (firstDraft && !campaign.chamberLit) openLetter(beginAssignment)
  else beginAssignment()
}

function openLetter(done: () => void) {
  letter = showBerkeley(fx, invalidate, () => {
    letter = undefined
    last = performance.now()
    done()
    invalidate()
  })
}

function finish(change?: Change) {
  const discovery = pendingDiscovery(index)
  completeLevel(index)
  clearStage()
  time(0, 4)
  const showChoices = () => {
    $('completion').hidden = false
    if (!look && !drag && !document.querySelector('dialog[open], :popover-open'))
      $('advance').focus({ preventScroll: true })
  }
  function matched() {
    if (isExperiment(level)) {
      vessel.setMode('complete', az)
      cues.finish(false)
    }
    sound('contact', 0.13)
    sound('victory')
  }
  function done() {
    controls()
    markDiscovery(discovery)
    if (build?.firstPart) {
      $('completion').hidden = true
      dialogue('rho_placed', showChoices)
    } else if (level.control === 'delivery') dialogue('delivery_complete', showChoices)
    else if (change?.closed) dialogue('track_return', showChoices)
    else showChoices()
  }

  // Capture the displayed target before the solved state retires its tile.
  // In the Synth the result is already on the workbench.
  if (build?.draft && level.workshop) {
    const target = $('trayLabels').querySelector('[data-section="target"] .trayParticle')
    victory.matchDraft(level.goal, build.draft, target && center(target), matched, done)
  } else if (change?.node) {
    const from = samplePosition(change.node)
    victory.play(level.goal, from, center($('target')), matched, done)
  } else {
    sound('contact')
    done()
  }
}

// Leave Replay and Next available while the new discovery can be opened from the rail.
let newDiscovery: string | undefined
function markDiscovery(id?: string) {
  newDiscovery = id
  const catalog = $('catalog')
  catalog.toggleAttribute('data-new', !!id)
  catalog.title = id ? 'New discovery' : 'Discoveries'
  catalog.setAttribute('aria-label', catalog.title)
}

let noticeTimer: number | undefined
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

function controls() {
  if (!ready || !state) return
  const staged = actors.filter((o) => !o.temp)
  renderControls({
    level,
    state,
    proof,
    reading,
    index,
    staged,
    build: !!build,
    drag: !!drag,
    look: !!look,
    play: !!play,
    busy: busy(),
    standalone: view === 'synth',
  })
  if (level.workshop) $('completion').hidden = !state.solved || victory.active
  tracks.root.visible = level.virtuals && !look && !reading && !build
  if (look || reading || level.workshop) cues.hide()
  else if (play) cues.launch()
  else cues.show(staged, staged.length ? anchor : null)
  measure()
  invalidate()
}

function clearStage() {
  highlight(null)
  while (actors.length) remove(actors[0])
  turn = null
}

function face(angle: number) {
  if (play || look || reading) return
  highlight(null)
  turn = { from: az, by: wrap(angle - az), start: performance.now() }
  invalidate()
}
// One input always uses the middle rail. Two always approach from opposite
// sides of the same collision point. Preview and launch share the placement.
function launchCenter(view: number) {
  return proof.frames.length > 1 ? view + 0.085 : view
}
function stagingCenter() {
  const frame = proof.current()
  if (frame.parent === null) return launchCenter(az)
  const view = turn ? turn.from + turn.by : az
  const offset = T.MathUtils.radToDeg(wrap(view - T.MathUtils.degToRad(frame.start)))
  if (offset >= bend && offset <= Math.max(140, frame.head - frame.start)) return launchCenter(view)
  const head = trackAngle(frame)
  face(head)
  return launchCenter(head)
}
function plan(items: { key: string }[], center: number): Placement[] {
  const reach = proof.frames.length > 1 ? 0.085 : 0.17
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
  anchor = center
  plan(actors, anchor).forEach(({ angle, lane }, i) => positionItem(actors[i], angle, lane))
  controls()
}

function stageItem(key: string) {
  if (!canAdd() || !inventory.has(key) || play || reading || look) return controls()
  dismiss()
  highlight(null)
  spawn(key, az)
  arrange(stagingCenter())
  teach('stage', true)
}

function unstage(item: Actor) {
  remove(item)
  arrange(anchor)
  updateStagingHint()
}

function updateStagingHint() {
  dismiss()
  teach(actors.length ? 'stage' : 'resume', true)
}

// A single lens opens staged samples, inventory tiles, goals, and products.
function begin(
  item: Actor | Sample,
  goal: number,
  source: Inspection['source'] = 'staged',
  shape?: { key: string; wildcardPath?: string },
  law?: { model: Inspection['model']; name: string },
) {
  if (play || look || !ready || !item || reading?.running) return
  turn = null
  highlight(null)
  const model = law?.model ?? makeModel(shape?.key ?? item.key, fx, shape?.wildcardPath)
  const detector = source === 'result' ? (reading?.laws?.detector ?? reading?.det) : null
  const world = detector?.scene ?? scene
  const eye = detector ? detector.camera.clone(false) : camera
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
  look = inspection
  hideNotice()
  const outcome = reading?.selection?.outcome
  const button = $('collect')
  button.disabled = !outcome?.step
  const destination = outcome?.destination
  if (destination) inspection.approach = { from: 0, elapsed: 0 }
  button.textContent = destination
    ? tutorialText('common', 'return-action', { destination })
    : tutorialText('common', 'extract-action')
  dismiss()
  teach(reading ? 'result' : 'inspect', true)
  if (level.control === 'beam' && reading && item.key === 'A~~') dialogue('rho2')
  if (level.control === 'transfer' && !reading && item.key === 'AB>') dialogue('pion')
  plot.pickChannels()
  canvas.style.cursor = 'zoom-in'
  controls()
  return inspection
}

function inspectTile(key: string, target: boolean, z = 1) {
  if (build || look || reading || play || !ready) return
  const onTrack = !target && actors.find((o) => o.id === key && o.visible)
  if (onTrack) return begin(onTrack, z)
  const origin = target
    ? $('target')
    : Array.from(strip.querySelectorAll<HTMLButtonElement>(':scope > button')).find(
        (b) => b.dataset.key === key,
      )?.firstElementChild
  const rect = origin?.getBoundingClientRect()
  if (!rect) return
  const item = spawn(key, az)
  item.temp = true
  item.ball.scale.setScalar(0.039)
  placeCamera()
  item.ball.updateMatrixWorld()
  const inspection = begin(item, z, target ? 'target' : 'tile')
  if (!inspection) return
  // Project the tile onto the near rail and move it with the lens.
  const anchorPoint = item.ball.position.clone().project(camera)
  anchorPoint.x = (2 * (rect.left + rect.width / 2)) / w - 1
  anchorPoint.y = 1 - (2 * (rect.top + rect.height / 2)) / h
  inspection.from = anchorPoint.unproject(camera)
  inspection.to = item.ball.position.clone()
}

function compare() {
  if (look || busy() || reading || !ready) return
  dialog.close()
  document.body.classList.add('comparing')
  $('compare').hidden = false
  const item = spawn('?QP>', az)
  item.temp = true
  item.ball.scale.setScalar(0.039)
  const inspection = begin(item, 1, 'compare')
  if (!inspection) return
  inspection.z = 1
  inspection.model.fit = 0.265
}
for (const id of ['vcr', 'matrix', 'compareClose'])
  $(id).onclick = () => {
    if (id !== 'compareClose') chooseEffect(id)
    if (look?.source === 'compare') leave()
  }

function releaseInspection({ model, item, radius }: Inspection, event: Reading | null) {
  model.dispose()
  item.ball.traverse((o) => o.layers.set(0))
  item.ball.visible = true
  item.ball.scale.setScalar(radius)
  if ('temp' in item && item.temp) remove(item)
  if (event) {
    event.hit = null
    if (!event.laws?.active) event.det.resolve(null)
  }
}

function leave() {
  if (!look) return
  glowCloud(false)
  reticle.clear()
  if (look.source === 'compare') {
    document.body.classList.remove('comparing')
    $('compare').hidden = true
    if (location.hash === '#compare') history.replaceState(null, '', '?view=chamber')
  }
  // The doors still need the original lens, its particle and the defocused detector.
  if (look !== suspended?.inspection) {
    releaseInspection(look, reading)
    if (reading) {
      reading.laws?.leave()
      reading.selection = undefined
    }
  }
  extract.hidden = panel.hidden = $('aim').hidden = true
  dismiss()
  hideNotice()
  look = null
  readyAfter = performance.now() + 115
  mouse.x = -1000
  canvas.style.cursor = 'grab'
  controls()
  if (!suspended && !reading?.returning) teach(reading ? 'boom' : actors.length ? 'stage' : 'resume', true)
}

function depth(level: number) {
  if (!look || play || slide) return
  const goal = level < 1e-8 ? 0 : clamp(level, 0, 1)
  if (goal === look.goal) return
  if (!goal && reading?.selection?.hasNewDraft) {
    const event = reading
    wheel.hold()
    look.goal = 1
    request()
    return confirmDiscard('boom', () => {
      event.selection = undefined
      depth(0)
    })
  }
  if (look.source === 'staged' && goal < look.z && !look.returning && 'angle' in look.item) {
    look.returning = { start: look.z, angle: az, delta: wrap(look.item.angle - az) }
  }
  const inspectionChanged = !goal || !look.goal
  if (look.approach) look.approach = { from: look.z, elapsed: 0 }
  look.goal = goal
  if (reading && inspectionChanged) controls()
  if (!goal) {
    look.selection = null
    wheel.hold()
    measure()
  }
  request()
}

function focusFrame(now: number) {
  const f = look
  if (!f) return
  const dt = clamp(now - f.at, f.z === 0 ? 12 : 1, 95)
  f.at = now
  f.dt = Math.min(dt, 48) / 1000
  if (f.approach) {
    // Ease in from the exact diameter of the lens and reverse from the current
    // camera depth, including when the player backs out partway through.
    const { from } = f.approach
    const duration = (f.goal > from ? 805 : 540) * Math.max(0.32, Math.abs(f.goal - from))
    f.approach.elapsed += Math.min(dt, 48)
    f.z = f.approach.elapsed >= duration ? f.goal : mix(from, f.goal, ease(f.approach.elapsed / duration))
  } else {
    const speed = f.goal === 0 ? 0.02 : 0.009
    f.z = mix(f.z, f.goal, reduced.matches ? 1 : 1 - Math.exp(-dt * speed))
    if (Math.abs(f.z - f.goal) < (f.goal === 0 ? 0.012 : 0.002)) f.z = f.goal
  }
  if (f.returning) {
    const { start, angle, delta } = f.returning
    const t = ease((start - f.z) / Math.min(start, 0.28))
    f.returning.progress = Math.max(f.returning.progress || 0, t)
    az = angle + delta * f.returning.progress
  }
  if (f.z !== f.goal) request()
  if (!f.z && !f.goal) leave()
  dirty = true
}
const insideParticle = () => containsParticle(look, mouse, w, h)

// Only the inspected result has an editable cloud. In a Superposition
// the orbit and the original particle are separate, non-editable hits.
function overCloud() {
  const draft = reading?.selection?.outcome.edit
  if (look?.source !== 'result' || !resolved() || slide) return false
  if (creator.hidden || dialog.open || $('clearDialog').open) return false
  if (reading?.laws?.active) return reading.laws.point(mouse, look.eye, w, h)
  if (!draft) return false
  const hit = look.model.pickPart(mouse.x, mouse.y, look.eye, w, h)
  return !!hit && (!draft.fork || hit.path.startsWith(String(draft.fork.side)))
}

function glowCloud(active: boolean) {
  const cloud = look?.model.cloud
  if (cloud) cloud.synthHover = active
  creator.toggleAttribute('data-cloud', active)
}

const aim = $('aim')
const inLens = () =>
  look && !reading && look.source !== 'compare' && level.virtuals && !state.solved
function aimPart() {
  if (!look || !inLens() || !resolved()) return null
  const hit = look.model.pickPart(mouse.x, mouse.y, look.eye, w, h)
  if (!hit) return null
  // The first click on a complex nucleus selects all of it, including
  // shells on its own parts. Clicking deeper follows just that branch.
  const parent = look.selection?.path || ''
  const n = hit.path.startsWith(parent) ? parent.length + 1 : 1
  const path = hit.path.slice(0, n)
  const part = look.model.region(path)
  return part && { ...part, g: part.cluster || part.g }
}

function focusCursor() {
  if (!look || slide) return
  const cloud = !drag?.moved && overCloud()
  glowCloud(!!cloud)
  const selected = look.selection,
    over = drag ? null : aimPart()
  const p = selected || over
  // Keep framing the inspected particle throughout travel, even when the
  // pointer stayed behind on the tile that launched the camera.
  const locked = selected && resolved() ? selected : null
  reticle.select(locked ? inspectionBounds(look, locked.path, w, h) : null)
  if (cloud && typeof cloud === 'object') {
    reticle.point(cloud)
  } else if (over && over.path !== locked?.path) {
    reticle.point(inspectionBounds(look, over.path, w, h))
  } else if (locked || look.source === 'compare') {
    reticle.point(null)
  } else {
    reticle.point(inspectionBounds(look, '', w, h), 'inspect')
  }
  look.model.illuminate(p)
  aim.hidden = !p || !resolved()
  if (p) {
    const text = particleName(p.key)
    const label = p.path === selected?.path ? 'Selected' : 'Inspect'
    if (aim.dataset.key !== label + text) {
      aim.dataset.key = label + text
      aim.dataset.fixed = String(label === 'Selected')
      aim.firstElementChild!.textContent = label + ' · ' + text
    }
  }

  canvas.style.cursor =
    over || cloud
      ? 'pointer'
      : insideParticle()
        ? look.goal >= 1
          ? 'default'
          : 'zoom-in'
        : 'zoom-out'
}
// BOOM keeps its orbit while the player inspects a result.
function openEvent(row: EventRow, origin: Point | null) {
  turn = null
  highlight(null)
  const outcomes = readings(row, proof)
  const orbit = new T.Quaternion()
  const laws =
    row.mode === 'empty'
      ? lawView(proof, lab, fx, orbit, () => {
          dismiss()
          hideNotice()
          controls()
          if (!reading?.running) teach('boom', true)
        })
      : null
  const det = makeDetector(fx, {
    ...row,
    products: outcomes,
    gate: laws?.gate,
  })
  reading = {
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
  wheel.clear()
  last = performance.now()
  controls()
}

function inspectOutcome(index: number, draft?: Outcome, hasNewDraft = false) {
  if (!reading) return
  const law = reading.laws?.inspect(index)
  const item = law?.outcome ?? draft ?? reading.outcomes[index]
  const ball = law?.ball ?? reading.det.resolve(index)
  if (!ball) return
  reading.selection = { index, outcome: item, hasNewDraft: law?.hasNewDraft ?? hasNewDraft }
  const shape = previewShape(item)
  return begin(
    { ball, key: item.key, id: item.node ? tag(item.node) : '', node: item.node },
    1,
    'result',
    shape,
    law,
  )
}

function resolvePick(hit: DetectorHit | null | undefined) {
  if (!reading || reading.running || look || !hit) return
  hideNotice()
  dismiss()
  if (hit.gate) return toggleLaws()
  if (hit.product == null) return notify('Debris · No particle detected')
  inspectOutcome(hit.product)
}

// Keep the detector and the exact fork under inspection. Edits change only
// this draft. The original outcomes remain available for Reset.
function selectedCloud() {
  if (look?.source !== 'result' || !look.goal || !reading?.selection) return null
  const material = reading.laws?.active
    ? reading.laws.edit(mouse, look.eye, w, h)
    : reading.selection.outcome.edit
  return material ? { event: reading, ...reading.selection, inspection: look, material } : null
}
let suspended: ReturnType<typeof selectedCloud> = null

function resumeReading() {
  if (!suspended || !build) return
  const { event, index, outcome, inspection: original } = suspended
  if (event.laws?.active && !event.laws.assign(build.key(), build.hasNewDraft))
    return notify('This particle is too large.')
  // BOOM retains the edited cloud until the player leaves inspection.
  const hasNewDraft = !!outcome.edit?.model && build.hasNewDraft
  closeEditor()
  // Restore the original radius before creating the lens for the edited model.
  releaseInspection(original, event)
  reading = event
  suspended = null
  wheel.hold()
  const inspection = inspectOutcome(index, outcome, hasNewDraft)
  if (inspection) {
    inspection.z = original.z
    inspection.goal = original.goal
  }
}

function chamber() {
  if (!reading || look) return
  const returning = reading.returning
  hideNotice()
  reading.laws?.dispose()
  reading.det.dispose()
  dismiss()
  reading = null
  mouse.x = -1000
  canvas.style.cursor = 'grab'
  wheel.hold()
  time(flight, state.solved ? 4 : -1)
  controls()
  if (!returning) teach('resume', true)
}

function collect() {
  if (build || slide || extract.hidden || !reading || reading.returning) return
  if (look?.source !== 'result' || !resolved()) return
  const outcome = reading.selection?.outcome
  if (!outcome?.step) return
  if (outcome.destination) {
    reading.returning = { outcome, progress: 0 }
    sound('wormhole')
    dismiss()
    depth(0)
    return
  }
  leave()
  chamber()
  if (record(outcome.step, { x: w / 2, y: h / 2 })) rememberReaction(outcome)
}

function start() {
  if (build || play || look || reading || drag || !ready || state.solved || level.workshop) return
  if (level.control === 'orientation' && proof.visits()) return
  const method = experimentMode()
  if (!method && (!level.virtuals || actors.length)) return
  hideNotice()
  transfer.clear()
  dismiss()
  if (proof.apply(['reopen'], state.steps.length)) {
    state.steps.push(['reopen'])
    drawProof()
  }
  state.runs++
  persist()
  turn = null
  highlight(null)
  wheel.clear()
  const started = performance.now()
  if (!method) {
    play = { motion: 'empty', started }
    sound('blackout')
  } else {
    const [a, b] = actors
    play = {
      row: proof.react(method, a.id, b?.id),
      started,
      pan: wrap(anchor - launchCenter(az)),
      from: az,
      motion: method,
      inputs: actors.map(({ key, angle, lane, node }) => ({
        key,
        angle,
        lane,
        virtual: !!node?.deps.length,
      })),
      impact: anchor,
    }
  }
  last = started
  time(flight, 0)
  controls()
}

function advance(g: Flight, elapsed: number) {
  time(Math.max(0, flight - elapsed), elapsed >= flight ? 1 : 0)
  if (g.motion === 'empty') {
    if (elapsed >= flight) {
      play = null
      sound('impact')
      openEvent(emptyRun(), null)
    }
    return
  }
  if (!g.trail) {
    clearStage()
    g.trail = shot(scene, fx, g.inputs, g.impact, g.motion)
    sound('launch')
  }
  // Align while the beams accelerate, without adding a variable pre-roll.
  az = g.from + g.pan * ease(elapsed / 0.38)
  const t = elapsed < flight ? elapsed / flight : 1 + (elapsed - flight)
  if (t >= 1 && !g.flashed) {
    sound(g.row.annihilated ? 'annihilation' : 'impact')
    g.flashed = true
    g.trail.frame(1.016, lights)
  } else if (elapsed >= flight + 0.17) {
    g.trail.clear()
    play = null
    openEvent(
      g.row,
      pos(g.impact, g.row.mode === 'collision' ? 0 : g.inputs[0].lane * spacing).project(camera),
    )
  } else g.trail.frame(t, lights)
}

function drawEvent(dt: number) {
  const r = reading
  if (!r) return
  if (r.running) {
    if (!r.first) r.t = Math.min(1, r.t + (dt / spread) * (reduced.matches ? 6 : 1))
    r.first = false
    time(0, r.t < 0.16 ? 1 : r.t < 1 ? 2 : 3)
    if (r.t === 1) {
      r.running = false
      controls()
      dialogue('boom_ready', () => teach('boom'))
    } else request()
  }
  if (r.t >= 0.51) r.origin = null
  r.det.update({
    t: r.t,
    orbit: r.orbit,
    w,
    h,
    hover: r.laws?.active ? null : r.hit,
    origin: r.origin,
    margin: detectorMargin,
  })
  if (!r.laws?.active) reticle.point(r.det.target(r.hit))
  if (r.origin && r.t < 0.166) {
    lights.forEach((l) => (l.intensity = 4.2 * (1 - ease(r.t / 0.13))))
    placeCamera()
    if (softNow) cache()
    else renderer.render(scene, camera)
    renderer.autoClear = false
    renderer.clearDepth()
  }
  r.det.draw(renderer, r.returning?.progress)
  renderer.autoClear = true
}

function drawChamber(elapsed: number) {
  placeCamera()
  if (play?.motion === 'empty') {
    reticle.clear()
    ignition(elapsed, az, reduced.matches)
    return
  }
  if (
    tracks.root.visible &&
    tracks.draw(proof, az, last, reduced.matches, !!drag?.insideDrop, hoveredTrack?.id)
  )
    invalidate()
  for (const o of actors) updateActor(o)
  if (needPick) {
    needPick = false
    pickChamber()
  }
  const destination = drag?.insideDrop && cues.destination
  if (destination) {
    v.copy(destination).project(camera)
    reticle.point({ x: ((1 + v.x) * w) / 2, y: ((1 - v.y) * h) / 2, r: 23 }, 'drop')
  } else {
    reticle.point(
      !play && !turn && !drag?.moved && hover?.visible
        ? { x: hover.x, y: hover.y, r: hover.px }
        : null,
    )
  }
  if (!play?.trail) {
    const nearby = actors
      .slice()
      .sort((a, b) => Math.abs(wrap(a.angle - az)) - Math.abs(wrap(b.angle - az)))
    lights.forEach((l, i) => {
      const o = nearby[i]
      l.intensity = o ? (o === hover ? 0.74 : 0.35) : 0
      if (o) {
        l.position.copy(o.ball.position)
        l.color.set(tint(o.key))
      }
    })
  }
  if (softNow && !turn && !(drag?.type === 'rotate' && drag.moved)) cache()
  else renderer.render(scene, camera)
}

function paint(now: number) {
  frame = 0
  if (!ready) return
  const gl = renderer.getContext() as WebGL2RenderingContext
  if (submitted) {
    if (gl.clientWaitSync(submitted, 0, 0) === gl.TIMEOUT_EXPIRED) {
      if (now - submittedAt > 120) softNow = true
      request()
      return
    }
    gl.deleteSync(submitted)
    submitted = null
  }
  const intro = letter?.(renderer, w, h, now)
  if (intro === 'page') return
  if (intro === 'space') {
    submitFrame(gl, now)
    request()
    return
  }
  if (slide && (play || (look && !reading))) settleBench()
  if (look && !slide) focusFrame(now)
  if (reading?.returning?.progress === 1) {
    const { outcome } = reading.returning
    chamber()
    if (outcome.step && record(outcome.step)) rememberReaction(outcome)
  }
  const dt = clamp((now - last) / 1000, 0, 0.42)
  last = now
  // Advance the return spiral while the inspection camera pulls back, so the
  // wormhole collapse and the zoom-out run concurrently.
  if (reading?.returning) {
    reading.returning.progress = Math.min(1, reading.returning.progress + dt / 0.83)
    invalidate()
  }
  if (vessel.updateMode(now)) invalidate()
  if (!reading && !look && !play && !build && cues.animate(now, reduced.matches)) invalidate()
  const elapsed = play ? Math.max(0, (now - play.started) / 1000) : 0
  if (play) {
    if (play.motion !== 'empty' && play.trail && now - submittedAt > 260) softNow = true
    advance(play, elapsed)
    dirty = true
    request()
  }
  if (turn) {
    const u = reduced.matches ? 1 : clamp((now - turn.start) / 460, 0, 1)
    az = turn.from + turn.by * ease(u)
    if (u === 1) {
      turn = null
      needPick = true
    } else request()
    dirty = true
  }
  if (needPick && !dirty && !reading && !look) {
    needPick = false
    pickChamber()
  }
  if (!dirty && !reading?.running && !reading?.laws && !look && !build) return
  dirty = false
  if (look) {
    // Rebase every frame so a cursor tug never feeds back into the camera.
    look.item.ball.getWorldPosition(look.model.root.position)
    if (reading) {
      const detector = reading.laws?.detector ?? reading.det
      reading.laws?.detector?.setDepth(look.z)
      focusResult(look, detector.camera, w, h)
    } else {
      placeCamera()
      for (const o of actors) updateActor(o)
    }
    placeInspection(look, {
      w,
      h,
      unit: layout.unit,
      mouse,
      still: reduced.matches || dialog.open || !!drag || !look.item.key,
      resolved: !!resolved(),
      panel,
      extract,
      plot,
    })
    look.model.animate(look.eye, reduced.matches ? 0 : now * 0.001, look.pull)
    focusCursor()
    const compare = look.source === 'compare'
    const virtual =
      !!look.item.node?.deps.length ||
      (look.source === 'result' && !!reading?.selection?.outcome.virtual)
    const event = reading
    const lens = look.approach
      ? event?.det.lens &&
        ((renderer: T.WebGLRenderer, scene: T.Scene, camera: T.Camera, zoom: number) =>
          event.det.lens!(renderer, scene, camera, zoom, event.returning?.progress ?? 0))
      : undefined
    focus(look.z, look.world, look.eye, compare || virtual, compare, lens)
    if (!reduced.matches) request()
  } else if (reading?.laws && !build) {
    const active = reading.laws.active
    reading.laws.draw(renderer, dt, w, h, reading.hit, reading.det.camera, () => drawEvent(dt))
    if (active && !reading.laws.active) reading.hit = null
    if (active && !drag && !slide && !dialog.open && !$('clearDialog').open) readTrack(overEvent())
    request()
  } else if (reading && !build) drawEvent(dt)
  else if (slide && suspended) {
    const { inspection, event } = suspended
    const { eye, model, world, z, pull } = inspection
    if (eye.aspect !== w / h) {
      inspection.item.ball.getWorldPosition(model.root.position)
      focusResult(inspection, event.laws?.detector?.camera ?? event.det.camera, w, h)
    }
    model.animate(eye, reduced.matches ? 0 : now * 0.001, pull)
    focus(z, world, eye, !!event.selection?.outcome.virtual)
  } else if (build && !slide) paintBuilder(now, build)
  else drawChamber(elapsed)
  if (slide) travel(now)
  if (
    look?.source !== 'compare' &&
    transfer.draw(renderer, camera, w, h, now)
  )
    invalidate()
  if (victory.draw(renderer, camera, w, h, now)) invalidate()
  submitFrame(gl, now)
}
function submitFrame(gl: WebGL2RenderingContext, now: number) {
  submittedAt = now
  submitted = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
  gl.flush()
}
// Pointer capture keeps the drop target stable across the canvas and rack.
function coords(e: MouseEvent) {
  mouse.x = e.clientX - stageOrigin.x
  mouse.y = e.clientY - stageOrigin.y
}

function rotate(d: number, vertical = 0) {
  if (look || play || (!d && !(reading && vertical))) return
  if (reading) {
    reading.yaw += d
    reading.pitch = clamp(reading.pitch + vertical, -Math.PI * 0.5 + 0.001, Math.PI * 0.5 - 0.001)
    reading.orbit.setFromEuler(new T.Euler(reading.pitch, reading.yaw, 0, 'YXZ'))
    readTrack(null)
  } else {
    turn = null
    highlight(null)
    az += d
  }
  invalidate()
}

function overEvent() {
  if (!reading || reading.running || reading.returning) return null
  const display = reading.laws?.active ? reading.laws : reading.det
  return display.hit(mouse.x, mouse.y)
}

function readTrack(hit: DetectorHit | null) {
  if (!reading) return
  const laws = reading.laws?.active ? reading.laws : null
  reticle.point((laws ?? reading.det).target(hit))
  if (reading.hit !== hit) {
    const previous = reading.hit
    if (isEndpoint(previous)) hideNotice()
    reading.hit = hit
    if (hit?.gate) showNotice('Singularity')
    else if (hit?.product != null) {
      const label = laws ? laws.label(hit.product) : outcomeLabel(reading.outcomes[hit.product])
      if (label) showNotice(label)
    }
    if (level.control === 'combine' && (previous?.product != null || hit?.product != null))
      teach('boom')
    invalidate()
  }
  canvas.style.cursor = isEndpoint(hit) ? 'pointer' : hit ? 'crosshair' : 'grab'
}

// Accumulate small trackpad deltas, but accept every wheel notch in a long spin.
let lastRoll = 0,
  roll = 0
function wheelDrawer(e: WheelEvent) {
  if (
    !build ||
    e.ctrlKey ||
    drag ||
    picking ||
    dialog.open ||
    benchUI.inert ||
    inLesson() ||
    !(e.target instanceof Node) ||
    !(e.target === canvas || $('tray').contains(e.target))
  )
    return
  if (e.clientY - stageOrigin.y < layout.top) return
  e.preventDefault()
  const now = performance.now()
  const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
  if (now - lastRoll > 125 || roll * delta < 0) roll = 0
  lastRoll = now
  roll += delta * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? h : 1)
  if (Math.abs(roll) >= 48) {
    turnDrawer(Math.sign(roll))
    roll = 0
  }
}

function wheelInput(e: WheelEvent) {
  if (build || !ready || drag || busy() || dialog.open || look?.source === 'compare' || e.ctrlKey)
    return
  e.preventDefault()
  coords(e)
  const unit = e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? 400 : 1
  const dy = e.deltaY * unit
  // Orbiting the proof never changes the experiment or rewinds a run.
  if (!look && !reading && !locate()) {
    const pixels = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX * unit : dy
    if (pixels && level.virtuals) rotate(clamp(pixels * 0.00072, -0.15, 0.15))
    return
  }
  if (!dy || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
  const delta = wheel.zoom(performance.now(), dy)
  if (!delta) return
  if (look) {
    return depth(look.goal + delta)
  }
  if (reading) {
    if (delta < 0) return
    const hit = overEvent()
    if (hit?.product != null) resolvePick(hit)
    return
  }
  const over = locate()
  if (over && delta > 0) begin(over, 0.18 + delta)
}
window.addEventListener(
  'wheel',
  (e) => {
    if (build) return wheelDrawer(e)
    if (
      e.target instanceof Node &&
      !dialog.open &&
      (e.target === canvas ||
        (look && !(rack.contains(e.target) && strip.scrollHeight > strip.clientHeight)))
    )
      wheelInput(e)
  },
  { passive: false },
)
function grab(e: PointerEvent, g: DragSource) {
  drag = { ...g, id: e.pointerId, x: e.clientX, y: e.clientY, moved: false }
  if (e.currentTarget instanceof Element) e.currentTarget.setPointerCapture(e.pointerId)
  // A stationary press becomes a hold. Brief clicks still inspect silently.
  if (
    g.type === 'move' ||
    (g.type === 'tile' && !g.target && canAdd()) ||
    (g.type === 'build' && draggablePart(g.part) && !(inLesson() && state.solved))
  ) {
    const item = drag
    item.holdTimer = setTimeout(() => startHold(item), 160)
  }
}

function startHold(item: Drag) {
  if (drag !== item || item.holding) return
  clearTimeout(item.holdTimer)
  item.insideDrop = item.type === 'move' || (item.type === 'build' && !!item.part.fromModel)
  item.holding = true
  holdParticle()
}

function bindTile(b: HTMLButtonElement, key: string, target: boolean) {
  b.onwheel = (e) => {
    if (build || drag || play || look || reading || !ready) return
    if (!target && strip.scrollHeight > strip.clientHeight) return
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
    e.preventDefault()
    e.stopPropagation()
    if (e.deltaY < 0) inspectTile(b.dataset.key ?? key, target, 0.46)
  }
  b.onpointerdown = (e) => {
    if (play || reading || e.button !== 0 || drag || dialog.open) return
    if (build) return
    if (!target && !look) e.preventDefault()
    if (look) return
    grab(e, { type: 'tile', key: b.dataset.key ?? key, target })
  }
  // Mouse releases are handled together with the 3D drag targets below.
  b.onclick = (e) => {
    if (e.detail !== 0) return
    if (build) return
    inspectTile(b.dataset.key ?? key, target)
  }
}
canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || !ready || drag || victory.active || delivering || reading?.returning) return
  coords(e)
  // A drag may start on the impact flash before the BOOM scene is ready.
  if (play) return grab(e, { type: 'rotate', awaitEvent: true })
  if (build) {
    if (benchUI.inert || (build.drawer.turning && mouse.y >= layout.top)) return
    const part = build.hover(mouse.x, mouse.y)
    if (part) return grab(e, { type: 'build', part })
    return
  }
  if (look?.source === 'compare') return
  if (look)
    return grab(e, {
      type: 'look',
      inside: insideParticle(),
      cloud: !!overCloud(),
      part: aimPart(),
    })
  if (reading) {
    const hit = overEvent()
    readTrack(hit)
    return grab(e, { type: 'rotate', hit })
  }
  const obj = locate()
  if (obj) return grab(e, { type: 'move', obj, key: obj.id })
  grab(e, { type: 'rotate' })
})
function overRack() {
  const r = rack.getBoundingClientRect()
  const x = mouse.x + stageOrigin.x,
    y = mouse.y + stageOrigin.y
  return y >= r.top - 18 && y < r.bottom + 18 && x >= r.left - 15 && x <= r.right + 20
}
// Follow the front arc of the beam at the pointer's horizontal position.
// The preview, sound and release use the same band. A small exit margin
// keeps a hand resting near the edge from repeatedly triggering both cues.
function inTrackArea(g: Drag) {
  if (mouse.x < 22 || mouse.x > w - 22 || mouse.y < 0 || mouse.y > h || overRack()) return false
  const dx = (mouse.x * 2) / w - 1
  const lane = (g.type === 'move' ? g.obj.lane : 0) * spacing
  let lo = az - 0.78,
    hi = az + 0.78
  if (dx < pos(lo, lane, v).project(camera).x || dx > pos(hi, lane, v).project(camera).x)
    return false
  for (let i = 0; i < 9; i++) {
    const a = (lo + hi) / 2
    if (pos(a, lane, v).project(camera).x < dx) lo = a
    else hi = a
  }
  const y = ((1 - pos((lo + hi) / 2, lane, v).project(camera).y) * h) / 2
  return Math.abs(mouse.y - y) <= clamp(h * 0.043, 26, 52) + (g.insideDrop ? 5 : 0)
}

function dropPreview(g: Drag, inside: boolean) {
  if (g.insideDrop === inside) return
  g.insideDrop = inside
  hoverDrop(inside)
}

function clearDrag(keepModel = false, releaseTime?: number) {
  if (drag?.type === 'drawer') {
    build?.drawer.release(releaseTime)
    $('tray').removeAttribute('data-panning')
  }
  if (hoveredTrack) hideNotice()
  hoveredTrack = undefined
  clearTimeout(drag?.holdTimer)
  if (drag?.holding) releaseParticle()
  drag = null
  if (!keepModel) transfer.release()
  invalidate()
  document.body.classList.remove('carrying')
  build?.cancelPreview()
  rack.classList.remove('accept')
  canvas.style.cursor = 'grab'
}

function cancelDrag() {
  clearDrag()
  if (ready) controls()
}

function pointerMove(e: PointerEvent) {
  if (!ready || dialog.open) return
  if (play) {
    if (drag?.type === 'rotate' && drag.awaitEvent && drag.id === e.pointerId) {
      drag.x = e.clientX
      drag.y = e.clientY
    }
    return
  }
  coords(e)
  if (!drag) {
    const overTray = build && e.target instanceof Node && $('tray').contains(e.target)
    if (e.target !== canvas && !overTray) {
      mouse.x = -1000
      if (build && reduced.matches) invalidate()
      return
    }
    if (build) invalidate()
    else if (look) {
      focusCursor()
      if (reduced.matches) invalidate()
    } else if (reading) readTrack(overEvent())
    else {
      needPick = true
      request()
    }
    return
  }
  if (e.pointerId !== drag.id) return
  const g = drag,
    dx = e.clientX - g.x,
    dy = e.clientY - g.y
  if (!g.moved && Math.hypot(dx, dy) < 5) return
  const first = !g.moved
  g.moved = true
  g.x = e.clientX
  g.y = e.clientY
  if (g.type === 'drawer') {
    build?.drawer.pull(dx, e.timeStamp)
    invalidate()
    return
  }
  if (g.type === 'rotate') {
    if (reading) rotate((-dx * Math.PI) / h, (-dy * Math.PI) / h)
    else rotate((-dx * Math.PI) / w)
    canvas.style.cursor = 'grabbing'
    return
  }
  if (g.type === 'look') return
  if (g.type === 'build') {
    if (!build || !g.part || (inLesson() && state.solved)) return
    const p = g.part
    if (!draggablePart(p)) return
    if (first) {
      startHold(g)
      document.body.classList.add('carrying')
      transfer.grab(p.fromModel && p.peel ? '~' : p.f)
      canvas.style.cursor = 'grabbing'
    }
    previewDrag(g)
    return
  }
  if (g.type === 'tile' && g.target) return
  if (g.type === 'tile' && !canAdd()) return
  if (first) {
    startHold(g)
    highlight(null)
    document.body.classList.add('carrying')
    transfer.grab(formulaOf(g.key), !!inventory.get(g.key)?.deps.length)
  }
  if (g.type === 'move') rack.classList.toggle('accept', overRack())
  if (g.type === 'tile' || g.type === 'move') {
    const drop = (g.type === 'move' || canAdd()) && inTrackArea(g)
    dropPreview(g, drop)
    // Preserve the picked-up rail until release. Moving away and returning
    // should always find the beam in exactly the same place.
    const pickingUp = g.type === 'move'
    const items = !pickingUp && drop ? [...actors, { key: formulaOf(g.key) }] : actors
    const center = drop ? stagingCenter() : anchor
    const placements = plan(items, center)
    const preview = drop ? (pickingUp ? items.indexOf(g.obj) : items.length - 1) : -1
    transfer.move(g.x, g.y, 23, preview >= 0 ? trackPoint(placements[preview]) : undefined)
    g.preview = new Map(items.map((o, i) => [o, placements[i]]))
    const showPath = placements.length && (!pickingUp || drop)
    cues.show(placements, showPath ? center : null, preview, g.type === 'move' ? g.obj.lane : 0)
    invalidate()
  }
}
window.addEventListener('pointermove', pointerMove)
function trackPoint(at: Placement) {
  const p = pos(at.angle, at.lane * spacing).project(camera)
  return { x: ((p.x + 1) * w) / 2, y: ((1 - p.y) * h) / 2 }
}

function land(item: Actor) {
  settling.add(item)
  transfer.snap(trackPoint(item), () => {
    settling.delete(item)
    invalidate()
  })
}
canvas.addEventListener('pointerleave', () => {
  if (drag) return
  if (look) {
    mouse.x = -1000
    focusCursor()
    return
  }
  mouse.x = -1000
  if (build) invalidate()
  highlight(null)
  if (hoveredTrack) {
    hoveredTrack = undefined
    canvas.style.cursor = 'grab'
    invalidate()
  }
  if (reading) readTrack(null)
})
function cancelPointer(e: PointerEvent) {
  if (drag?.id === e.pointerId) cancelDrag()
}
function cancelHold() {
  if (drag) cancelDrag()
  if (look || reading?.laws?.active) {
    mouse.x = -1000
    glowCloud(false)
  }
}
window.addEventListener('pointercancel', cancelPointer)
window.addEventListener('lostpointercapture', cancelPointer)
window.addEventListener('blur', cancelHold)
window.addEventListener('pagehide', cancelHold)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) cancelHold()
})
window.addEventListener('pointerup', (e) => {
  if (!drag || drag.id !== e.pointerId) return
  coords(e)
  const g = drag
  if (g.type === 'drawer') {
    clearDrag(false, e.timeStamp)
    return
  }
  const trackDrag = !!g.holding && g.moved && (g.type === 'tile' || g.type === 'move')
  const onTrack = trackDrag && (g.type === 'move' || canAdd()) && inTrackArea(g)
  // Commit the last preview at rest, even if a ray has drifted a few pixels.
  const drop =
    build && g.type === 'build' && g.moved && draggablePart(g.part)
      ? Math.hypot(g.x - e.clientX, g.y - e.clientY) < 3
        ? build.proposed
        : build.dropAt(g.part, mouse.x, mouse.y)
      : null
  if (
    (trackDrag && !onTrack) ||
    (g.type === 'build' && g.moved && (!drop || drop.error || drop.removed))
  )
    transfer.poof()
  clearDrag(onTrack)
  if (g.type === 'rotate' && g.awaitEvent && !g.moved) {
    if (reading) controls()
    return
  }
  if (g.type === 'build') {
    if (!build || !g.part || (inLesson() && state.solved)) return
    const p = g.part
    if (!g.moved && p.fromModel) {
      if (p.editPath) {
        dismiss()
        build.focus(p.editPath)
        refreshBuilder()
      }
      return
    }
    if (!draggablePart(p)) return
    if (!g.moved) return explainPart(p)
    const proposed = drop
    if (proposed?.stationary) return showForms(proposed)
    if (!proposed) {
      if (!p.fromModel) {
        dropParticle(false)
        explainPart(p)
      }
      return
    }
    if (!inLesson()) dismiss()
    const ok = build.accept(proposed)
    dropParticle(ok && !proposed.removed)
    refreshBuilder()
    return
  }
  if (g.type === 'look') {
    if (!look) return
    if (!g.moved) {
      if (g.cloud && overCloud()) return editCloud()
      const inside = insideParticle()
      if (g.inside && inside && g.part && look.goal >= 0.95) {
        look.selection = look.selection?.path === g.part.path ? null : g.part
      } else if (g.inside && inside) depth(look.goal + 0.23)
      else if (!g.inside && !inside) depth(0)
    }
    focusCursor()
    invalidate()
    return
  }
  if (g.moved) {
    if (g.type === 'rotate' && reading) {
      controls()
      return
    }
    if (trackDrag) dropParticle(onTrack)
    if (g.type === 'tile' && onTrack) {
      stageItem(g.key)
      const item = actors.at(-1)
      if (item && item.id === g.key) land(item)
      else transfer.release()
      return
    }
    if (g.type === 'move') {
      if (!onTrack) return unstage(g.obj)
      arrange(stagingCenter())
      return land(g.obj)
    }
    controls()
    return
  }
  if (g.type === 'tile') inspectTile(g.key, g.target)
  else if (g.type === 'move') begin(g.obj, 1)
  else if (reading) resolvePick(g.hit)
  else if (tracks.root.visible) {
    const hit = tracks.hit(mouse.x, mouse.y, w, h)
    if (hit) visit(hit.id)
  }
})
canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault()
  if (look || busy() || reading || !ready || drag || dialog.open) return
  coords(e)
  if (build) {
    const pair = build.pairAt(mouse.x, mouse.y)
    if (pair) showForms(pair)
    return
  }
  const item = locate()
  if (item) {
    dropParticle(false)
    unstage(item)
  }
})
function resetEvent() {
  if (!reading || look) return
  reading.yaw = reading.pitch = 0
  reading.orbit.identity()
  readTrack(null)
  controls()
}
canvas.addEventListener('dblclick', () => {
  if (build || look || busy() || reading) return
  if (actors.length) face(anchor)
})
function modal(title: string) {
  if (drag) cancelDrag()
  $('modalTitle').textContent = title
  $('modalActions').replaceChildren()
  $('modalBody').replaceChildren()
  if (!dialog.open) dialog.showModal()
  return $('modalBody')
}

const action: DialogAction = (text, fn, intent) => {
  const b = element('button', text, 'eu-btn')
  b.dataset.variant = 'primary'
  b.dataset.intent = intent
  b.onclick = () => {
    dialog.close()
    fn()
  }
  $('modalActions').append(b)
}
let build: Builder | null = null,
  transfer: ReturnType<typeof transfers>
// The doors, field and particle drawer all share this position. Reversing
// the switch continues from the last rendered frame, even during startup.
let slide: {
  instrument: Builder
  opening: boolean
  progress: number
  keyProgress: number
  last: number
} | null = null
const benchUI = $('builder')
// Accumulate adjacent triangles as one polygon so their shared edges never
// show seams. The outline's vertices run counterclockwise from the top.
const keyFill = creator.querySelector('polygon')!
const corners = $('synthHex').getAttribute('points')!.trim().split(/\s+/)
const wedges = corners.map((_, i) => (i ? '10,11 ' + corners.slice(0, i + 1).join(' ') : ''))
wedges.push(corners.join(' '))
function drawSynthKey(progress: number) {
  const points = wedges[Math.round(progress * corners.length)]
  if (keyFill.getAttribute('points') !== points) keyFill.setAttribute('points', points)
}
function settleBench() {
  if (!slide) return
  const { opening, instrument } = slide
  slide = null
  drawSynthKey(opening ? 1 : 0)
  if (!opening) {
    instrument.dispose()
    benchUI.hidden = true
    $('trayLabels').replaceChildren()
    if (view === 'synth') location.assign('./')
  }
  benchUI.style.removeProperty('--reveal')
  benchUI.inert = false
  document.body.classList.remove('movingBench')
  invalidate()
}

function moveBench(opening: boolean) {
  if (!build) return
  reticle.clear()
  const progress = slide?.progress ?? (opening ? 0 : 1)
  const keyProgress = slide?.keyProgress ?? progress
  slide = { opening, instrument: build, progress, keyProgress, last: 0 }
  if (reduced.matches) return settleBench()
  document.body.classList.add('movingBench')
  benchUI.inert = true
  benchUI.style.setProperty('--reveal', String(progress))
  sound(opening ? 'slide-up' : 'slide-down')
  invalidate()
}

function travel(now: number) {
  if (!slide) return
  const { opening, instrument } = slide
  const elapsed = slide.last ? now - slide.last : 0
  slide.last = now
  const delta = elapsed / (opening ? 700 : -550)
  const progress = clamp(slide.progress + delta, 0, 1)
  slide.progress = progress
  slide.keyProgress = clamp(slide.keyProgress + 2 * delta, 0, 1)
  drawSynthKey(slide.keyProgress)
  if (reduced.matches || (opening ? progress === 1 : progress === 0)) {
    settleBench()
    if (build) paintBuilder(now, build)
    return
  }
  const reveal = T.MathUtils.smoothstep(progress, 0.64, 0.9)
  benchUI.style.setProperty('--reveal', String(reveal))
  benchUI.inert = !opening || progress < 0.8
  paintBuilder(now, instrument, progress, opening)
  invalidate()
}

const inLesson = () => level.workshop && !!build
const chooser = $('arrange'),
  choices = $('arrangeChoices'),
  cue = $('formCue')
let picking: SynthProposal | null = null
function closeForms(cancel = true) {
  if (!picking) return
  picking = null
  chooser.hidden = true
  if (cancel) build?.cancelPreview()
  if (chooser.contains(document.activeElement)) canvas.focus({ preventScroll: true })
  invalidate()
}

function commitForm(p: SynthProposal) {
  if (!p || !build) return
  closeForms(false)
  if (build.accept(p)) {
    if (p.edit) sound('contact', 0.095)
    else dropParticle(true)
    if (!inLesson()) dismiss()
    refreshBuilder()
  } else invalidate()
}

function showForms({ target, path, piece }: SynthProposal) {
  if (!build || !target || path === undefined || (inLesson() && state.solved)) return
  if (!inLesson()) dismiss()
  const selected = piece ? '' : build.link(target)
  const anchor = { target, path, piece, stationary: true }
  picking = anchor
  cue.hidden = true
  chooser.setAttribute('aria-label', piece ? 'Choose form' : 'Change form')
  $('arrangePair').textContent = particleName(target) + (piece ? ' + ' + particleName(piece) : '')
  const rows = []
  for (const [op, name] of Object.entries(forms)) {
    if (!build.links.includes(op)) continue
    const choice = build.form(path, op, piece)
    if (!choice || choice.error) continue
    const button = element('button', name)
    button.type = 'button'
    if (selected === op) button.setAttribute('aria-current', 'true')
    // Only the real model is previewed. The selected occurrence never
    // follows the pointer into the popup or across another nucleus.
    const preview = () => {
      if (!build || picking !== anchor) return
      build.propose(op === selected ? anchor : choice)
      invalidate()
    }
    button.onpointerenter = preview
    button.onfocus = preview
    button.onclick = () => {
      if (picking === anchor) commitForm(choice)
    }
    rows.push(button)
  }
  choices.replaceChildren(...rows)
  build.propose(anchor)
  chooser.hidden = false
  chooser.focus({ preventScroll: true })
  invalidate()
}

function unpreview() {
  if (!build || !picking) return
  build.propose(picking)
  invalidate()
}
choices.onpointerleave = unpreview
chooser.oncontextmenu = (e) => e.preventDefault()
chooser.onkeydown = (e) => {
  if (!['ArrowUp', 'ArrowDown', 'Tab'].includes(e.key)) return
  e.preventDefault()
  const list = [...choices.querySelectorAll('button')]
  const index = list.findIndex((button) => button === document.activeElement)
  const step = e.shiftKey || e.key === 'ArrowUp' ? -1 : 1
  list[
    index < 0 ? (step < 0 ? list.length - 1 : 0) : (index + step + list.length) % list.length
  ].focus()
}
// Cancel without detaching or drilling into whatever lies behind the popup.
document.addEventListener(
  'pointerdown',
  (e) => {
    if (!picking || (e.target instanceof Node && chooser.contains(e.target))) return
    closeForms()
    if (e.target === canvas && e.button === 0) {
      e.stopPropagation()
      e.preventDefault()
    }
  },
  true,
)
function previewDrag(g: Drag & { type: 'build' }) {
  if (!build) return
  const p = g.part
  const next = build.dropAt(p, mouse.x, mouse.y)
  dropPreview(g, p.fromModel ? !next?.removed : !!next && !next.error)
  build.propose(next)
  if (next?.stationary) transfer.move(g.x + 30, g.y - 26, 19)
  else
    transfer.move(
      g.x,
      g.y,
      next?.f && !p.fromModel
        ? 0
        : p.fromModel && p.peel && p.hit
          ? Math.max(36, Math.min(85, p.hit.radius * 0.85))
          : 34,
    )
  invalidate()
}

function draggablePart(p?: SynthItem | null) {
  if (!p || !build) return false
  if (build.firstPart) return !build.key() && p.f === build.firstPart
  if (build.material && level.control === 'orientation' && !p.fromModel) return !build.key()
  if (!p.fromModel) return !(level.workshop && p.f === level.goal)
  return p.whole || p.peel || !!p.path
}
$('tray').onpointerdown = (e) => {
  if (!build || build.firstPart || drag || picking || e.button !== 0 || inLesson() || benchUI.inert)
    return
  if (!(e.target instanceof Element) || e.target.closest('button')) return
  e.preventDefault()
  grab(e, { type: 'drawer' })
  build.drawer.grab(e.timeStamp)
  $('tray').setAttribute('data-panning', '')
  invalidate()
}
$('trayLabels').onpointerdown = (e) => {
  if (!build || e.button !== 0 || drag || picking || build.drawer.turning) return
  if (!(e.target instanceof HTMLButtonElement)) return
  const part = build.drawer.visible[Number(e.target.dataset.index)]
  if (part) grab(e, { type: 'build', part })
}
$('trayLabels').onclick = (e) => {
  if (!build || drag || picking || build.drawer.turning || !(e.target instanceof HTMLButtonElement))
    return
  const { index, forget } = e.target.dataset
  if (forget) {
    campaign.models = savedModels().filter((f) => fromLibrary(f, level.atoms) !== forget)
    persist()
    build.setSaved(templates())
    refreshBuilder()
  } else if (!e.detail) {
    const part = build.drawer.visible[Number(index)]
    if (part) explainPart(part)
  }
}

function templates() {
  return level.workshop ? [] : savedModels().map((f) => fromLibrary(f, level.atoms))
}

function explainPart(p: SynthItem) {
  if (!build) return
  explainModelPart(build, level, p)
  invalidate()
}

function refreshBuilder() {
  if (!build) return
  measure()
  closeForms()
  if (level.workshop && !state.solved && build.key() === level.goal) {
    state.model = level.goal
    finish()
    controls()
  }
  if (build.firstPart) {
    if (state.solved) dismiss()
    else dialogue('synth_opened')
  } else if (build.purpose === 'shape') {
    tip('shape', materialHint(level.id, { model: build.key() }, true), true)
  } else if (suspended && build.material) {
    const { event, index } = suspended
    const key = build.key()
    const draft = key ? materialize(proof, event.row, build.material, key) : null
    suspended.outcome = draft ?? event.outcomes[index]
    const material = suspended.outcome.edit
    if (material && (!key || draft))
      tip('materialize', materialHint(level.id, material), true)
    else dismiss()
  }
  renderEditorControls({
    build,
    level,
    state,
    materialized:
      build.purpose === 'shape'
        ? !!suspended?.event.laws?.fits(build.key())
        : !!suspended?.outcome.step,
    dismiss,
    workshopTip,
  })
  if (leavingLosesDraft()) window.addEventListener('beforeunload', warnOnUnload)
  else window.removeEventListener('beforeunload', warnOnUnload)
  invalidate()
}

function leavingLosesDraft() {
  return !!build && !build.material && !level.workshop && build.hasNewDraft
}

function warnOnUnload(event: BeforeUnloadEvent) {
  event.preventDefault()
  event.returnValue = true
}

function saveDraft() {
  if (!build?.key()) return false
  if (rememberModel(build.key())) return true
  notify('Could not save draft. Check local storage.')
  return false
}

function requestSynthExit(leave: () => void) {
  if (!leavingLosesDraft()) return leave()
  // Changing experiments can start in the picker. Stay returns to the draft.
  if (dialog.open) dialog.close()
  confirmDiscard('synth', leave)
}

function closeEditor() {
  if (!build) return
  if (build.firstPart) $('completion').hidden = true
  window.removeEventListener('beforeunload', warnOnUnload)
  closeForms()
  moveBench(false)
  build = null
  document.body.classList.remove('building', 'training')
  dismiss()
  mouse.x = -1000
  canvas.style.cursor = 'grab'
  controls()
}

function finishBuilder() {
  if (!build || (build.firstPart && state.solved)) return
  if (suspended) return resumeReading()
  if (level.workshop && !build.firstPart) {
    if (state.solved) nextLevel()
    return
  }
  requestSynthExit(() => {
    closeEditor()
    if (view === 'synth') return
    if (!state.solved && objectivesMet()) {
      finish()
      controls()
    } else {
      teach(actors.length ? 'stage' : 'resume', true)
    }
  })
}

function paintBuilder(now: number, instrument: Builder, progress = 1, opening = true) {
  setChamberCamera(camera, fill, az, null)
  const complete = instrument.firstPart
    ? instrument.key() === instrument.firstPart
    : instrument.purpose === 'lesson' && state.solved
  instrument.draw(camera, layout, az, now, mouse, reduced.matches, progress)
  const dragging = !complete && drag?.type === 'build' && drag.moved && draggablePart(drag.part)
  if (opening)
    renderPreview({
      build: instrument,
      mouse,
      picking: !!picking,
      complete,
      dragging,
      draggablePart,
    })
  const source = drag?.type === 'build' && !drag.part.fromModel ? drag.part.slot : undefined
  renderDrawer(instrument, layout, progress, complete, palette.picker, mouse, source)
  instrument.render(renderer, camera, layout, now, reduced.matches, dragging, progress, opening)
  invalidate()
}

function openEditor(purpose: EditorPurpose = 'model', material?: Material) {
  if (look || reading || busy() || drag || build) return
  dismiss()
  hideNotice()
  turn = null
  highlight(null)
  transfer.clear()
  if (
    slide &&
    !slide.opening &&
    slide.instrument.purpose === 'model' &&
    purpose === 'model' &&
    !slide.instrument.firstPart &&
    !slide.instrument.hasNewDraft
  ) {
    build = slide.instrument
  } else {
    if (slide) settleBench()
    build = Object.assign(
      construction({
        level,
        proof,
        palette,
        fx,
        material,
        templates: templates(),
      }),
      { purpose, material, help: '' },
    )
    build.reset()
    if (level.workshop && state.solved) build.set(state.model!, false)
    else if (material?.model) build.set(material.model, false)
  }
  benchUI.hidden = false
  if (purpose !== 'lesson') moveBench(true)
  else drawSynthKey(1)
  document.body.classList.add('building')
  document.body.classList.toggle('training', level.workshop)
  controls()
  refreshBuilder()
  if (!material && !level.workshop && level.control !== 'beam' && inventory.size < 5) {
    tip('edit-free', tutorialText('common', 'edit-free'))
  }
}
creator.onclick = () => {
  if (build) return finishBuilder()
  if (!reading) openEditor()
}
function editCloud() {
  const cloud = selectedCloud()
  if (!cloud) return
  suspended = cloud
  leave()
  reading = null
  openEditor(cloud.event.laws?.active ? 'shape' : 'materialize', cloud.material)
}
$('saveModel').onclick = () => {
  if (!build || !saveDraft()) return
  build.setSaved(templates(), build.key())
  refreshBuilder()
}
$('wholeModel').onclick = () => {
  build?.focus('')
  refreshBuilder()
}
$('editUndo').onclick = () => {
  build?.undo()
  refreshBuilder()
}
$('editClear').onclick = () => {
  if (!build || drag) return
  if (inLesson() && state.solved) return selectLevel(index, true)
  build.reset(true)
  refreshBuilder()
}
function turnDrawer(direction: number) {
  if (!build || drag || picking || inLesson() || benchUI.inert) return
  build.drawer.turn(direction)
  invalidate()
}
function center(node: Element) {
  const r = node.getBoundingClientRect()
  return { x: r.left - stageOrigin.x + r.width * 0.5, y: r.top - stageOrigin.y + r.height * 0.5 }
}

function sampleSlot(node: NonNullable<Change['node']>) {
  return [...strip.querySelectorAll<HTMLButtonElement>(':scope > button')].find(
    (b) => b.dataset.key === tag(node),
  )
}

function samplePosition(node: NonNullable<Change['node']>) {
  return center(sampleSlot(node)?.firstElementChild ?? rack)
}

// Reserve the slot now, but reveal it and start the match only on contact.
function deliver(change: Change, node: NonNullable<Change['node']>) {
  delivering = true
  const slot = sampleSlot(node)
  if (slot) {
    slot.classList.remove('new')
    slot.style.visibility = 'hidden'
  }
  const source = { x: w / 2, y: (h - detectorMargin) / 2 }
  const target = center(slot?.firstElementChild ?? rack)
  transfer.emerge(node.f, source, target, trackColor(proof.current()), () => {
    delivering = false
    if (slot) slot.style.removeProperty('visibility')
    sound('contact', 0.14, 1.2)
    if (objectivesMet()) finish(change)
    else teach('move')
    controls()
  })
}

function fly(f: Formula, from: Point, to: Point, ms = 420, delay = 0) {
  if (reduced.matches || !from || !to) return
  transfer.fly(f, from, to, ms, delay)
  invalidate()
}

function animateChange(change: Change, origin?: Point) {
  if (reduced.matches) return
  const { node, opened } = change
  if (!node) return
  const final = samplePosition(node)
  if (opened) fly(node.f, origin ?? { x: w / 2, y: h / 2 }, final, 510)
  else if (origin) fly(node.f, origin, final)
}
// Hints read the live experiment but never supply proof steps.
const callout = $('lesson')
const hint = $('hint')
function showHint(open: boolean) {
  document.body.classList.toggle('tips', open)
  hint.setAttribute('aria-expanded', String(open))
  if (open) markHintSeen()
}
function markHintSeen() {
  const id = callout.dataset.hint
  if (!id || view !== 'chamber' || campaign.seen?.[id]) return
  ;(campaign.seen ??= {})[id] = true
  persist()
}
function dismiss() {
  callout.hidden = true
  hint.setAttribute('aria-expanded', 'false')
}
hint.onclick = () => {
  if (callout.hidden) return showGuide()
  state.tipsOff = document.body.classList.contains('tips')
  showHint(!state.tipsOff)
  persist()
}
$('dismiss').onclick = () => {
  state.tipsOff = true
  showHint(false)
  persist()
}
function tip(id: string, body: string | string[], again = false) {
  id = level.id + '-' + id
  if (campaign.seen?.[id] && !again) return false
  callout.dataset.hint = id
  callout.querySelector('strong')!.textContent = tutorialText('common', 'ai-name')
  const message = callout.querySelector('div')!
  message.replaceChildren(...[body].flat().map(tutorialMarkup))
  callout.hidden = false
  showHint((level.workshop || !state.solved) && !state.tipsOff)
  return true
}
const guidance = () => ({
  level,
  tip,
  dialogue,
  inventory,
  actors,
  reading,
  look,
  proof,
})
function workshopTip(f: Formula) {
  if (build) explainWorkshop(guidance(), f)
}

function teach(event: LessonEvent, again = false) {
  if (state.solved || build || play) return
  if (level.control === 'build-rho') return dialogue('entry')
  explainExperiment(guidance(), event, again)
}

const { showLevels, showBook, showLaw, nextLevel, diagram } = discoveries({
  modal,
  action,
  selectLevel,
  current: () => ({
    index,
    browsing: view !== 'chamber',
    palette,
    inspecting: !!look,
  }),
})
function showGuide() {
  renderGuide({
    body: modal(level.title),
    level,
    capacity: capacity(),
    build: !!build,
    solved: state.solved,
    diagram,
  })
  if (level.control === 'build-rho' || level.control === 'beam')
    action(tutorialText('common', 'guide-letter'), () => openLetter(showGuide), 'neutral')
}
$('guide').onclick = showGuide
$('close').onclick = () => dialog.close()
dialog.onclose = () => {
  if (view === 'experiments' || view === 'discoveries') location.replace('./')
}
dialog.onclick = (e) => {
  if (e.target === dialog) {
    const r = dialog.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      dialog.close()
  }
}
$('levels').onclick = showLevels
$('book').onclick = () => showBook()
$('catalog').onclick = () => {
  if (!newDiscovery) return showBook()
  showLaw(newDiscovery, true)
  markDiscovery()
}
function toggleLaws() {
  if (drag || look || build || slide || busy() || !reading?.laws) return
  readTrack(null)
  last = performance.now()
  reading.laws.toggle()
  if (!campaign.seen?.tesseract) {
    ;(campaign.seen ??= {}).tesseract = true
    persist()
    speak(dialogueScene('common', 'tesseract')?.lines ?? [])
  }
}
$('back').onclick = () => depth(0)
$('advance').onclick = nextLevel
$('retry').onclick = () => selectLevel(index, true)
$('run').onclick = () => start()
$('clearDialog').onkeydown = (event) => event.stopPropagation()
$('clear').onclick = () => {
  if ($('clear').hidden) return
  confirmDiscard('chamber', () => {
    clearStage()
    controls()
    updateStagingHint()
  })
}
$('exit').onclick = () => {
  chamber()
  updateStagingHint()
}
$('collect').onclick = collect
$('gameMenu').querySelector('a')!.onclick = (event) => {
  if (!leavingLosesDraft() || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
    return
  event.preventDefault()
  $('gameMenu').hidePopover()
  requestSynthExit(() => {
    window.removeEventListener('beforeunload', warnOnUnload)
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
  if (level.workshop || !state.steps.length || state.solved) return selectLevel(index, true)
  modal('Restart ' + level.title + '?').append(
    element(
      'p',
      'Reset this level’s particles and run count. Your discoveries and best scores stay unlocked.',
    ),
  )
  action('Restart level', () => selectLevel(index, true), 'danger')
}
document.addEventListener('keydown', (e) => {
  if (!ready || canvas.inert || dialog.open || $('gameMenu').matches(':popover-open')) return
  if (busy()) {
    if (e.key === 'Escape' && !e.repeat && reading?.running) {
      e.preventDefault()
      $('exit').click()
    }
    return
  }
  if (build) {
    if (picking) {
      if (e.key === 'Escape' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z')) {
        e.preventDefault()
        closeForms()
      }
      return
    }
    if (
      !inLesson() &&
      !e.altKey &&
      !e.metaKey &&
      !e.ctrlKey &&
      (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
    ) {
      e.preventDefault()
      if (!e.repeat) turnDrawer(e.key === 'ArrowLeft' ? -1 : 1)
      return
    }
    if (e.key === 'Escape') {
      e.preventDefault()
      if (drag) cancelDrag()
      else if (build.address) {
        build.up()
        refreshBuilder()
      } else if (!inLesson() || build.firstPart) finishBuilder()
    }
    if (!drag && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault()
      if (!$('editUndo').disabled) {
        build.undo()
        refreshBuilder()
      }
    }
    return
  }
  if (e.key === 'Escape') {
    e.preventDefault()
    if (drag) cancelDrag()
    else if (look) depth(0)
    else if (reading?.laws?.active) toggleLaws()
    else if (reading && !state.solved) $('exit').click()
    else if (actors.length) $('clear').click()
    return
  }
  if (drag || (e.target instanceof Element && e.target.closest('input'))) return
  if (look) {
    if (['ArrowUp', '+', '='].includes(e.key)) depth(look.goal + 0.22)
    if (['ArrowDown', '-'].includes(e.key)) depth(look.goal - 0.22)
  } else {
    if (!reading && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      const id = e.key === 'ArrowUp' ? proof.current().parent : proof.children()[0]?.id
      if (id != null) {
        e.preventDefault()
        visit(id)
      }
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
      rotate(e.key === 'ArrowLeft' ? -0.085 : 0.085)
    if (
      e.code === 'Space' &&
      !reading &&
      !e.repeat &&
      !(e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible'))
    ) {
      e.preventDefault()
      start()
    }
    if (e.key === 'Home') {
      if (reading) resetEvent()
      else if (actors.length) face(anchor)
      else if (proof.tracks.length > 1) face(T.MathUtils.degToRad(proof.current().start))
    }
    if (!reading && e.key === 'End') face(trackAngle(proof.current()))
    if (reading && ['ArrowUp', 'ArrowDown'].includes(e.key))
      rotate(0, e.key === 'ArrowUp' ? 0.1 : -0.1)
  }
})
async function boot() {
  renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  scene = new T.Scene()
  camera = new T.PerspectiveCamera(67, 1, 0.003, 32)
  lights = [0, 1].map(() => new T.PointLight(0xaaccff, 0, 3.1, 2))
  fill = new T.PointLight(0xc5deff, 0.072, 4, 2)
  scene.add(...lights, fill)
  const manager = new T.LoadingManager()
  const textures = new Promise<void>((resolve) => (manager.onLoad = resolve))
  fx = assets(invalidate, manager)
  ;[vessel] = await Promise.all([
    installVessel(scene, renderer),
    textures,
    document.fonts.load('600 18px Space'),
    // Track IDs are painted once into WebGL textures.
    document.fonts.load('64px Share').catch(() => null),
  ])
  fx.steel = vessel.steel
  softNow = vessel.soft
  cache = staticDepth(renderer, scene, camera)
  focus = focusPass(renderer, scene, camera)
  transfer = transfers(fx)
  victory = makeVictory(fx)
  palette = makePalette(fx, bindTile)
  cues = makeGuides(scene, fx)
  tracks = makeTracks(scene, camera)
  ready = true
  watchPhases((now) => {
    if (letter) return
    if (dialog.open || (!build && !slide && !play && !reading?.running))
      palette.animate(now, softNow && !!submitted)
    if (
      !play &&
      !look &&
      !build &&
      !dialog.open &&
      !reading?.running &&
      (!reading || reading.det.animated) &&
      now - submittedAt > (softNow ? 125 : 30)
    )
      invalidate()
  })
  for (const b of document.querySelectorAll<HTMLButtonElement>('#toolbar button'))
    b.disabled = false
  if (view === 'chamber') selectLevel(gate(campaign.index) ?? campaign.index)
  else openTool()
  new ResizeObserver(measure).observe(stage)
  loading.hidden = true
  if (location.hash === '#compare') compare()
  window.addEventListener('hashchange', () => {
    if (location.hash === '#compare') compare()
  })
}
for (const b of document.querySelectorAll<HTMLButtonElement>('#toolbar button')) b.disabled = true
time(flight, -1)
export function startGame(initial: GameView) {
  view = initial
  boot().catch((e) => {
    console.error(e)
    loading.textContent = 'The chamber could not open. ' + e.message
  })
}
