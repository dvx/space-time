import { experimentId, trackColor } from './tracks'
import type { EventRow, Outcome } from './boom'
import type { Formula } from '@logic/formula'
import { particleName } from '@game/particle-names'
import type { Progress } from './campaign'
import type { Actor } from './inspection'
import type { makePalette } from './palette'
import type { Experiment, Collection, Change } from './scopes'
import { isExperiment, nextLabel, type Level } from './levels'
import { discoveryCount } from './discoveries'
import { $, element } from './dom'
import { tutorialText } from './tutorial'

interface Objective {
  level: Level
  state: Progress
  proof: Experiment
  reading: {
    row: EventRow
    outcomes: Outcome[]
    running: boolean
    returning?: { outcome: Outcome }
    laws: { active: boolean } | null
  } | null
}

interface InventoryView extends Objective {
  inventory: Collection
  palette: ReturnType<typeof makePalette>
  bindTile: Parameters<typeof makePalette>[1]
  visit(track: number): void
}

export function renderInventory(view: InventoryView, change?: Change) {
  const { level, proof, palette, bindTile } = view
  const orientation = level.control === 'orientation'
  const visits = orientation ? proof.visits() : 0
  const nextTrack = visits && !proof.complete() ? (visits === 2 ? 1 : 0) : undefined
  const strip = $('palette')
  palette.populate(strip, proof, level.virtuals, change, view.visit, nextTrack)
  strip.classList.toggle('orientation', orientation)
  const fr = proof.current()
  const stack = $('targetStack')
  stack.replaceChildren()
  stack.hidden = true
  $('targetName').hidden = orientation
  $('goal').style.setProperty('--original', trackColor(proof.tracks[0]))
  $('goal').classList.toggle('withTracks', level.virtuals)
  if (orientation) {
    $('targetLabel').textContent = tutorialText('tracks', 'visits')
    $('target').replaceChildren(element('span', experimentId(0), 'routeHome'))
    return
  }

  // An alternate track changes the available samples, never the assignment.
  const name = particleName(level.goal)
  $('targetLabel').textContent = fr.assumption
    ? tutorialText('tracks', 'original-target', { track: experimentId(0) })
    : tutorialText('tracks', 'target')
  const target = element('button', null, 'tile')
  target.dataset.reticle = 'goal'
  target.dataset.key = level.goal
  target.setAttribute('aria-label', tutorialText('tracks', 'target') + ' ' + name)
  const preview = palette.icon(level.goal)
  preview.setAttribute('aria-hidden', 'true')
  target.append(preview)
  bindTile(target, level.goal, true)
  $('target').replaceChildren(target)
  $('targetName').textContent = name
  if (!fr.assumption) return
  function reference(key: Formula, relation: string, virtual = false) {
    const row = element('div', null, 'trackReference')
    const icon = palette.icon(key, virtual)
    icon.setAttribute('aria-hidden', 'true')
    const particle = particleName(key)
    const label = element(
      'span',
      virtual ? tutorialText('tracks', 'virtual', { particle }) : particle,
    )
    label.prepend(element('small', relation))
    row.append(icon, label)
    stack.append(row)
  }
  reference(fr.assumption.f, experimentId(fr.id), true)
  if (fr.kind === 'cd' && !fr.openEnded) reference(fr.goal, tutorialText('tracks', 'satellite'))
  stack.hidden = false
}

interface Controls extends Objective {
  index: number
  staged: Actor[]
  build: boolean
  drag: boolean
  look: boolean
  play: boolean
  busy: boolean
  standalone: boolean
}

const run = $('run')
const label = run.querySelector('span')!
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
// Move only the face of the switch. Its hit area stays fixed.
run.onpointermove = (event) => {
  if (reduced.matches || run.disabled) return
  const box = run.getBoundingClientRect()
  const x = (event.clientX - box.left - box.width / 2) * 0.045
  const y = (event.clientY - box.top - box.height / 2) * 0.1
  label.style.translate = x + 'px ' + y + 'px'
}
run.onpointerleave = () => label.style.removeProperty('translate')

export function renderControls(view: Controls) {
  const { level, state, reading, index, staged, build, drag, look, play, busy } = view
  const freeze = busy || build,
    inChamber = !build && !look && !reading && !play
  const draftFirst = level.control === 'build-rho'
  const orientation = level.control === 'orientation'
  const experiment = isExperiment(level) && !view.standalone
  const done = state.solved
  document.body.classList.toggle('finished', done)
  document.body.classList.toggle('examining', look || !!reading)
  $('back').hidden = !look
  $('homeLink').hidden = look || (build && !level.workshop)
  $('hint').disabled = busy || drag
  $('chamber').inert = draftFirst && inChamber
  $('rack').hidden = draftFirst
  $('goal').hidden = view.standalone || done || draftFirst
  $('quest').hidden = view.standalone || done || draftFirst || (build && !level.workshop)
  $('quest').textContent = level.quest
  $('eventTarget').hidden =
    view.proof.current().kind !== 'id' || (!!reading?.row.annihilated && !reading.running)
  document.body.classList.toggle('derivation', level.virtuals && !build && !reading && !look)
  const creator = $('creator')
  creator.hidden = false
  creator.setAttribute('aria-pressed', String(build))
  const canOpenSynth = !done && inChamber
  creator.disabled =
    (level.workshop && (!draftFirst || done)) || busy || drag || (!build && !canOpenSynth)
  const synthLabel = tutorialText('common', build ? 'synth-close-label' : 'synth-open-label')
  creator.setAttribute('aria-label', synthLabel)
  creator.setAttribute('aria-expanded', String(build))
  $('book').title = discoveryCount()
  $('levels').title = view.standalone
    ? 'Experiments'
    : 'Chapter ' + level.chapter + ' · ' + level.title
  $('menu').disabled = $('guide').disabled = busy || drag
  $('catalog').disabled = $('book').disabled = (freeze && !done) || drag
  $('levels').disabled = $('restart').disabled = busy || drag || look
  $('restart').hidden = view.standalone
  // Keep both faces mounted. Leave BOOM works as soon as the detector opens.
  const exit = $('exit')
  $('ignition').hidden = !experiment || build || done
  run.inert = !!reading
  exit.inert = !reading
  exit.disabled = !reading || !!reading.returning || look || drag
  const virtual = !staged.length && level.virtuals
  run.disabled =
    !experiment ||
    done ||
    !inChamber ||
    drag ||
    (!staged.length && !virtual) ||
    (orientation && view.proof.visits() > 0)
  run.title = virtual ? 'Run empty to open an experiment in BOOM.' : 'Run experiment · Space'
  if (run.disabled) label.style.removeProperty('translate')
  $('resultTitle').textContent = draftFirst
    ? tutorialText(level.id, 'lesson-complete')
    : orientation
      ? tutorialText('tracks', 'lesson-complete')
      : tutorialText('common', 'experiment-complete')
  const next = nextLabel(index)
  $('advance').setAttribute('aria-label', next)
  $('advance').firstChild!.textContent = next === 'Experiments' ? next : 'Next'
  $('clear').hidden = !inChamber || state.solved || !staged.length
  $('clear').disabled = busy || drag
  const empty = reading && !freeze && !reading.outcomes.length
  $('warning').hidden = !empty
  exit.classList.toggle('primary', !!empty)
  if (empty && reading) {
    const { reason, limit } = reading.row
    $('warningTitle').textContent = limit ? 'Particle limit' : 'No reaction'
    $('warningJP').textContent = limit ? '上限' : '反応なし'
    $('warningText').textContent = reason ?? ''
  }
  for (const heading of document.querySelectorAll<HTMLButtonElement>('#palette .experimentHeading'))
    heading.disabled = !inChamber || drag || done
  for (const b of document.querySelectorAll<HTMLButtonElement>('#palette .tile,#target .tile')) {
    const id = b.dataset.key!
    b.disabled =
      draftFirst || orientation || busy || look || !!reading || (build && !!b.closest('#target'))
    const selected = reading ? reading.row.inputs.includes(id) : staged.some((o) => o.id === id)
    b.classList.toggle('chosen', selected && !b.closest('#target'))
  }
  $('chamber').setAttribute(
    'aria-label',
    draftFirst
      ? build
        ? tutorialText(level.id, 'drop-target')
        : synthLabel
      : build
        ? 'Synth. Drag to connect particles. Right-click a pair to change its form.'
        : look
          ? 'Inspect particle. Click outside the particle or zoom all the way out to return.'
          : reading?.laws?.active
            ? 'Singularity. Drag to rotate. Click or scroll in on a star to inspect a theorem.'
            : reading?.row.annihilated
              ? 'Annihilation. Select the particle in the middle to inspect it.'
              : reading
                ? empty
                  ? 'Collision event with no new particles. Drag to rotate.'
                  : 'Collision event. Drag to rotate. Click a track or scroll in to inspect its particle.'
                : 'Tokamak. Drag horizontally to rotate. Scroll over a particle to zoom.',
  )
}
