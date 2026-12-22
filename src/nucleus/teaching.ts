import { matter } from './matter'
import { parts, type Formula } from '@logic/formula'
import { particleName } from '@game/particle-names'
import type { Progress } from './campaign'
import type { Level } from './levels'
import { explainBranch, explainReading } from './experiment-lessons'
import type { Outcome, EventRow } from './boom'
import type { Change, Collection, Experiment } from './scopes'

export type LessonEvent =
  'enter' | 'resume' | 'inspect' | 'result' | 'stage' | 'boom' | 'move' | 'focus'
export type Tip = (
  id: string,
  side: string,
  title: string,
  body: string | string[],
  again?: boolean,
) => boolean
export interface Guidance {
  level: Level
  state: Progress
  tip: Tip
  dismiss: () => void
  inventory: Collection
  actors: { key: string }[]
  reading: { row: EventRow; outcomes: Outcome[]; selection?: { outcome: Outcome } } | null
  look: { item: { key: string }; source: string } | null
  proof: Experiment
}
export function explainWorkshop({ level, tip }: Guidance, f: Formula) {
  const lesson = matter[level.control]
  let text: string
  if (f === level.goal) text = lesson.result
  else if (f === (level.seed ?? '')) text = lesson.prompt
  else if (f === lesson.next?.model) text = lesson.next.prompt
  else if (level.control === 'build-atom' && f === 'B')
    text =
      'This is Delta. Rho is the red particle on the shelf. Choose Undo and drag Rho into the field.'
  else if (level.control === 'build-inner' && f === 'AB&')
    text = 'This Bond joins Rho and Delta. Choose **Undo** and put a shell around Rho first.'
  else if (level.control === 'build-outer' && f === 'A~')
    text = 'This is Rho-1. Choose **Undo** and form the Bond first.'
  else if (level.control === 'build-outer' && (f === 'A~B&' || f === 'AB~&'))
    text = 'Choose **Undo**. Drop the ring on the outer edge of the Bond to enclose the whole pair.'
  else
    text =
      'Compare the model with the particle on the right. Choose Undo to change the last step, or Reset to start again.'
  tip('bench', 'editor', level.title, text, true)
}

export function explainCompletion({ tip, level }: Guidance, change: Change) {
  const say = (title: string, body: string | string[]) =>
    tip('complete', 'finish', title, body, true)
  if (level.title === 'Echo symmetry')
    return say(
      'Echo symmetry',
      'If we have Rho, we can recover Rho. That’s what Gamma records. The virtual Rho stays on its own track.',
    )
  if (level.unlock) {
    if (level.title === 'Cascade transfer')
      say(
        'Cascade transfer',
        'The two Resonances give us a third. We can use this law whenever the satellite of the first matches the nucleus of the second.',
      )
    return
  }
  switch (level.title) {
    case 'First light':
      return
    case 'Recirculation':
      return say('Recirculation', 'You can recover any particle unchanged. Even a whole Bond.')
    case 'Reversal of a reaction':
      return say(
        'Reversal',
        'We started with Rho-2 and recovered Rho. We can run this reaction in either direction.',
      )
    case 'Successive reactions':
      return say(
        'Two runs',
        'The first run gave us Rho-2. From that sample we produced Rho-4. Both runs were part of one experiment.',
      )
    case 'Another sample':
      return say(
        'Rho and Delta',
        'Adding two shells worked for both Rho and Delta. Could we describe both reactions with a single rule?',
      )
    case 'Making a Bond':
      return say(
        'Bond',
        'From Rho and Delta we obtained their Bond. What can we get back from the Bond alone?',
      )
    case 'Rearrangement':
      return say(
        'Rearrangement',
        'We separated the two particles and then bonded them in the opposite order.',
      )
    case 'Making a Superposition':
      return say('Superposition', 'Rho was enough to produce the Superposition.')
    case 'Separation':
      return say(
        'Separation',
        'Both parts of the Bond reached BOOM. You extracted Delta. The Bond itself is still in your collection.',
      )
    case 'Resonant transfer':
      return say(
        'Resonant transfer',
        'Rho matched the nucleus of Pion exactly. Rho-2 has two extra shells, so it wouldn’t match.',
      )
    case 'Resolution':
      return say('Resolution', 'Rho-1 ruled out Rho. That left Delta as the only possibility.')
    case 'Isolation':
      return say(
        'Tau',
        'You obtained Tau by applying several rules in succession. Each particle you obtain can be used just like one you were given.',
      )
    case 'Backscatter':
      return say(
        'Backscatter',
        'One extra inversion on the incoming Delta, one extra inversion on the outgoing Rho. Remember that symmetry.',
      )
    case 'The missing Bond':
      return say(
        'Sigma',
        `The Bond of Rho and Delta matched the nucleus of ${particleName('AB&C>')}. The collision released Sigma.`,
      )
    case 'Under the hypothesis':
      return say(
        particleName('BAB&>'),
        'We’ve shown that if we have Delta, we can make the Bond of Rho and Delta. That’s the Resonance we brought back. Delta itself stays on the lower track.',
      )
    case 'Relay':
      if (change.node?.law === 't4')
        return say(
          'Cascade transfer',
          'The satellite of Pion is the nucleus of Kaon. That gave us Muon in one collision.',
        )
      return say(
        'Muon',
        'Starting with Rho, we produced Lambda. That’s the reaction Muon represents. Only Muon returns to the upper track.',
      )
    case 'Virtual backscatter':
      return say('Kappa', 'Delta-1 released Rho-1. Those are the nucleus and satellite of Kappa.')
    case 'Instability':
      // forallx §17.8. Discharge the assumption that led to the contradiction.
      return say(
        'Annihilation',
        'Suppose we have Rho. We can then obtain both Delta and Delta-1. Since this leads to a contradiction, we can conclude Rho-1.',
      )
    case 'An open experiment':
      return say(
        'Sigma',
        'The Kappa you made on the lower track worked just like any other sample.',
      )
    case 'A second satellite':
      return say(
        'Two Resonances',
        'Pion and Beta share a nucleus. The same virtual Rho worked for both.',
      )
    case 'Containment':
      return say(
        'Two returns',
        'Annihilation gave us Rho-1 on the middle track. There we used it as the satellite of Zeta.',
      )
  }
  if (change.node && change.closed)
    say(
      'Experiment complete',
      'We’ve recovered ' +
        particleName(change.node.f) +
        '. Click a finished track to review the experiment.',
    )
}
// Only compare charges when the two shells enclose this entire pair.
export function doubleShellPair(f?: Formula | null) {
  return !!f?.endsWith('>~~')
}
export function enclosedExplanation(f: Formula) {
  return (
    particleName(f) +
    ' has the same spin as ' +
    particleName(f.slice(0, -2)) +
    '. Both inversions surround the whole Resonance. Remove them to expose the nucleus.'
  )
}
function firstLight(event: LessonEvent, tip: Tip, look: Guidance['look']) {
  switch (event) {
    case 'enter':
      return tip(
        'enter',
        'modes',
        'Our first experiment',
        [
          'Phew. Glad to be out of that stuffy Synth. Now this baby, the **Core**, is where we run **real** experiments.',
          'On the left, our **samples**. At the top right, our **target**. How we get from one to the other is the experiment.',
          'Click any particle for a closer look.',
        ],
        true,
      )
    case 'inspect':
      return look?.source === 'target'
        ? tip(
            'target',
            'inspect',
            'Our target',
            'See the two shells around Rho? That’s **Rho-2**. Click outside the particle to go back.',
            true,
          )
        : tip(
            'sample',
            'inspect',
            'Our sample',
            'Here’s **Rho**. No shells yet. Click outside the particle to go back.',
            true,
          )
    case 'resume':
    case 'stage': {
      // A player can load the accelerator without inspecting either particle.
      const loaded = event === 'stage'
      const action = loaded
        ? 'Let’s see if it works. Press **Run**.'
        : 'Let’s see if it works. Drag **Rho** onto the dotted track.'
      if (
        tip('hypothesis', 'palette', 'Our hypothesis', [
          'We hereby hypothesize that **Rho** can turn into **Rho-2** with a bit of elbow grease… and, like, 50 zillion volts.',
          action,
        ])
      )
        return
      return loaded
        ? tip(
            'loaded',
            'palette',
            'The accelerator',
            'Rho’s in the accelerator. Press **Run**.',
            true,
          )
        : tip(
            'load',
            'palette',
            'The accelerator',
            'Can we get Rho-2 from Rho? Drag **Rho** onto the dotted track.',
            true,
          )
    }
    case 'boom':
      return tip(
        'detector',
        'modes',
        'BOOM',
        [
          'The **Branching Outcome Observation Matrix** shows us what came out of the accelerator.',
          'Did we get Rho-2? Hover over the bright spots to find it, then click it.',
        ],
        true,
      )
    case 'result':
      if (look && look.item.key !== 'A~~')
        return tip(
          'other',
          'inspect',
          particleName(look.item.key),
          'We’re looking for Rho-2. Click outside the particle and inspect the other track.',
          true,
        )
      return tip(
        'result',
        'inspect',
        'Rho-2',
        'Two shells. There’s our **Rho-2**. Select **Extract** to bring it back to the Core.',
        true,
      )
    case 'move':
      return tip(
        'retry',
        'palette',
        'Another run',
        'We got Rho back. Run it again and look for Rho-2 in BOOM.',
        true,
      )
  }
}

export function explainExperiment(context: Guidance, event: LessonEvent, again = false) {
  const { level, proof, inventory, actors, reading, look, tip } = context
  if (level.control === 'beam') return firstLight(event, tip, look)
  const name = particleName,
    lesson = level.title,
    fr = proof.current()
  const has = (f: Formula) => [...inventory.values()].some((p) => p.f === f)
  const say = (id: string, where: string, title: string, text: string) =>
    tip(id, where, title, text, again || (event === 'boom' && level.intro))
  const guide = (title: string, body: string) => say(title, 'palette', title, body)
  const mode = (title: string, body: string) => say(title, look ? 'inspect' : 'modes', title, body)
  if (reading && explainReading(context, event)) return
  if (level.virtuals && !reading) return explainBranch(context, event)
  if (lesson === 'Isolation') return
  if (level.control === 'recirculate') {
    if (event === 'boom')
      return mode('BOOM', 'Find Rho with no shells. Click it for a closer look.')
    if (event === 'result' && look)
      return look.item.key === 'A'
        ? mode('Rho', 'Just as we left it. Select **Extract**.')
        : mode(name(look.item.key), 'Click outside the particle and look for Rho with no shells.')
    if (event === 'stage')
      return guide('Recirculation', 'Press **Run**. Let’s see if we can get Rho back unchanged.')
    if (event === 'move')
      return guide('Another run', 'Run your original Rho again. This time extract Rho itself.')
    if (!look)
      return guide(
        'Recirculation',
        'Our sample is Rho. Our target is also Rho. This should be a short experiment. Drag Rho onto the track.',
      )
    return
  }
  if (
    level.control === 'repeat' &&
    (event === 'enter' || event === 'move' || event === 'resume') &&
    has('A~~')
  )
    return guide(
      'The next run',
      'Rho-2 is now in your collection alongside Rho. You can use any sample you recover in a later run. Drag Rho-2 onto the track.',
    )
  if (level.control === 'repeat' && event === 'boom')
    return mode(
      'BOOM',
      reading?.row.inputs[0] === 'A~~'
        ? 'Inspect the bright ends. Which one has four shells?'
        : 'Extract Rho-2 for the next run.',
    )
  if (level.control === 'repeat' && event === 'result' && look)
    return mode(
      name(look.item.key),
      look.item.key === 'A' || look.item.key === reading?.row.inputs[0]
        ? 'Click outside this particle. Look for Rho-2 on the first run and Rho-4 on the second.'
        : 'Select **Extract** to add this sample to your collection.',
    )

  const wanted = lesson === 'The missing Bond' && fr.kind === 'normal' ? 'AB&' : fr.goal
  const bondChoice =
    wanted?.endsWith('&') && reading?.row.products.some((p) => p.rule === 'adj' && p.f === wanted)
      ? wanted
      : null
  if (event === 'boom' && reading) {
    if (!reading.row.products.length) return
    if (reading.row.annihilated)
      return mode(
        'Annihilation',
        'We obtained a particle and its inversion. That’s a contradiction. Inspect the particle at the centre of BOOM.',
      )
    if (level.control === 'reversal')
      return mode(
        'BOOM',
        'You can recover one particle per run. Inspect the bright ends of the tracks and look for Rho with no inversions.',
      )
    if (lesson === 'Separation' && reading.row.mode === 'solo' && reading.row.inputs[0] === 'AB&')
      return mode(
        'Separation',
        'Look for two tracks carrying the separate particles. Which one carries Delta?',
      )
    if (bondChoice && reading.row.products.some((p) => p.rule === 'adj' && p.f !== bondChoice))
      return mode(
        'Two Bonds',
        `Look for the two forks with ${name(parts(bondChoice)[0])} and ${name(parts(bondChoice)[1])}. Hover to check the order. Click either arm of **${name(bondChoice)}**.`,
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
    if (bondChoice && look.item.key.endsWith('&') && look.item.key !== bondChoice)
      return mode(
        name(look.item.key),
        `This Bond has ${name(parts(look.item.key)[0])} first. We need ${name(parts(bondChoice)[0])} first. Click outside it and inspect the other fork.`,
      )
    if (level.control === 'reversal')
      return look.item.key === 'A'
        ? mode('Rho', 'Both inversions are gone. Extract Rho to complete the experiment.')
        : mode(
            name(look.item.key),
            'We want Rho without any shells. Click outside this particle and look for Rho.',
          )
    if (lesson === 'Separation' && reading.row.products.some((p) => p.f === 'B'))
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
    if (fr.kind === 'normal' && lesson === 'Resonant transfer' && look.item.key === 'AB>')
      return mode(
        'Pion',
        'To release Delta, bombard Pion with an exact copy of its nucleus, Rho. Click outside the particle to return.',
      )
    return
  }
  if (look || reading) return
  if (event === 'stage') {
    if (level.control === 'repeat')
      return guide(
        'Successive reactions',
        actors[0]?.key === 'A~~'
          ? 'Now we can accelerate Rho-2. Select **Run** and look for Rho-4.'
          : 'Select **Run** and recover Rho-2.',
      )
    if (lesson === 'Making a Bond' || lesson === 'Rearrangement') {
      if (actors.length === 2)
        return guide('Bond', 'Select **Run**. Look for the Bond that matches the target.')
      if (actors[0]?.key === 'AB&')
        return guide(
          'Separation',
          'Run the Bond alone. Extract one particle, then run the same Bond again for the other.',
        )
      return guide('Two particles', 'Drag the other particle onto the same track.')
    }
    if (lesson === 'Making a Superposition')
      return guide(
        'Superposition',
        actors.length !== 1
          ? 'Run one sample on its own to make a Superposition.'
          : actors[0].key === 'A'
            ? 'Choose **Run**. Look for a fork with Rho on one arm and a cloud on the other.'
            : `The forks will use ${name(actors[0].key)}. For ${name(level.goal)}, start with Rho.`,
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
          'The beams now travel in opposite directions. Select Run. Look for Delta in BOOM.',
        )
    }
    return
  }
  if (event === 'move' && lesson === 'Separation')
    return guide(
      'Another run',
      'You still have the original Bond. Run it alone and follow a different track.',
    )
  if (event === 'move' && level.control === 'reversal')
    return guide(
      'Another pass',
      'The original Rho-2 is still in your collection. Run it again and look for Rho with no inversions.',
    )
  // forallx chapters 16–17 and QED 1.1, 2.1 and 3.1(a): form a pair, take it apart, reuse its parts.
  const introductions: Record<string, [string, string, string]> = {
    'Making a Bond': [
      'palette',
      'Bond',
      'If we have two particles, we can obtain their Bond. Drag Rho and Delta onto the dotted track, one at a time.',
    ],
    Rearrangement: [
      'palette',
      'Rearrangement',
      'We have a Bond of Rho and Delta. Can you obtain the Bond of Delta and Rho? You may use a sample as often as you like.',
    ],
    'Making a Superposition': [
      'palette',
      'Superposition',
      'We’re given Rho. Can we obtain a Superposition of Rho and Delta from Rho alone? Drag Rho onto the track.',
    ],
    'Reversal of a reaction': [
      'palette',
      'Reversing the reaction',
      'We started with Rho and produced Rho-2. Can we reverse the reaction? Drag Rho-2 onto the track and run it alone.',
    ],
    'Successive reactions': [
      'palette',
      'One experiment, several runs',
      'This time we start with Rho and our target is Rho-4. We already know how to make Rho-2. Try that first.',
    ],
    'Another sample': [
      'palette',
      'What about Delta?',
      'Is there anything special about Rho? Starting with Delta alone, try to produce Delta-2.',
    ],
    Separation: [
      'palette',
      'Separation',
      'We’re given a Bond of Rho and Delta. Can we obtain Delta on its own? Run the Bond alone and examine the tracks in BOOM.',
    ],
    'Resonant transfer': [
      'palette',
      'Resonant transfer',
      'This time Delta is a satellite. We can release it by colliding Pion with a particle that matches its nucleus. Click Pion to look inside.',
    ],
    Resolution: [
      'palette',
      'Resolution',
      'We’re given a Superposition of Rho and Delta. To isolate Delta, we need to rule out Rho. Which sample is the inversion of Rho?',
    ],
    Backscatter: [
      'palette',
      'Backscatter',
      'What happens if we bombard the satellite instead? Delta-1 has one more inversion than Pion’s satellite. Collide it with Pion and watch the nucleus.',
    ],
  }
  const intro = introductions[lesson]
  if (intro) tip('enter', ...intro, again)
}
