import { parts, type Formula } from '@logic/formula'
import { particleName } from '@game/particle-names'
import type { Progress } from './campaign'
import { arrangement, lessons } from './chapter'
import { $, element } from './dom'
import type { Level } from './levels'
import type { Change, Collection, Frame, Run } from './scopes'

export type LessonEvent =
  'enter' | 'resume' | 'inspect' | 'result' | 'fork' | 'stage' | 'atlas' | 'move'
export type Tip = (
  id: string,
  side: string,
  title: string,
  body: string | string[],
  again?: boolean,
) => void
interface Guidance {
  level: Level
  state: Progress
  tip: Tip
  dismiss: () => void
  inventory: Collection
  actors: { key: string }[]
  reading: { row: Run } | null
  look: { item: { key: string }; source: string } | null
  frame: Frame
}
interface Workshop {
  canUndo: boolean
  intro: boolean
  tour: string
}

// Keep training tied to the current equipment and samples. A cancelled
// experiment can be resumed without reading through a sequence of dialogs.
export function explainWorkshop(
  { level, state, tip, dismiss }: Guidance,
  build: Workshop,
  f: Formula,
  introducePion: () => void,
) {
  const callout = $('lesson')
  const say = (title: string, body: string | string[]) => tip('bench', 'editor', title, body, true)
  const action = level.control
  const name = f ? particleName(f) : ''
  if (state.solved) {
    if (action === 'satellite' || action === 'bond') return dismiss()
    const result: Record<string, string | string[]> = {
      inversion: 'Your model is on file. Now let’s use the Synth to plan an experiment.',
      hypothesis:
        'Look for Rho-2 at the upper right of the chamber. That’s the particle we’re after.',
      superposition: arrangement.recap,
      structure:
        'The entire Bond now acts as one nucleus. Let’s take a sample back to the accelerator.',
    }
    return say(action === 'hypothesis' ? 'Target set' : 'Model saved', result[action])
  }
  if (action === 'inversion') {
    const count = f.length - 1
    if (!count && build.canUndo)
      return say('Rho', 'Back to the original polarity. Try two inversions this time.')
    if (!count)
      return say(
        'Synth',
        'Welcome back, Doctor. The Synth is holding a model of Rho in the field. Drag the ring marked Invert onto Rho.',
      )
    if (count === 1)
      return say(
        'Rho-1',
        'One inversion reverses the polarity. The ring marks the change. Try it again and watch the name.',
      )
    if (count === 2)
      return say(
        'Rho-2',
        'Back to Rho’s polarity. See the two rings? You can pull one away, try another inversion, or select Save model.',
      )
    if (count === 12)
      return say(name, 'That’s the limit of the field. Pull a ring off, or save your model.')
    return say(
      name,
      'The number counts inversions around the whole particle. The polarity now matches ' +
        (count % 2 ? 'Rho-1' : 'Rho') +
        '. Save the model when you’re ready.',
    )
  }
  if (action === 'hypothesis') {
    if (!f)
      return say(
        'Hypothesis',
        'We think a trip through the accelerator will give Rho two inversions. Let’s model what we expect to find. Drag Rho into the field.',
      )
    if (f === 'A')
      return say(
        'Rho',
        'Our target is the particle we expect to recover. We’re looking for Rho-2. Drag Invert onto Rho.',
      )
    if (f === 'A~') return say('Rho-1', 'One more inversion should do it.')
    return say(
      'Rho-2',
      'Select Set target. We’ll take this model into the chamber so we can compare it with the results.',
    )
  }
  if (action === 'satellite') {
    if (build.intro && build.tour) {
      say('The three forms of matter', arrangement.intro)
      const begin = element('button', 'Let’s start with resonance.', 'startResonance')
      begin.onclick = introducePion
      callout.querySelector('div')!.append(begin)
      return
    }
    if (build.tour) return say('Resonance', arrangement.satellite)
    if (f === level.goal) return say('Pion', arrangement.reattached)
    return say('Nucleus', arrangement.detached)
  }
  if (action === 'structure') {
    const n = state.stage || 0
    if (f === level.goal)
      return say(
        name,
        [
          'Only the nucleus has changed. Save this model and we’ll compare it with another.',
          'This time the ring surrounds Pion itself. That’s why the name reads Pion-1. Save this model.',
          'Sigma circles both particles together. The Bond is the nucleus. Select Save model.',
        ][n],
      )
    if (f !== level.seed)
      return say(
        'Check the reference',
        'Compare the two structures. Undo takes you back one step. Reset restores this model’s starting point.',
      )
    if (!n)
      return say(
        'Inside Pion',
        'The reference on the right has one inversion. Put it on Rho alone. Watch where the ring forms before you release it.',
      )
    if (n === 1)
      return say(
        'The whole particle',
        'Here’s a fresh Pion. Drag Invert to the outside edge of its orbit. This time the ring should surround both Rho and Delta.',
      )
    return say(
      'A larger nucleus',
      'Drag Sigma to the rim of the Bond and choose **Resonance**. Sigma should circle both particles together.',
    )
  }
  if (f === level.goal)
    return action === 'bond'
      ? say('Bond', arrangement.bonded)
      : say('Superposition', arrangement.superposed)
  if (f !== 'AB>' && f !== 'AB&')
    return say(
      'Check the reference',
      'We need one Rho and one Delta. Undo reverses a change. Reset brings back the original model.',
    )
  if (action === 'bond') return say('Bond', arrangement.bond)
  return say('Superposition', arrangement.superposition)
}
export function explainCompletion({ tip, level }: Guidance, change: Change) {
  const say = (title: string, body: string | string[]) =>
    tip('complete', 'finish', title, body, true)
  if (level.unlock) {
    if (level.title === 'Cascade transfer')
      say(
        'Recertification complete',
        'That concludes your recertification, Doctor. The accelerator is yours.',
      )
    return
  }
  switch (level.title) {
    case 'First light':
      return say('Rho-2', 'Exactly as predicted. You’ll find the sample in your collection.')
    case 'Separation':
      return say(
        'Separation',
        'Both parts of the Bond reached ATLAS. You extracted Delta. The Bond itself is still in your collection.',
      )
    case 'Resonant transfer':
      return say(
        'Resonant transfer',
        'Rho matched the nucleus exactly and released Delta. Rho-2 would have the right polarity but the wrong structure.',
      )
    case 'Resolution':
      return say('Resolution', 'Rho-1 ruled out Rho. That left Delta as the only possibility.')
    case 'Isolation':
      return say(
        'Tau',
        'You isolated Tau. Next we’ll try striking a satellite to see what happens to its nucleus.',
      )
    case 'Backscatter':
      return say(
        'Backscatter',
        'One extra inversion on the incoming Delta, one extra inversion on the outgoing Rho. Remember that symmetry.',
      )
    case 'Relay':
      return say(
        'Muon',
        'We started with a virtual Rho and produced Lambda. That establishes the complete Muon. The temporary samples have cleared.',
      )
    case 'Virtual backscatter':
      return say(
        'Virtual backscatter!',
        'Virtual particles have the same valence as their physical counterparts. I’m sure you remember that from elementary dimensional physics.',
      )
    case 'Instability':
      return say(
        'Annihilation',
        'And out comes Rho-1. Remember, Virtual needs an exposed nucleus and satellite. Annihilation works on any target.',
      )
  }
  if (change.node && change.closed.some((p) => p.assumption))
    say(
      'Experiment complete',
      'We’ve recovered ' + particleName(change.node.f) + '. The temporary samples have cleared.',
    )
}
// Only compare charges when the two shells enclose this entire pair.
export function doubleShellPair(f?: Formula | null) {
  return !!f?.endsWith('>~~')
}
export function enclosedExplanation(f: Formula) {
  return (
    particleName(f) +
    ' has the same polarity as ' +
    particleName(f.slice(0, -2)) +
    '. Both inversions surround the entire Resonance, so Virtual mode can’t reach the nucleus.'
  )
}
export function explainExperiment(
  { level, inventory, actors, reading, look, tip, frame: fr }: Guidance,
  event: LessonEvent,
  again = false,
) {
  const name = particleName,
    lesson = level.title
  const has = (f: Formula) => [...inventory.values()].some((p) => p.f === f)
  const say = (id: string, where: string, title: string, text: string) =>
    tip(id, where, title, text, again || (event === 'atlas' && level.intro))
  const guide = (title: string, body: string) => say(title, 'palette', title, body)
  const mode = (title: string, body: string) => say(title, look ? 'inspect' : 'modes', title, body)
  if (lesson === 'Isolation') return
  if (event === 'fork')
    return tip(
      'fork',
      'modes',
      'Split track',
      'Follow the track back to the fork. Select the bright end of the other branch to inspect the whole particle.',
      true,
    )
  if (event === 'atlas' && reading) {
    if (!reading.row.products.length) return
    if (reading.row.annihilated)
      return mode(
        'Annihilation',
        'The two particles have annihilated one another. And yet, something remains. Inspect the particle in the middle of ATLAS.',
      )
    if (lesson === 'First light')
      return mode(
        'ATLAS',
        'You’re looking at ATLAS, our particle detector. Each track starts at the point of impact. Drag to rotate the display. Click the bright particle at the end of a track.',
      )
    if (lesson === 'Double inversion')
      return mode(
        'ATLAS',
        'You can recover one particle per run. Inspect the bright ends of the tracks and look for Rho with no inversions.',
      )
    if (lesson === 'Separation' && reading.row.inputs[0] === 'AB&')
      return mode(
        'Three readings',
        'Two tracks carry the separate particles. A fork carries the Bond with two inversions. Inspect as many as you like. You can extract one result.',
      )
    if (reading.row.products.some((p) => parts(p.key.replace(/~+$/, '')).length === 2))
      return say(
        'two-ends',
        'modes',
        'Forked track',
        'If a track forks, select both bright ends to inspect the particle.',
      )
    return
  }
  if (
    look &&
    (event === 'inspect' || event === 'result') &&
    level.virtuals &&
    doubleShellPair(look.item.key)
  ) {
    return mode('Inverted Resonance', enclosedExplanation(look.item.key))
  }
  if (event === 'result' && look && reading) {
    if (lesson === 'First light')
      return mode(
        'Rho-2',
        'The name matches our prediction. Select Extract on the left to add the particle to your collection and end the run.',
      )
    if (lesson === 'Double inversion')
      return look.item.key === 'A'
        ? mode('Rho', 'Both inversions are gone. Extract Rho to complete the experiment.')
        : mode(
            name(look.item.key),
            'Same polarity, different structure. Click outside this particle to examine another track.',
          )
    if (lesson === 'Separation')
      return look.item.key === 'B'
        ? mode('Delta', 'That’s the particle we need. Select Extract to recover it.')
        : mode(
            name(look.item.key),
            'Click outside this particle to inspect another track. Extract ends the run.',
          )
    if (reading.row.annihilated)
      return mode(name(look.item.key), 'There’s our target. Select Extract to recover it.')
    return
  }
  if (event === 'inspect' && look) {
    if (lesson === 'Relay' && look.source === 'target' && fr.kind === 'normal')
      return mode('Exposed Resonance', lessons.Relay[0])
    if (
      lesson === 'Intermediate targets' &&
      fr.kind === 'normal' &&
      look.item.key === level.givens[1] &&
      !has('B~A~>')
    )
      return mode(
        'Inside the nucleus',
        'The red and blue particles together form Kappa. Click either one to select the whole nucleus.',
      )
    if (fr.kind === 'normal' && lesson === 'Resonant transfer' && look.item.key === 'AB>')
      return mode(
        'Pion',
        'To release Delta, bombard Pion with an exact copy of its nucleus, Rho. Click outside the particle to return.',
      )
    if (lesson === 'First light')
      return mode(
        'Inspection',
        'Click outside the particle or scroll all the way out to return to the chamber.',
      )
    return
  }
  if (look || reading) return
  if (event === 'stage') {
    if (lesson === 'Relay' && fr.kind === 'cd' && fr.target === 'PR>' && actors.length === 2) {
      return guide(
        'Virtual',
        'Our immediate target is Lambda. The virtual Rho remains available until we finish this experiment. Select Run.',
      )
    }
    if (fr.kind !== 'normal') return
    if (lesson === 'First light')
      return guide(
        'Trajectory',
        'The illuminated line marks the course Rho will take through the chamber. Select Run.',
      )
    if (lesson === 'Resonant transfer') {
      if (actors.length === 1)
        return guide(
          'Second sample',
          'Drag ' +
            (actors[0].key === 'A' ? 'Pion' : 'Rho') +
            ' onto the same track. Watch the beam split in two.',
        )
      if (actors.length === 2 && actors[0].key !== actors[1].key)
        return guide(
          'Collision',
          'The beams now travel in opposite directions. Select Run. Look for Delta in ATLAS.',
        )
    }
    return
  }
  if (fr.kind === 'show') {
    if (lesson === 'Intermediate targets' && fr.goal === 'B~A~>')
      return mode(
        'Intermediate target',
        'Kappa is our immediate target. You’ve made one before in Virtual mode. When you recover Kappa we’ll return to Sigma.',
      )
    if (fr.goal.endsWith('|'))
      return mode(
        'Superposition',
        'Run either part of ' + name(fr.goal) + ' alone. Look for the complete particle in ATLAS.',
      )
    if (fr.goal.endsWith('&'))
      return mode(
        'Bond',
        'To produce ' +
          name(fr.goal) +
          ', collide its two parts. Extract the whole particle to return to the earlier experiment.',
      )
    if (doubleShellPair(fr.goal)) {
      const base = fr.goal.slice(0, -2)
      const next = has(base)
        ? 'Run ' + name(base) + ' alone to add two inversions.'
        : 'Produce ' + name(base) + ' first, then run it alone to add two inversions.'
      return mode('Inverted Resonance', enclosedExplanation(fr.goal) + ' ' + next)
    }
    if (fr.goal.endsWith('>~'))
      return mode(
        'Inverted Resonance',
        'An inversion surrounds the whole Resonance. Virtual needs an exposed nucleus and satellite.' +
          (level.annihilation ? ' Annihilation works on any target.' : ''),
      )
    return mode(
      'Target set',
      'Produce ' +
        name(fr.goal) +
        ' to use it in the previous experiment. Select Back to cancel this target.',
    )
  }
  if (fr.kind === 'cd') {
    if (lesson === 'Relay' && fr.target === 'PR>') {
      if (!has('Q'))
        return guide(
          'Virtual Rho',
          'Muon’s nucleus and satellite were exposed, so we could introduce a virtual Rho. See the flicker? It’s temporary. Collide it with Pion first.',
        )
      return guide(
        'Virtual Delta',
        'Collide Delta with Kaon. Extract Lambda to complete Muon. When the chamber returns to Direct, the virtual samples will disappear.',
      )
    }
    if (lesson === 'Spectator effect') {
      if (fr.goal === 'BA>')
        return mode(
          'Virtual inside Virtual',
          'The new target also has an exposed satellite. Select Virtual again. Rho will remain available.',
        )
      if (fr.goal === 'A')
        return guide(
          'Two virtual samples',
          'The first Rho is still here. Run it alone and extract it unchanged. Delta can sit this one out.',
        )
    }
    if (lesson === 'Containment' && fr.goal === 'A~') {
      if (!has('AB>'))
        return guide(
          'Virtual Sigma',
          'Use Sigma with Cascade to release Pion. We’ll need it for the next experiment.',
        )
      return mode(
        'Nested experiment',
        'Select Annihilation to investigate Rho-1. Virtual stays open. You can still use Sigma and Pion.',
      )
    }
    if (lesson === 'Echo symmetry')
      return guide(
        'Identical particles',
        'You already have the satellite. Run the virtual Rho alone. Find it in ATLAS and extract it unchanged to complete the Resonance.',
      )
    if (fr.target === 'B~A~>')
      return guide(
        'Virtual Delta-1',
        'The nucleus is inverted. Recover the satellite, Rho-1, to complete Kappa.',
      )
    return guide(
      'Virtual sample',
      name(fr.assumption.f) +
        ' is available until you finish this target. Extract ' +
        name(fr.goal) +
        ' to complete ' +
        name(fr.target) +
        '.',
    )
  }
  if (fr.kind === 'id') {
    if (has(fr.target))
      return mode(
        'Annihilation pending',
        'You have ' +
          name(fr.target) +
          ', but the eclipse marks an event. Collide any particle with a copy that has one extra inversion. Then extract ' +
          name(fr.target) +
          ' from the center of ATLAS.',
      )
    if (fr.target === 'A~' && lesson === 'Containment' && has('C') && !has('AB>'))
      return guide(
        'Two virtual samples',
        'Sigma is still available. Collide it with Cascade to obtain Pion. Keep Rho for the next run.',
      )
    if (
      fr.target === 'A~' &&
      (lesson === 'Instability' || (lesson === 'Containment' && has('AB>')))
    ) {
      if (has('B') && has('B~'))
        return guide(
          'Opposite polarities',
          'There it is. Delta and Delta-1. That should be… impossible, shouldn’t it? Let’s see what happens when we collide them.',
        )
      if (has('B') || has('B~'))
        return guide(
          'Second run',
          'Keep ' +
            name(has('B') ? 'B' : 'B~') +
            '. Now collide Rho with ' +
            name(has('B') ? 'AB~>' : 'AB>') +
            ' and extract the satellite.',
        )
      return guide(
        'Virtual Rho',
        'See the eclipse? We need an annihilation. Any particle and its opposite will do. Rho-1 is what the collision will leave behind. First, collide the virtual Rho with Pion.',
      )
    }
    return guide(
      'Annihilation',
      'The tokamak supplied ' +
        name(fr.assumption.f) +
        '. The eclipse calls for a collision between any particle and its opposite. The two must differ by just one outer inversion.',
    )
  }
  if (lesson === 'Intermediate targets' && has('B~A~>'))
    return guide(
      'Target restored',
      'Kappa is in your collection. Collide it with Meson to release Sigma.',
    )
  if (event === 'move' && lesson === 'Separation')
    return guide(
      'Another run',
      'You still have the original Bond. Run it alone and follow a different track.',
    )
  if (event === 'move' && lesson === 'Double inversion')
    return guide(
      'Another pass',
      'The original Rho-2 is still in your collection. Run it again and look for Rho with no inversions.',
    )
  const introductions: Record<string, [string, string, string]> = {
    'First light': [
      'palette',
      'The accelerator',
      'The accelerator sends particles around this chamber at high speed. Our target is at the upper right. Drag Rho from the collection on the left onto the dotted track.',
    ],
    'Double inversion': [
      'palette',
      'Double inversion',
      'Let’s see whether the process is reversible. This time we’ve supplied Rho-2. Can you recover ordinary Rho?',
    ],
    Separation: [
      'palette',
      'Separation',
      'The lab sent us a Bond of Rho and Delta. Our target is Delta on its own. Run the Bond alone and examine the tracks in ATLAS.',
    ],
    'Resonant transfer': [
      'palette',
      'Resonant transfer',
      'This time Delta is a satellite. We can release it by colliding Pion with a particle that matches its nucleus. Click Pion to look inside.',
    ],
    Resolution: [
      'palette',
      'Resolution',
      'Rho and Delta are in superposition. To isolate Delta, we need to rule out Rho. Which sample has the opposite polarity?',
    ],
    Backscatter: [
      'palette',
      'Backscatter',
      'What happens if we bombard the satellite instead? Delta-1 has one more inversion than Pion’s satellite. Collide it with Pion and watch the nucleus.',
    ],
    Relay: [
      'modes',
      'Virtual',
      'The lab hasn’t supplied a Rho this time. Inspect Muon, your target at the upper right. Can you spot a Rho inside?',
    ],
    'Virtual backscatter': [
      'modes',
      'Virtual backscatter',
      'Kappa’s nucleus and satellite are each inverted. The Resonance itself is exposed. Virtual mode will work. Does that nucleus remind you of an earlier experiment?',
    ],
    Instability: [
      'modes',
      'Annihilation',
      'Our target is Rho-1. It has no satellite, so Virtual is unavailable. Let’s try Annihilation.',
    ],
    'Intermediate targets': [
      'palette',
      'Intermediate targets',
      'We need Sigma. To release it from Meson we’ll need an exact copy of the nucleus. Inspect Meson in your collection.',
    ],
    Containment: [
      'modes',
      'Nested experiments',
      'You can run one experiment inside another. Select Virtual to introduce Sigma. Watch the tags above the chamber.',
    ],
    'Echo symmetry': [
      'modes',
      'Echo symmetry',
      'Your collection is empty. That’s intentional. A relationship you can establish without any initial samples is a universal law. What if the nucleus and satellite are identical?',
    ],
    'Spectator effect': [
      'modes',
      'Spectator effect',
      'A virtual sample remains available when you introduce another. Incidentally, there’s no requirement that you fire every sample.',
    ],
    'Resonant capture': [
      'modes',
      'Resonant capture',
      'A whole Pion can serve as a nucleus. I’ll leave this one to you.',
    ],
    'Cascade transfer': [
      'modes',
      'Cascade transfer',
      'Your final exercise, Doctor. Produce the target without any initial samples.',
    ],
  }
  const intro = introductions[lesson]
  if (intro) tip('enter', ...intro, again)
}
