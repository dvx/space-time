// Coordinate the campaign, chamber, detector and Synth. Scopes owns proof state.
import * as T from 'three'
import { wrap, makeLab, identity as tag, formulaOf, type Lab, type Particle } from '@game/reactions'
import { confirmDiscard } from './discard'
import { materialHint } from './experiment-lessons'
import {
  readings,
  outcomeLabel,
  materialize,
  emptyRun,
  previewShape,
  type Outcome,
  type EventRow,
} from './boom'
import { type Formula } from '@logic/formula'
import { sound, holdParticle, releaseParticle, hoverDrop, dropParticle } from '@audio/playback'
import { staticDepth } from '@render/depth'
import { makeDetector, type DetectorHit } from '@render/detector'
import { focusPass } from '@render/focus'
import { clamp, Wheel } from '@ui/wheel'
import { particleName } from '@game/particle-names'
import { formula, makeModel, type ParticleRegion } from '@render/nucleus'
import { assets, tint, pos, shot, spacing } from '@render/orbits'
import { stagedParticle } from './staged'
import { watchPhases, chooseEffect } from '@render/phase'
import { installVessel } from '@render/vessel'
import { zeroPoint } from '@render/zero-point'
import { sweepMs as lampSweepMs } from '@render/vessel-lighting'
import { zoomPlot } from '@ui/zoom-plot'

import { campaign, completeLevel, persist, unlocks, gate, fresh, type Progress } from './campaign'
import { laws } from './chapter'
import { construction, transfers, type SynthItem, type SynthProposal } from './construction'
import { renderInventory, renderControls } from './controls'
import { makeTracks, returnDuration, experimentId } from './tracks'
import { children, inspectActions, sourceTrack, describeExperiment } from './experiments'
import { clock } from './dial'
import { discoveries, pendingDiscovery, type LawChoice } from './discoveries'
import { $, element, lessonParagraph } from './dom'
import { renderGuide } from './guide'
import { makeGuides, type Placement } from './guides'
import {
  ease,
  setChamberCamera,
  focusResult,
  placeInspection,
  containsParticle,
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
  explainModelPart,
  forms,
  rememberModel,
  savedModels,
  fromLibrary,
  type EditorPurpose,
  type Builder,
} from './synth-panel'
import { explainWorkshop, explainCompletion, explainExperiment, type LessonEvent } from './teaching'
import type { WorkbenchTextures } from './workbench'
import { analysis } from './spin/analysis'
import { substitution } from './spin/substitution'

interface Reading {
  det: ReturnType<typeof makeDetector>
  row: EventRow
  outcomes: Outcome[]
  selection?: { index: number; outcome: Outcome }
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
  | { type: 'move'; obj: Actor; key: string }
  | { type: 'tile'; key: string; target: boolean }
  | { type: 'rotate'; hit?: DetectorHit | null; awaitEvent?: boolean }
  | { type: 'look'; inside: boolean; part?: ParticleRegion | null }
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

let level: Level, lab: Lab, state: Progress, index: number, proof: Experiment
let spin: ReturnType<typeof analysis> | undefined
const settling = new Set<Actor>()
const canvas = $('chamber'),
  stage = $('stage'),
  loading = $('loading')
const extract = $('resultActions')
const check = $('check'),
  full = $('full'),
  panel = $('phasePanel')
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
const busy = () => !!play || !!reading?.running
const capacity = () =>
  ['beam', 'recirculate', 'reversal', 'repeat', 'generalize'].includes(level.control) ? 1 : 2
const canAdd = () => !state.solved && actors.length < capacity()
const flight = 1.5,
  spread = 2.08
const stagedByTrack = new Map<number, string[]>()
let tracks: ReturnType<typeof makeTracks>,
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
let submitted: WebGLSync | null = null,
  softNow = false,
  submittedAt = 0
let w = 1,
  h = 1,
  az = 0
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
  const x = stage.clientWidth,
    y = stage.clientHeight
  if (!x || !y || (x === w && y === h)) return
  w = x
  h = y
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
  const ball = stagedParticle(key, fx, node?.rule === 'ass')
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

function setChamberMode(mode: Frame['kind'] | 'complete') {
  $('completion').hidden = mode !== 'complete'
  return vessel.setMode(mode, az, reduced.matches)
}

// Committing and replaying experiments share the same proof engine.
function drawProof(change?: Change) {
  const references = renderInventory(
    { level, state, proof, reading, inventory, palette, bindTile, visit },
    change,
  )
  transfer.referencesFor(references)
  hoveredTrack = undefined
  cues.rings(proof.tracks.length === 1 && !state.solved)
  const kind = [...proof.frames].reverse().find((s) => s.assumption)?.kind || 'normal'
  const shifting = setChamberMode(state.solved && isExperiment(level) ? 'complete' : kind)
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
  const returned = change.closed
  const shifting = drawProof(change)
  if (proof.complete()) finish(!!returned)
  else {
    if (returned && change.node) {
      restoreStage()
      notify(particleName(change.node.f) + ' returned to the parent track.')
    }
    if (!shifting && !change.opened) sound('extract')
    if (!shifting && change.opened?.assumption) sound('contact')
    persist()
  }
  if (proof.tracks.length > 1 && !change.duplicate) face(trackAngle(proof.current()))
  controls()
  animateChange(change, origin)
  if (!state.solved) teach('move')
  else if (!level.workshop) completionTip(change)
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

function showExperiment(track: Frame) {
  const body = modal(experimentId(track.id))
  describeExperiment(
    body,
    track,
    track.parent == null ? undefined : proof.tracks[track.parent],
    diagram,
  )
}

// Switching tracks changes which collection is active. The proof itself stays intact.
function visit(id: number) {
  if (busy() || reading || look || drag || build || dialog.open) return
  const next = proof.tracks[id]
  if (!next) return
  if (next.archived || (state.solved && next.assumption)) return showExperiment(next)
  if (next === proof.current()) return face(trackAngle(next))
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
  if (state.steps.at(-1)?.[0] === 'focus') state.steps.pop()
  state.steps.push(step)
  drawProof(change)
  restoreStage()
  face(trackAngle(next))
  controls()
  persist()
  teach('focus', true)
}

function selectLevel(i: number, restart = false) {
  if (look || !levels[i] || busy() || gate(i) !== null) return
  spin?.dispose()
  spin = undefined
  if (suspended) {
    suspended.det.dispose()
    suspended = null
  }
  if (build) closeEditor()
  if (slide) settleBench()
  hideNotice()
  if (reading) {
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
  if (restart) campaign.states[i] = fresh()
  state = campaign.states[i] ??= fresh()
  level = levels[i]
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
  if (!level.analysis) state.solved = level.workshop ? !!state.model : proof.complete()
  drawProof()
  const firstLight = level.control === 'beam' && (!campaign.chamberLit || restart)
  const startLamps = firstLight && !reduced.matches
  vessel.power(startLamps ? 'start' : isExperiment(level) ? 'on' : 'standby')
  if (firstLight) campaign.chamberLit = true
  if (startLamps) sound('spin-up', 0.195)
  $('number').textContent =
    i < mainCount ? 'Ch. ' + level.chapter + ' · ' + level.number : 'Bonus ' + (i + 1 - mainCount)
  $('title').textContent = level.title
  document.title = 'Spacetime · ' + level.title
  time(flight, state.solved ? 4 : -1)
  controls()
  persist()
  if (restart && campaign.seen) {
    for (const key of Object.keys(campaign.seen || {}))
      if (key.startsWith(i + '-')) delete campaign.seen[key]
  }
  if (level.analysis) {
    const lesson = level.control.startsWith('meta-') ? substitution : analysis
    spin = lesson(
      level,
      state,
      renderer,
      fx,
      (text) => tip('spin', 'editor', level.title, text, true),
      () => {
        finish()
        controls()
      },
    )
  } else if (level.workshop) openEditor('lesson')
  else if (!state.solved) teach('enter', true)
}

function undo() {
  if (busy() || reading || look || drag || state.solved || !state.steps.length) return
  while (state.steps.at(-1)?.[0] === 'focus') state.steps.pop()
  state.steps.pop()
  selectLevel(index)
}

function finish(joined = false) {
  const discovery = pendingDiscovery(index)
  completeLevel(index)
  clearStage()
  time(0, 4)
  sound('extract', 0.25)
  if (isExperiment(level)) celebrateExperiment(joined, discovery)
}

const transferDuration = 500
function celebrateExperiment(joined: boolean, discovery?: string) {
  const completed = proof
  function onArrival() {
    if (proof !== completed) return
    setChamberMode('complete')
    cues.finish(reduced.matches)
    invalidate()
    if (!discovery) return
    // Give the chamber its full light sweep before opening the discovery.
    setTimeout(() => {
      if (
        proof !== completed ||
        dialog.open ||
        look ||
        drag ||
        $('gameMenu').matches(':popover-open')
      )
        return
      showLaw(discovery, true)
    }, lampSweepMs)
  }
  if (reduced.matches) onArrival()
  else setTimeout(onArrival, (joined ? returnDuration : 0) + transferDuration)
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
  })
  if (level.analysis) {
    cues.hide()
    $('next').hidden = false
    $('next').disabled = !state.solved
    invalidate()
    return
  }
  $('next').disabled = false
  inspectActions(proof, look, staged.length < capacity() && !state.solved && level.virtuals)
  tracks.root.visible = level.virtuals && !look && !reading && !build
  if (look || reading) cues.hide()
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

function setFormula(key: Formula) {
  full.replaceChildren()
  const s = document.createElement('span')
  const bits = formula(key).split('¬')
  bits.forEach((t, i) => {
    if (i) {
      const n = document.createElement('i')
      n.textContent = '¬'
      s.append(n)
    }
    s.append(t)
  })
  full.append(s, ' ')
  full.hidden = true
  check.textContent = 'Check formula'
  check.setAttribute('aria-expanded', 'false')
}
// A single lens opens staged samples, inventory tiles, goals, and products.
function begin(
  item: Actor | Sample,
  goal: number,
  source: Inspection['source'] = 'staged',
  shape?: { key: string; wildcardPath?: string },
) {
  if (play || look || !ready || !item || reading?.running) return
  turn = null
  highlight(null)
  const model = makeModel(shape?.key ?? item.key, fx, shape?.wildcardPath)
  const detector = source === 'result' ? reading?.det : null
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
    name: item.key ? particleName(item.key) : '未確定',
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
  check.hidden = !item.key
  if (item.key) setFormula(item.key)
  const outcome = reading?.selection?.outcome
  $('materialize').hidden = !outcome?.edit
  $('collect').disabled = !outcome?.step
  const destination = $('destination')
  destination.hidden = !outcome?.destination
  destination.textContent = outcome?.destination ? '↑ ' + outcome.destination : ''
  destination.style.color = outcome?.destinationColor ?? ''
  appendDetails(item.node)
  dismiss()
  teach(reading ? 'result' : 'inspect', true)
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

function leave() {
  if (!look) return
  if (look.source === 'compare') {
    document.body.classList.remove('comparing')
    $('compare').hidden = true
    if (location.hash === '#compare') history.replaceState(null, '', location.pathname)
  }
  const { model, item, radius } = look
  model.dispose()
  item.ball.traverse((o) => o.layers.set(0))
  item.ball.visible = true
  item.ball.scale.setScalar(radius)
  if ('temp' in item && item.temp) remove(item)
  if (reading) {
    reading.hit = null
    reading.det.resolve(null)
  }
  extract.hidden = panel.hidden = $('aim').hidden = true
  dismiss()
  hideNotice()
  look = null
  full.hidden = true
  readyAfter = performance.now() + 115
  mouse.x = -1000
  canvas.style.cursor = 'grab'
  controls()
  if (!reading && !state.solved && proof.current().kind === 'normal') {
    if (level.control === 'beam') updateStagingHint()
    else if (!actors.length && level.title === 'Resonant transfer' && item.key === 'AB>')
      tip(
        'copy',
        'palette',
        'Match the nucleus',
        'You have an exact match for the nucleus. Drag Rho and Pion onto the dotted track, one at a time.',
        true,
      )
  }
}

function depth(level: number) {
  if (!look || play) return
  const goal = level < 1e-8 ? 0 : clamp(level, 0, 1)
  if (goal === look.goal) return
  if (!goal && reading?.selection?.outcome.edit?.model) {
    const event = reading
    wheel.hold()
    look.goal = 1
    request()
    return confirmDiscard(modal, action, () => {
      event.selection = undefined
      depth(0)
    })
  }
  if (look.source === 'staged' && goal < look.z && !look.returning && 'angle' in look.item) {
    look.returning = { start: look.z, angle: az, delta: wrap(look.item.angle - az) }
  }
  look.goal = goal
  if (!goal) {
    look.selection = null
    wheel.hold()
    full.hidden = true
    check.textContent = 'Check formula'
    check.setAttribute('aria-expanded', 'false')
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
  const speed = f.goal === 0 ? 0.02 : 0.009
  f.z = mix(f.z, f.goal, reduced.matches ? 1 : 1 - Math.exp(-dt * speed))
  if (Math.abs(f.z - f.goal) < (f.goal === 0 ? 0.012 : 0.002)) f.z = f.goal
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
  if (!look) return
  const selected = look.selection,
    over = drag ? null : aimPart()
  const p = selected || over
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

  canvas.style.cursor = over
    ? 'pointer'
    : insideParticle()
      ? look.goal >= 1
        ? 'default'
        : 'zoom-in'
      : 'zoom-out'
}
function selectPart(part: ParticleRegion | null) {
  if (!look) return
  look.selection = part
  setFormula(part?.key ?? look.item.key)
  if (!part) appendDetails(look.item.node)
  inspectActions(
    proof,
    look,
    actors.filter((a) => !a.temp).length < capacity() && !state.solved && level.virtuals,
  )
  focusCursor()
  invalidate()
}

$('parentPart').onclick = () => {
  if (!look?.selection) return
  const path = look.selection.path.slice(0, -1)
  selectPart(path ? (look.model.region(path) ?? null) : null)
}
$('stageSample').onclick = () => {
  if (!look || reading || look.source !== 'tile') return
  const id = look.item.id
  leave()
  stageItem(id)
}
$('viewExperiment').onclick = () => {
  if (!look?.item.node) return
  const frame = sourceTrack(proof, look.item.node)
  if (frame) showExperiment(frame)
}
// BOOM keeps its orbit while the player inspects a result.
function openEvent(row: EventRow, origin: Point | null) {
  turn = null
  highlight(null)
  const outcomes = readings(row, proof)
  const det = makeDetector(fx, { ...row, products: outcomes })
  reading = {
    det,
    outcomes,
    row,
    t: 0,
    running: true,
    yaw: 0,
    pitch: 0,
    orbit: new T.Quaternion(),
    hit: null,
    origin,
    first: true,
  }
  wheel.clear()
  last = performance.now()
  controls()
}

function inspectOutcome(index: number, draft?: Outcome) {
  if (!reading) return
  const item = draft ?? reading.outcomes[index]
  const ball = reading.det.resolve(index)
  if (!ball) return
  reading.selection = { index, outcome: item }
  const shape = previewShape(item)
  return begin(
    { ball, key: item.key, id: item.node ? tag(item.node) : '', node: item.node },
    1,
    'result',
    shape,
  )
}

function resolvePick(hit: DetectorHit | null | undefined) {
  if (!reading || reading.running || look || !hit) return
  hideNotice()
  dismiss()
  if (hit.product == null) return notify('Debris · No particle detected')
  inspectOutcome(hit.product)
}

let suspended: Reading | null = null
$('materialize').onclick = () => {
  if (!reading || !look || !resolved()) return
  const edit = reading.selection?.outcome.edit
  if (!edit) return
  suspended = reading
  leave()
  reading = null
  openEditor('materialize', edit.model)
}

function resumeReading(item?: Outcome) {
  const event = suspended
  if (!event) return
  closeEditor(true)
  settleBench()
  reading = event
  suspended = null
  const selection = event.selection
  event.selection = undefined
  wheel.hold()
  if (!item || !selection) {
    controls()
    teach('boom', true)
    return
  }
  // Drafts live in the inspector. The detector keeps the original run.
  const inspection = inspectOutcome(selection.index, item)
  if (inspection) inspection.z = 1
}

function chamber() {
  if (!reading || look) return
  hideNotice()
  reading.det.dispose()
  dismiss()
  reading = null
  mouse.x = -1000
  canvas.style.cursor = 'grab'
  wheel.hold()
  time(flight, state.solved ? 4 : -1)
  controls()
}

function collect() {
  if (look?.source !== 'result' || !resolved() || extract.hidden || !reading) return
  const step = reading.selection?.outcome.step
  if (!step) return
  leave()
  chamber()
  record(step, { x: w / 2, y: h / 2 })
}

function start() {
  if (spin || build || play || look || reading || drag || !ready || state.solved) return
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
        virtual: node?.rule === 'ass',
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
      teach('boom')
    } else request()
  }
  if (r.t >= 0.51) r.origin = null
  r.det.update({
    t: r.t,
    orbit: r.orbit,
    w,
    h,
    hover: r.hit,
    origin: r.origin,
    margin: 46,
  })
  if (r.origin && r.t < 0.166) {
    lights.forEach((l) => (l.intensity = 4.2 * (1 - ease(r.t / 0.13))))
    placeCamera()
    if (softNow) cache()
    else renderer.render(scene, camera)
    renderer.autoClear = false
    renderer.clearDepth()
  }
  renderer.render(r.det.scene, r.det.camera)
  renderer.autoClear = true
}

function drawChamber(elapsed: number) {
  placeCamera()
  if (play?.motion === 'empty') {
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
  if (spin) {
    spin.draw(now)
    last = now
    request()
    return
  }
  if (slide && (look || reading || play)) settleBench()
  if (look) focusFrame(now)
  const dt = clamp((now - last) / 1000, 0, 0.42)
  last = now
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
  if (!dirty && !reading?.running && !look && !build) return
  dirty = false
  if (look) {
    // Rebase every frame so a cursor tug never feeds back into the camera.
    look.item.ball.getWorldPosition(look.model.root.position)
    if (reading) focusResult(look, reading.det.camera, w, h)
    else {
      placeCamera()
      for (const o of actors) updateActor(o)
    }
    placeInspection(look, {
      w,
      h,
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
      look.item.node?.rule === 'ass' ||
      (look.source === 'result' && !!reading?.selection?.outcome.virtual)
    focus(look.z, look.world, look.eye, compare || virtual, compare)
    if (!reduced.matches) request()
  } else if (reading) drawEvent(dt)
  else if (slide) {
    drawChamber(elapsed)
    travel(now)
  } else if (build) paintBuilder(now)
  else drawChamber(elapsed)
  if (
    look?.source !== 'compare' &&
    transfer.draw(renderer, camera, w, h, reduced.matches ? 0 : now)
  )
    invalidate()
  submittedAt = now
  submitted = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
  gl.flush()
}
// Pointer capture keeps the drop target stable across the canvas and rack.
function coords(e: MouseEvent) {
  const b = canvas.getBoundingClientRect()
  mouse.x = e.clientX - b.left
  mouse.y = e.clientY - b.top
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
  if (!reading || reading.running || !reading.outcomes.length) return null
  return reading.det.hit(mouse.x, mouse.y)
}

function readTrack(hit: DetectorHit | null) {
  if (!reading) return
  if (reading.hit !== hit) {
    if (reading.hit?.product != null) hideNotice()
    reading.hit = hit
    if (hit?.product != null) {
      const label = outcomeLabel(reading.outcomes[hit.product])
      if (label) showNotice(label)
    }
    invalidate()
  }
  canvas.style.cursor = hit?.product != null ? 'pointer' : hit ? 'crosshair' : 'grab'
}

function wheelInput(e: WheelEvent) {
  if (spin) return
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
    if (
      e.target instanceof Node &&
      !dialog.open &&
      (e.target === canvas ||
        (look &&
          !full.contains(e.target) &&
          !(rack.contains(e.target) && strip.scrollHeight > strip.clientHeight)))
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
    if (!target && !look && !build) e.preventDefault()
    if (build && !target)
      return grab(e, { type: 'build', part: { f: formulaOf(b.dataset.key ?? key) } })
    if (build) return
    if (look) return
    if (e.shiftKey && !target && canAdd()) {
      dropParticle(true)
      stageItem(b.dataset.key ?? key)
      return
    }
    grab(e, { type: 'tile', key: b.dataset.key ?? key, target })
  }
  // Mouse releases are handled together with the 3D drag targets below.
  b.onclick = (e) => {
    if (e.detail !== 0) return
    if (build) {
      if (!target) explainPart({ f: formulaOf(b.dataset.key ?? key) })
      return
    }
    inspectTile(b.dataset.key ?? key, target)
  }
}
canvas.addEventListener('pointerdown', (e) => {
  if (spin) return
  if (e.button !== 0 || !ready || drag) return
  coords(e)
  // A drag may start on the impact flash before the BOOM scene is ready.
  if (play) return grab(e, { type: 'rotate', awaitEvent: true })
  if (build) {
    const part = build.hover(mouse.x, mouse.y)
    if (part) return grab(e, { type: 'build', part })
    return
  }
  if (look?.source === 'compare') return
  if (look) return grab(e, { type: 'look', inside: insideParticle(), part: aimPart() })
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
  const x = mouse.x + canvas.getBoundingClientRect().left,
    y = mouse.y + canvas.getBoundingClientRect().top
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

function clearDrag(keepModel = false) {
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
  if (spin || !ready || dialog.open) return
  if (play) {
    if (drag?.type === 'rotate' && drag.awaitEvent && drag.id === e.pointerId) {
      drag.x = e.clientX
      drag.y = e.clientY
    }
    return
  }
  coords(e)
  if (!drag) {
    if (e.target !== canvas) return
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
    transfer.grab(formulaOf(g.key), inventory.get(g.key)?.rule === 'ass')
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
  if (spin || drag) return
  if (look) {
    mouse.x = -1000
    focusCursor()
    return
  }
  mouse.x = -1000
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
      const inside = insideParticle()
      if (g.inside && inside && g.part && look.goal >= 0.95) {
        selectPart(g.part)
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
  if (spin) return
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
check.onclick = () => {
  full.hidden = !full.hidden
  check.textContent = full.hidden ? 'Check formula' : 'Hide formula'
  check.setAttribute('aria-expanded', String(!full.hidden))
  measure()
  invalidate()
}

function modal(title: string) {
  if (drag) cancelDrag()
  $('modalTitle').textContent = title
  $('modalActions').replaceChildren()
  $('modalBody').replaceChildren()
  if (!dialog.open) dialog.showModal()
  return $('modalBody')
}

function action(text: string, fn: () => void) {
  const b = element('button', text, 'eu-btn')
  b.dataset.variant = 'primary'
  b.onclick = () => {
    dialog.close()
    fn()
  }
  $('modalActions').append(b)
}
let build: Builder | null = null,
  transfer: ReturnType<typeof transfers>
let slide: { opening: boolean; instrument: Builder; start: number | null } | null = null
const benchUI = $('builder')
// Use a translated viewport for the actual Three.js scene. The chamber
// keeps its full field of view beneath it, even on a mid-slide reversal.
function settleBench() {
  if (!slide) return
  if (!slide.opening) {
    slide.instrument.dispose()
    benchUI.hidden = true
    $('trayLabels').replaceChildren()
  }
  benchUI.style.transform = ''
  benchUI.inert = false
  slide = null
  invalidate()
}

function moveBench(opening: boolean) {
  if (!build) return
  if (slide) settleBench()
  slide = { opening, instrument: build, start: null }
  benchUI.inert = true
  if (opening) benchUI.style.transform = 'translateY(100vh)'
  if (reduced.matches) settleBench()
  else invalidate()
}

function travel(now: number) {
  if (!slide) return
  const { opening, instrument } = slide
  // Each rail recording reaches its mechanical stop 360 ms into travel.
  if (slide.start === null) {
    slide.start = now
    sound(opening ? 'slide-up' : 'slide-down')
  }
  const progress = ease(clamp((now - slide.start) / 360, 0, 1))
  const y = Math.round(h * (opening ? 1 - progress : progress))
  if (reduced.matches || (opening ? y === 0 : y === h)) {
    settleBench()
    if (build) paintBuilder(now)
    return
  }
  benchUI.style.transform = 'translateY(' + y + 'px)'
  if (y < h) {
    renderer.setViewport(0, -y, w, h)
    renderer.setScissor(0, 0, w, h - y)
    renderer.setScissorTest(true)
    if (opening) paintBuilder(now)
    else instrument.render(renderer, camera, now, true, false)
    renderer.setScissorTest(false)
    renderer.setViewport(0, 0, w, h)
  }
  invalidate()
}
// A fast second action should always take precedence over the animation.
document.addEventListener('pointerdown', settleBench, true)
document.addEventListener('keydown', settleBench, true)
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
  if (!p.fromModel) return true
  return p.whole || p.peel || !!p.path
}
$('trayLabels').onpointerdown = (e) => {
  if (!build || e.button !== 0 || drag) return
  if (!(e.target instanceof HTMLElement)) return
  const part = build.visible[Number(e.target.dataset.index)]
  if (part?.hit) grab(e, { type: 'build', part })
}

function library() {
  $('builder').style.setProperty(
    '--rack-bottom',
    (inventory.size ? rack.getBoundingClientRect().bottom + 14 : 16) + 'px',
  )
  const root = $('models')
  root.replaceChildren()
  $('modelLibrary').hidden = level.workshop || !savedModels().length
  if ($('modelLibrary').hidden) return
  for (const key of savedModels()) {
    const f = fromLibrary(key, level.atoms)
    const row = element('div', null, 'modelRow')
    const select = element('button', particleName(f))
    select.title = 'Drag ' + particleName(f) + ' onto the workbench'
    select.onpointerdown = (e) => {
      if (e.button === 0 && !drag) grab(e, { type: 'build', part: { f, saved: true } })
    }
    select.onclick = (e) => {
      if (!e.detail && build) explainPart({ f, saved: true })
    }
    const remove = element('button', '×')
    remove.setAttribute('aria-label', 'Forget saved model ' + particleName(f))
    remove.title = 'Remove from saved models'
    remove.onclick = () => {
      campaign.models = savedModels().filter((k) => k !== key)
      persist()
      library()
      refreshBuilder()
    }
    row.append(select, remove)
    root.append(row)
  }
}

function explainPart(p: SynthItem) {
  if (!build) return
  explainModelPart(build, level, p)
  invalidate()
}

function refreshBuilder() {
  if (!build) return
  closeForms()
  if (level.workshop && !state.solved && build.key() === level.goal) {
    state.model = level.goal
    finish()
    controls()
  }
  renderEditorControls({ build, level, state, inventory, setFormula, dismiss, workshopTip })
  invalidate()
}

function closeEditor(departing = false) {
  if (!build) return
  closeForms()
  if (departing && build.draft) build.draft.model.root.visible = false
  moveBench(false)
  build = null
  document.body.classList.remove('building', 'training')
  dismiss()
  full.hidden = true
  mouse.x = -1000
  canvas.style.cursor = 'grab'
  controls()
}

function finishBuilder(key?: Formula, origin?: Point) {
  if (!build) return
  if (suspended) {
    const edit = suspended.selection?.outcome.edit
    if (!key) {
      if (build.key() || edit?.model) return confirmDiscard(modal, action, () => resumeReading())
      return resumeReading()
    }
    if (edit) {
      const outcome = materialize(proof, suspended.row, edit, key)
      if (outcome) resumeReading(outcome)
    }
    return
  }
  if (level.workshop) {
    if (state.solved) nextLevel()
    return
  }
  if (key && build.law) {
    const { id, input } = build.law
    const step: Step = [id, input ? tag(input) : null, key]
    const candidate = lab.apply(id, input, key)
    if (!candidate || (inventory.has(tag(candidate)) && candidate.f !== proof.current().goal)) {
      notify(
        candidate
          ? 'That particle is already in your collection.'
          : 'This combination exceeds the particle limit.',
      )
      return
    }
    closeEditor()
    record(step, origin)
    return
  }
  closeEditor()
  teach('resume', true)
}

function paintBuilder(now: number) {
  if (!build) return
  placeCamera()
  build.draw(camera, w, h, az, now, mouse, reduced.matches, !(inLesson() && state.solved))
  const complete = inLesson() && state.solved
  const dragging = !complete && drag?.type === 'build' && drag.moved && draggablePart(drag.part)
  renderPreview({ build, w, h, mouse, picking: !!picking, complete, dragging, draggablePart })
  build.render(renderer, camera, now, reduced.matches, dragging)
  if (!reduced.matches) {
    dirty = true
    request()
  }
}

function openEditor(purpose: EditorPurpose = 'model', initial = '', law: LawChoice | null = null) {
  if (spin || look || reading || busy() || drag || build) return
  dismiss()
  hideNotice()
  turn = null
  highlight(null)
  transfer.clear()
  const previousBench = !!slide && !slide.opening
  if (slide) settleBench()
  const material = suspended?.selection?.outcome.edit
  build = Object.assign(
    construction({
      level,
      inventory,
      fx,
      material,
      allowed: (f) => !material || !suspended || !!materialize(proof, suspended.row, material, f),
      templates: level.workshop ? [] : savedModels().map((f) => fromLibrary(f, level.atoms)),
    }),
    { purpose, law, material, help: '' },
  )
  build.reset()
  if (level.workshop && state.solved) {
    build.set(state.model!, false)
  } else if (initial) build.set(initial)
  benchUI.hidden = false
  if (!previousBench && purpose !== 'lesson') {
    moveBench(true)
  }
  document.body.classList.add('building')
  document.body.classList.toggle('training', level.workshop)
  library()
  controls()
  refreshBuilder()
  if (material) {
    const message = materialHint(level.title, material)
    tip('materialize', 'confirm', 'Materialize', message, true)
  } else if (!law && !level.workshop && inventory.size < 5) {
    tip(
      'edit-free',
      'confirm',
      'Synth',
      'Drag one particle onto another and choose a form. Right-click a pair to change its form.',
    )
  }
}
$('creator').onclick = () => openEditor()
$('cancelTarget').onclick = () => finishBuilder()
$('commitTarget').onclick = () => {
  if (build) finishBuilder(build.key(), { x: w * 0.5, y: h * 0.391 })
}
$('saveModel').onclick = () => {
  if (!build || !build.key()) return
  rememberModel(build.key())
  library()
  refreshBuilder()
}
$('draftFormula').onclick = () => {
  if (!build?.key()) return
  full.hidden = !full.hidden
  $('draftFormula').textContent = full.hidden ? 'Check formula' : 'Hide formula'
}
$('parentModel').onclick = () => {
  build?.up()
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
$('prevPart').onclick = () => {
  build?.turn(-1)
  invalidate()
}
$('nextPart').onclick = () => {
  build?.turn(1)
  invalidate()
}
function center(node: Element) {
  const r = node.getBoundingClientRect()
  return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5 }
}

function fly(f: Formula, from: Point, to: Point, ms = 420, delay = 0) {
  if (reduced.matches || !from || !to) return
  transfer.fly(f, from, to, ms, delay)
  invalidate()
}

function animateChange(change: Change, origin?: Point) {
  if (reduced.matches) return
  const { node, opened, closed } = change
  const dest =
    node &&
    [...strip.querySelectorAll<HTMLButtonElement>(':scope > button')].find(
      (b) => b.dataset.key === tag(node),
    )
  const target = center($('target'))
  if (opened?.kind === 'id') {
    const mark = center($('eventTarget'))
    $('target').animate(
      [
        {
          transform:
            'translate(' + (mark.x - target.x) + 'px,' + (mark.y - target.y) + 'px) scale(3)',
        },
        { transform: 'none' },
      ],
      { duration: 350, easing: 'ease-out' },
    )
    $('eventTarget').animate([{ opacity: 0 }, { opacity: 1 }], {
      delay: 120,
      duration: 310,
      fill: 'backwards',
    })
  } else if (opened || closed) {
    $('target').animate(
      [
        { transform: 'scale(.66)', opacity: 0.22 },
        { transform: 'scale(1.06)', offset: 0.75 },
        { transform: 'scale(1)', opacity: 1 },
      ],
      { duration: 330, easing: 'ease-out' },
    )
  }
  if (!dest?.firstElementChild || !node) return
  const final = center(dest.firstElementChild)
  if (opened) fly(node.f, origin ?? target, final, 510)
  else if (closed) {
    placeCamera()
    const angle = T.MathUtils.degToRad(closed.end!) - trackAngle(proof.current())
    const point = pos(az + angle).project(camera)
    const join = { x: ((point.x + 1) * w) / 2, y: ((1 - point.y) * h) / 2 }
    fly(node.f, origin ?? { x: w / 2, y: h / 2 }, join, returnDuration)
    fly(node.f, join, final, transferDuration, returnDuration)
  } else if (origin) fly(node.f, origin, final)
}
// Hints read the live experiment but never supply proof steps.
const callout = $('lesson')
function dismiss() {
  callout.hidden = true
}
$('dismiss').onclick = dismiss
function tip(id: string, side: string, title: string, body: string | string[], again = false) {
  const seen = (campaign.seen ??= {})
  if (id !== 'boom') id = index + '-' + id
  if (seen[id] && !again) return false
  seen[id] = true
  callout.classList.toggle('onDetector', !!reading && !look)
  callout.dataset.side = side
  callout.querySelector('strong')!.textContent = title
  const message = callout.querySelector('div')!
  message.replaceChildren(...[body].flat().map(lessonParagraph))
  if (side === 'palette' || reading)
    callout.style.setProperty('--rack-end', rack.getBoundingClientRect().bottom + 12 + 'px')
  callout.hidden = false
  persist()
  return true
}
const guidance = () => ({
  level,
  state,
  tip,
  dismiss,
  inventory,
  actors,
  reading,
  look,
  frame: proof.current(),
  proof,
})
function workshopTip(f: Formula) {
  if (build) explainWorkshop(guidance(), f)
}

function completionTip(change: Change) {
  explainCompletion(guidance(), change)
}

function teach(event: LessonEvent, again = false) {
  if (spin || state.solved || build || play) return
  explainExperiment(guidance(), event, again)
}

const { showLevels, showBook, showLaw, nextLevel, diagram, shellPairs } = discoveries({
  modal,
  action,
  selectLevel,
  inventory,
  current: () => ({
    index,
    level,
    palette,
    solved: state.solved,
    inspecting: !!look,
    viewingEvent: !!reading,
  }),
  apply: (choice) => openEditor('law', '', choice),
})
function appendDetails(n?: Particle) {
  if (!n) return
  const info = element('div', null, 'details')
  if (look?.source === 'result') {
    const labels: Record<string, string> = {
      adj: 'Bond',
      add: 'Superposition',
      s: 'Separation',
      mtp: 'Resolution',
      mp: 'Resonant transfer',
      mt: 'Backscatter',
      id: 'Annihilation',
      cd: 'Resonance',
      r: 'Recirculation',
      dn: laws.dn.name,
    }
    const name = n.law ? laws[n.law].name : labels[n.rule]
    if (name) info.append(element('span', name))
  }
  if (info.childElementCount) full.append(info)
}

function showGuide() {
  renderGuide({
    body: modal(level.title),
    level,
    goal: proof.current().goal,
    selected: look?.item.key,
    inventory,
    capacity: capacity(),
    build: !!build,
    diagram,
    shellPairs,
  })
}
$('guide').onclick = showGuide
$('close').onclick = () => dialog.close()
dialog.onclick = (e) => {
  if (e.target === dialog) {
    const r = dialog.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      dialog.close()
  }
}
$('levels').onclick = showLevels
$('book').onclick = () => showBook()
$('next').onclick = nextLevel
$('run').onclick = () => start()
$('clear').onclick = () => {
  clearStage()
  controls()
  updateStagingHint()
}
$('exit').onclick = () => {
  chamber()
  updateStagingHint()
}
$('undo').onclick = undo
$('collect').onclick = collect
$('gameMenu').addEventListener(
  'click',
  (e) => {
    if (e.target instanceof Element && e.target.closest('button:not(#sound)'))
      $('gameMenu').hidePopover()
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
  action('Restart level', () => selectLevel(index, true))
}
document.addEventListener('keydown', (e) => {
  if (spin || !ready || busy() || dialog.open || $('gameMenu').matches(':popover-open')) return
  if (build) {
    if (picking) {
      if (e.key === 'Escape' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z')) {
        e.preventDefault()
        closeForms()
      }
      return
    }
    if (e.key === 'Escape') {
      e.preventDefault()
      if (drag) cancelDrag()
      else if (build.address) {
        build.up()
        refreshBuilder()
      } else if (!inLesson()) finishBuilder()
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
    else if (reading && !state.solved) $('exit').click()
    else if (actors.length) $('clear').click()
    return
  }
  if (drag || (e.target instanceof Element && e.target.closest('input'))) return
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault()
    undo()
    return
  }
  if (look) {
    if (['ArrowUp', '+', '='].includes(e.key)) depth(look.goal + 0.22)
    if (['ArrowDown', '-'].includes(e.key)) depth(look.goal - 0.22)
  } else {
    if (!reading && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      const id = e.key === 'ArrowUp' ? proof.current().parent : children(proof)[0]?.id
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
  ])
  fx.steel = vessel.steel
  softNow = vessel.soft
  cache = staticDepth(renderer, scene, camera)
  focus = focusPass(renderer, scene, camera)
  transfer = transfers(fx)
  palette = makePalette(fx, bindTile)
  cues = makeGuides(scene, fx)
  tracks = makeTracks(scene, camera)
  ready = true
  watchPhases((now) => {
    if (dialog.open || (!play && !reading?.running)) {
      const gl = renderer.getContext() as WebGL2RenderingContext
      if (!softNow || !submitted || gl.clientWaitSync(submitted, 0, 0) !== gl.TIMEOUT_EXPIRED)
        palette.animate(now)
    }
    if (
      !play &&
      !look &&
      !spin &&
      !build &&
      !dialog.open &&
      !reading?.running &&
      (!reading || (!reduced.matches && reading.det.hasWildcards())) &&
      now - submittedAt > (softNow ? 125 : 30)
    )
      invalidate()
  })
  for (const b of document.querySelectorAll<HTMLButtonElement>('#toolbar button'))
    b.disabled = false
  selectLevel(gate(campaign.index) ?? campaign.index)
  new ResizeObserver(measure).observe(stage)
  loading.hidden = true
  if (location.hash === '#compare') compare()
  window.addEventListener('hashchange', () => {
    if (location.hash === '#compare') compare()
  })
}
for (const b of document.querySelectorAll<HTMLButtonElement>('#toolbar button')) b.disabled = true
time(flight, -1)
boot().catch((e) => {
  console.error(e)
  loading.textContent = 'The chamber could not open. ' + e.message
})
