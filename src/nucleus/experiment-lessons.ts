import { experimentId } from './tracks'
import type { Guidance, LessonEvent } from './teaching'
import type { Material } from './boom'

export function materialHint(lesson: string, { model }: Material, shape = false) {
  if (shape && lesson === 'Same shape') {
    if (!model) return 'Drag Rho onto the bench.'
    if (model === 'A') return 'Drag Delta onto Rho. Choose **Bond**.'
    if (model === 'AB&') return 'Press **Synth** to put this Bond in both positions.'
    return 'Use **Undo** or **Reset**. Make a Bond with Rho first and Delta second.'
  }
  if (shape)
    return model
      ? 'Press **Synth** to put this particle in both positions.'
      : 'Drag a particle onto the bench.'
  return model
    ? 'Press **Synth** to return to BOOM. **Reset** clears the draft.'
    : 'Drag a particle onto the cloud. Press **Synth** to return to BOOM.'
}

export function explainReading({ proof, reading, level, tip }: Guidance, event: LessonEvent) {
  if (!reading || (event !== 'boom' && event !== 'result')) return
  const { row, selection, outcomes } = reading
  const result = selection?.outcome
  const say = (title: string, body: string) =>
    tip('reading', result ? 'inspect' : 'modes', title, body, true)
  const frame = proof.current()
  const control = level.control

  switch (control) {
    case 'beam':
      if (!outcomes.some((o) => o.key === 'A'))
        return say('Rho', 'Leave BOOM and run your original Rho alone.')
      if (result) {
        if (result.key === 'A') return say('Rho', 'Select **Extract** to recover Rho.')
        return result.key === 'A~~'
          ? say('Rho-2', 'Two shells. Click outside the particle and look for Rho without shells.')
          : say('Rho', 'Click outside the particle and look for Rho without shells.')
      }
      if (
        !tip('boom', 'modes', 'BOOM', [
          'The **Branching Outcome Observation Matrix** shows what came out of the accelerator.',
          'Click a particle at the end of a beam to inspect it.',
        ])
      )
        return say('BOOM', 'Click a particle at the end of a beam to inspect it.')
      return
    case 'combine':
      if (!outcomes.some((o) => o.key === level.goal))
        return say(
          'Making a Bond',
          'Leave BOOM. Load Rho and Delta on the same track and run them together.',
        )
      if (!result)
        return say('Making a Bond', 'Hover over each Bond. Check the order of the names.')
      return result.key === level.goal
        ? say('Rho + Delta', 'Rho comes first. Select **Extract**.')
        : say('Making a Bond', 'Click outside the particle and look for **Rho + Delta**.')
    case 'separation':
      if (!outcomes.some((o) => o.key === level.goal))
        return say('Separation', 'Leave BOOM and run the original Bond alone.')
      if (!result) return say('Separation', 'Inspect the beam that ends in Delta.')
      return result.key === level.goal
        ? say('Delta', 'Select **Extract** to recover Delta.')
        : say('Separation', 'Click outside the particle and look for Delta on its own.')
    case 'transfer':
      if (row.mode === 'solo' && frame.samples.get(row.inputs[0])?.f === 'AB>')
        return say('Pion', 'No separate Delta. Which sample matches Pion’s nucleus?')
      return
    case 'echo':
      if (frame.kind === 'cd' && result?.key === 'A' && outcomes.some((o) => o.key === level.goal))
        return say('Gamma', 'Recirculation keeps Rho here. Look for **Gamma · ↑**.')
      return
    case 'same-shape':
      if (frame.kind !== 'normal' || row.mode !== 'empty') return
      if (!reading.laws?.active) {
        if (!result) return say('Singularity', 'Click the black sphere on the outer ring of BOOM.')
        // Opening a second virtual experiment is also a valid solution.
        if (result.key === 'AB&')
          return say('Virtual track', 'Select **Extract** to open a track with the Bond.')
        return
      }
      if (!result) return say('Singularity', 'Hover over the star. Select **Echo symmetry**.')
      if (!result.step) return say('Echo symmetry', 'Click either blue cube to open **Synth**.')
      if (result.key === level.goal)
        return say('Echo symmetry', 'Both positions now hold the Bond. **Extract** the Resonance.')
      return say(
        'Echo symmetry',
        'Click either particle to change the draft. Both positions need the Rho–Delta Bond.',
      )
    case 'virtual':
      if (reading.laws?.active) return
      break
    default:
      return
  }

  if (frame.kind === 'normal') {
    if (row.mode !== 'empty')
      return say('Virtual Delta', 'Leave BOOM. Empty the chamber and press **Run**.')
    if (!result) return say('Virtual Delta', 'Inspect **Delta · Resonance**.')
    if (result.key === 'B')
      return say('Virtual Delta', 'Select **Extract** to open a virtual track.')
    return say('Virtual Delta', 'Click outside the particle and inspect **Delta · Resonance**.')
  }
  if (frame.parent !== 0 || frame.assumption.f !== 'B') return
  const orbit = outcomes.find((o) => o.step?.[0] === 'return' && o.key === level.goal)
  if (orbit) {
    if (result === orbit)
      return say(
        'Return',
        'Select **Extract** to send the Resonance to **' + orbit.destination + '**.',
      )
    if (result)
      return say(
        'Return',
        'That beam stays on this track. Click outside and look for **↑ ' +
          orbit.destination +
          '**.',
      )
    return say(
      'Return',
      'Extract the Resonance marked **↑**. The number beside the arrow is its destination.',
    )
  }
  if (outcomes.some((o) => o.key === 'AB&')) {
    if (result?.key === 'AB&') return say('Rho + Delta', 'Select **Extract** to keep this Bond.')
    return say('Rho + Delta', 'Find the Bond with Rho first and Delta second.')
  }
  return say('Virtual Delta', 'Leave BOOM. Collide Rho with the virtual Delta.')
}

export function explainBranch(
  { level, actors, proof, inventory, tip }: Guidance,
  event: LessonEvent,
) {
  const frame = proof.current()
  const say = (title: string, body: string, side = 'palette') =>
    tip('track-' + frame.id, side, title, body, true)
  const loaded = actors.map((a) => a.key)

  if (level.control === 'same-shape') {
    if (frame.kind === 'normal' && !loaded.length)
      return say('Singularity', 'Run empty. Look for the **Singularity** in BOOM.', 'modes')
    if (frame.kind === 'cd' && frame.parent === 0 && frame.assumption.f === 'AB&')
      return say('Virtual track', 'Run the Bond alone and extract the Resonance marked **↑**.')
    if (frame.kind !== 'normal')
      return say(
        'Singularity',
        'Select **' + experimentId(0) + '** to return to the original track.',
      )
    return
  }
  if (level.control !== 'virtual') return

  if (frame.kind === 'normal') {
    const track = frame.children.find((child) => !child.archived && child.assumption.f === 'B')
    if (track)
      return say(
        'Virtual Delta',
        'Select **' + experimentId(track.id) + '** to work with your virtual Delta.',
      )
    if (loaded.length)
      return say(
        'Virtual Delta',
        'Drag the samples off the track. Press **Run** with the chamber empty.',
      )
    return say('Virtual Delta', 'Leave the chamber empty. Press **Run**.', 'modes')
  }

  if (frame.parent !== 0 || frame.assumption.f !== 'B')
    return say(
      'Virtual Delta',
      'Select **' + experimentId(0) + '** to return to the original track.',
    )
  if ([...inventory.values()].some((p) => p.f === 'AB&')) {
    if (loaded.length === 1 && loaded[0] === 'AB&')
      return say('Return', 'Press **Run**. Look for the Resonance marked **↑**.', 'modes')
    return say('Return', 'Run the Rho–Delta Bond alone to put it in orbit around Delta.')
  }
  if (loaded.includes('A') && loaded.includes('B'))
    return say('Virtual Delta', 'Press **Run**. Extract the Bond with Rho first.', 'modes')
  if (event === 'move' && !loaded.length)
    return say(
      'Virtual Delta',
      'Rho came with you. Collide it with the virtual Delta and extract their Bond.',
    )
  return say('Virtual Delta', 'Load Rho and Delta together. Extract their Bond with Rho first.')
}
