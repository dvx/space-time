import { experimentId, trackColor } from '../chamber/tracks'
import { particleName } from '@game/particle-names'
import { nextAction, type Progress } from '../campaign/progress'
import type { Actor } from '../chamber/inspection'
import type { Flight, Reading } from '../session'
import type { makePalette } from './palette'
import type { Experiment, Change } from '../scopes'
import { isExperiment, type Level } from '../campaign/levels'
import { discoveryCount } from './discoveries'
import { $, bindMagneticPull, element } from './dom'
import { storyText } from '../story'

interface InventoryView {
  level: Level
  proof: Experiment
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

interface Controls {
  state: Progress
  reading: Reading | null
  level?: Level
  index: number
  staged: Actor[]
  build: boolean
  drag: boolean
  look: boolean
  play: boolean
  busy: boolean
  runMode: Flight['motion'] | null
}

const run = $('run')
const label = run.querySelector('span')!
bindMagneticPull(run, label)

function chamberDescription({ level, build, look, reading }: Controls, canAnnihilate: boolean) {
  if (level?.workshop === 'place')
    return build ? storyText(level.id, 'drop-target') : storyText('common', 'synth-open-label')
  if (build) return 'Synth. Drag to connect particles. Right-click a pair to change its form.'
  if (look)
    return reading
      ? 'Inspect result. Browse with the mouse wheel or left and right arrows. Click outside to return.'
      : 'Inspect particle. Click outside the particle to return.'
  if (!reading) return 'Tokamak. Drag horizontally to rotate. Click a particle to inspect it.'
  if (reading.laws?.active) return 'Singularity. Drag to rotate. Click a flicker to inspect a law.'
  if (canAnnihilate) return 'Inspect the center for Annihilation or a fork for a Bond.'
  if (reading.outcomes.length)
    return 'Collision event. Drag to rotate. Click a track to inspect its particle.'
  return reading.laws
    ? 'BOOM. Click the black sphere to enter the Singularity.'
    : 'Collision event with no new particles. Drag to rotate.'
}

export function renderControls(view: Controls) {
  const { level, state, reading, index, staged, build, drag, look, play, busy } = view
  const freeze = busy || build,
    inChamber = !build && !look && !reading && !play
  const placement = level?.workshop === 'place'
  const experiment = isExperiment(level)
  const done = state.solved
  document.body.classList.toggle('finished', done)
  document.body.classList.toggle('examining', look || !!reading)
  $('homeLink').hidden = look || (build && !level?.workshop)
  $('hint').disabled = busy || drag
  $('chamber').inert = placement && inChamber
  $('rack').hidden = placement
  $('goal').hidden = !level || done || placement
  const canAnnihilate = !!reading?.outcomes.some((o) => o.node?.rule === 'id')
  document.body.classList.toggle('derivation', !!level?.virtuals && !build && !reading && !look)
  const creator = $('creator')
  creator.hidden = false
  creator.setAttribute('aria-pressed', String(build))
  const canOpenSynth = !done && inChamber
  creator.disabled =
    (!!level?.workshop && (!placement || done)) || busy || drag || (!build && !canOpenSynth)
  const synthLabel = storyText('common', build ? 'synth-close-label' : 'synth-open-label')
  creator.setAttribute('aria-label', synthLabel)
  creator.setAttribute('aria-expanded', String(build))
  $('book').title = discoveryCount()
  $('levels').title = !level ? 'Experiments' : level.chapterTitle + ' · ' + level.title
  $('menu').disabled = $('guide').disabled = busy || drag
  $('catalog').disabled = $('book').disabled = (freeze && !done) || drag
  $('levels').disabled = $('restart').disabled = busy || drag || look
  $('restart').hidden = !level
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
  run.disabled = !view.runMode
  run.title =
    view.runMode === 'empty'
      ? level?.cloud
        ? 'Run empty to open an experiment in the BOOM.'
        : 'Run empty to find the Singularity.'
      : 'Run experiment · Space'
  if (run.disabled) label.style.removeProperty('translate')
  $('resultTitle').textContent = placement
    ? storyText(level.id, 'lesson-complete')
    : storyText('common', 'experiment-complete')
  const next = nextAction(index)
  $('advance').setAttribute('aria-label', next.label)
  $('advance').firstChild!.textContent = next.short
  $('advance').title = next.label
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
      collapsed || placement || busy || look || !!reading || (build && !!b.closest('#target'))
    const selected = reading ? reading.row.inputs.includes(id) : staged.some((o) => o.id === id)
    b.classList.toggle('chosen', !collapsed && selected && !b.closest('#target'))
  }
  $('chamber').setAttribute('aria-label', chamberDescription(view, canAnnihilate))
}
