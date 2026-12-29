import { experimentId, trackColor } from '../chamber/tracks'
import type { EventRow, Outcome } from '../boom/boom'
import { particleName } from '@game/particle-names'
import type { Progress } from '../campaign/campaign'
import type { Actor } from '../chamber/inspection'
import type { makePalette } from './palette'
import type { Experiment, Collection, Change } from '../scopes'
import { isExperiment, type Level } from '../campaign/levels'
import { nextLabel } from '../campaign/campaign'
import { discoveryCount } from '../campaign/discoveries'
import { $, bindMagneticPull, element } from './dom'
import { storyText } from '../story'

interface Objective {
  level: Level
  state: Progress
  proof: Experiment
  reading: {
    row: EventRow
    outcomes: Outcome[]
    running: boolean
    returning?: { outcome: Outcome }
    laws: { active: boolean; count: number } | null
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
  const strip = $('palette')
  const arrival = palette.populate(strip, proof, level.virtuals, change, view.visit)
  const fr = proof.current()
  const rootCode = experimentId(proof.tracks[0])
  $('targetName').hidden = false
  $('goal').style.setProperty('--original', trackColor(proof.tracks[0]))
  $('goal').classList.toggle('withTracks', level.virtuals)

  // An alternate track changes the available samples, never the assignment.
  const name = particleName(level.goal)
  $('targetLabel').textContent = fr.assumption
    ? storyText('tracks', 'original-target', { track: rootCode })
    : storyText('tracks', 'target')
  const target = element('button', null, 'tile')
  target.dataset.reticle = 'goal'
  target.dataset.key = level.goal
  target.setAttribute('aria-label', storyText('tracks', 'target') + ' ' + name)
  const restriction = $('targetRestriction')
  restriction.hidden = !level.restriction
  restriction.textContent = level.restriction ?? ''
  if (level.restriction) target.setAttribute('aria-describedby', restriction.id)
  const preview = palette.icon(level.goal)
  preview.setAttribute('aria-hidden', 'true')
  target.append(preview)
  bindTile(target, level.goal, true)
  $('target').replaceChildren(target)
  $('targetName').textContent = name
  return arrival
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
bindMagneticPull(run, label)

export function renderControls(view: Controls) {
  const { level, state, reading, index, staged, build, drag, look, play, busy } = view
  const freeze = busy || build,
    inChamber = !build && !look && !reading && !play
  const draftFirst = !!level.lesson?.firstPart
  const experiment = isExperiment(level) && !view.standalone
  const done = state.solved
  document.body.classList.toggle('finished', done)
  document.body.classList.toggle('examining', look || !!reading)
  $('homeLink').hidden = look || (build && !level.workshop)
  $('hint').disabled = busy || drag
  $('chamber').inert = draftFirst && inChamber
  $('rack').hidden = draftFirst
  $('goal').hidden = view.standalone || done || draftFirst
  const canAnnihilate = reading?.outcomes.some((o) => o.node?.rule === 'id')
  $('eventTarget').hidden =
    view.proof.current().kind !== 'id' || (!!canAnnihilate && !reading?.running)
  document.body.classList.toggle('derivation', level.virtuals && !build && !reading && !look)
  const creator = $('creator')
  creator.hidden = false
  creator.setAttribute('aria-pressed', String(build))
  const canOpenSynth = !done && inChamber
  creator.disabled =
    (level.workshop && (!draftFirst || done)) || busy || drag || (!build && !canOpenSynth)
  const synthLabel = storyText('common', build ? 'synth-close-label' : 'synth-open-label')
  creator.setAttribute('aria-label', synthLabel)
  creator.setAttribute('aria-expanded', String(build))
  $('book').title = discoveryCount()
  $('levels').title = view.standalone ? 'Experiments' : level.chapterTitle + ' · ' + level.title
  $('menu').disabled = $('guide').disabled = busy || drag
  $('catalog').disabled = $('book').disabled = (freeze && !done) || drag
  $('levels').disabled = $('restart').disabled = busy || drag || look
  $('restart').hidden = view.standalone
  // Esc backs out one layer at a time.
  const exit = $('exit')
  $('ignition').hidden = build || (!look && (!experiment || done))
  run.inert = look || !!reading
  exit.inert = !run.inert
  exit.disabled = exit.inert || !!reading?.returning || drag
  const singularity = reading?.laws?.active
  const exitLabel = look ? 'Zoom Out' : singularity ? 'Collapse Singularity' : 'Leave the BOOM'
  if (exit.ariaLabel !== exitLabel) {
    exit.ariaLabel = exitLabel
    exit.querySelector('span')!.firstChild!.textContent = exitLabel
    exit.querySelector('b')!.textContent = look ? '縮小' : singularity ? '崩壊' : '退出'
  }
  const virtual = !staged.length && view.proof.canRunEmpty()
  run.disabled = !experiment || done || !inChamber || drag || (!staged.length && !virtual)
  run.title = virtual
    ? view.proof.cloud
      ? 'Run empty to open an experiment in the BOOM.'
      : 'Run empty to find the Singularity.'
    : 'Run experiment · Space'
  if (run.disabled) label.style.removeProperty('translate')
  $('resultTitle').textContent = draftFirst
    ? storyText(level.id, 'lesson-complete')
    : storyText('common', 'experiment-complete')
  const next = nextLabel(index)
  $('advance').setAttribute('aria-label', next)
  $('advance').firstChild!.textContent =
    next === 'Experiments' ? next : next === 'Return to campaign' ? 'Return' : 'Next'
  $('advance').title = next
  $('clear').hidden = !inChamber || state.solved || !staged.length
  $('clear').disabled = busy || drag
  const empty = reading && !freeze && !reading.outcomes.length && !reading.laws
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
    const collapsed = !!b.closest('[inert]')
    b.disabled =
      collapsed || draftFirst || busy || look || !!reading || (build && !!b.closest('#target'))
    const selected = reading ? reading.row.inputs.includes(id) : staged.some((o) => o.id === id)
    b.classList.toggle('chosen', !collapsed && selected && !b.closest('#target'))
  }
  $('chamber').setAttribute(
    'aria-label',
    draftFirst
      ? build
        ? storyText(level.id, 'drop-target')
        : synthLabel
      : build
        ? 'Synth. Drag to connect particles. Right-click a pair to change its form.'
        : look
          ? reading
            ? 'Inspect result. Browse with the mouse wheel or left and right arrows. Click outside to return.'
            : 'Inspect particle. Click outside the particle to return.'
          : reading?.laws?.active
            ? reading.laws.count
              ? 'Singularity. Drag to rotate. Click a flicker to inspect a law.'
              : 'Singularity. No laws available here. Press Escape to return to the BOOM.'
            : canAnnihilate
              ? 'Inspect the center for Annihilation or a fork for a Bond.'
              : reading
                ? reading.laws && !reading.outcomes.length
                  ? 'BOOM. Click the black sphere to enter the Singularity.'
                  : empty
                    ? 'Collision event with no new particles. Drag to rotate.'
                    : 'Collision event. Drag to rotate. Click a track to inspect its particle.'
                : 'Tokamak. Drag horizontally to rotate. Click a particle to inspect it.',
  )
}
