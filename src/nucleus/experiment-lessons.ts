import { particleName as name } from '@game/particle-names'
import { parts } from '@logic/formula'
import type { Frame } from './scopes'
import { experimentId } from './tracks'
import type { Guidance, LessonEvent } from './teaching'
import type { Material } from './boom'

export function materialHint(lesson: string, { model, fork }: Material) {
  if (model)
    return 'Drag the model off the field or choose **Reset** to start again. Choose **Materialize** to inspect the result.'
  if (!fork) {
    if (lesson === 'An open experiment')
      return 'Drag Delta onto the cloud. Drag Invert onto Delta to make Delta-1, then choose **Materialize**.'
    if (lesson === 'A second satellite')
      return 'Drag Rho onto the cloud. Choose **Materialize** to see it in BOOM.'
    return 'Drag a particle onto the cloud. Choose **Materialize** to see it in BOOM.'
  }
  if (lesson === 'Making a Superposition' && fork.base.f === 'A' && fork.side === 1)
    return 'The ring and Rho stay in place. Drag Delta onto the cloud, then choose **Materialize**.'
  return (
    name(fork.base.f) +
    ' and the outer ring stay in place. Drag a particle onto the cloud. You can build any structure there.'
  )
}

function suggestedSatellite(lesson: string, frame: Frame) {
  if (frame.kind !== 'cd') return
  if (lesson === 'A second satellite' && frame.assumption.f === 'A') {
    if (!frame.samples.has('AB>')) return 'B'
    if (!frame.samples.has('AC>')) return 'C'
    return
  }
  if (lesson === 'An open experiment' && frame.assumption.f === 'B~' && !frame.samples.has('B~A~>'))
    return 'A~'
  if (!frame.openEnded) return frame.goal
}

// QED 3.1(a) uses a formula as an alternative. 4.1 uses it as an assumption.
export function explainReading({ proof, reading, level, tip }: Guidance, event: LessonEvent) {
  if (!reading) return false
  const { row, selection } = reading
  const lesson = level.title,
    frame = proof.current()
  const first = lesson === 'Making a Superposition' && row.mode === 'solo' && row.inputs[0] === 'A'
  const intro = lesson === 'Echo symmetry'
  const satellite = suggestedSatellite(lesson, frame)
  const resonance = reading.outcomes.find((outcome) => outcome.step?.[0] === 'return')
  const say = (title: string, body: string) =>
    tip('reading', event === 'result' ? 'inspect' : 'modes', title, body, true)
  if (event === 'boom') {
    if (row.mode === 'empty') {
      if (intro && frame.kind === 'normal')
        return say(
          'An empty run',
          'Gamma has Rho for a nucleus. Suppose we had Rho. Could we get Rho back? Click Rho.',
        )
      if (lesson === 'An open experiment' && frame.kind === 'normal')
        return say(
          'Choose a nucleus',
          'Inspect the cloud and choose **Materialize**. Make Delta-1 in the Synth.',
        )
      if (lesson === 'A second satellite' && frame.kind === 'normal')
        return say(
          'One nucleus',
          'Click the cloud and choose **Materialize**. We need a virtual Rho.',
        )
      const suggestions = proof.empty()
      const cd = suggestions.find((s) => s.kind === 'cd')
      const id = suggestions.find((s) => s.kind === 'id')
      if (cd && id)
        return say(
          'Two approaches',
          `Start with ${name(cd.f)} to make the satellite, or try ${name(id.f)} and look for an annihilation. The cloud lets you choose your own starting point.`,
        )
      if (cd)
        return say(
          'A new track',
          `Suppose we had ${name(cd.f)}. Could we produce ${name(parts(cd.target)[1])}? Inspect ${name(cd.f)} and choose **Extract**.`,
        )
      if (id)
        return say(
          'Annihilation',
          `Suppose we had ${name(id.f)}, the opposite of our target. Extract it to see whether that leads to a contradiction.`,
        )
      return say(
        'An open experiment',
        'Inspect the cloud to choose a starting particle for a new track.',
      )
    }
    if (row.annihilated && frame.assumption && row.products[0])
      return say(
        'Annihilation',
        `Starting with ${name(frame.assumption.f)} led to a contradiction. Inspect ${name(row.products[0].f)} at the center of BOOM.`,
      )
    if (resonance && satellite && frame.samples.get(row.inputs[0])?.f === satellite)
      return say(
        'A Resonance',
        `Hover over the forks to find **${name(resonance.key)}**. The number beside it tells you which track will receive it.`,
      )
    if (lesson === 'Making a Superposition' && !first)
      return say(
        'Starting sample',
        row.mode === 'solo'
          ? `These forks start with ${name(proof.current().samples.get(row.inputs[0])!.f)}. To make ${name(level.goal)}, leave BOOM and run Rho alone.`
          : 'For a Superposition, leave BOOM and run Rho alone.',
      )
    if (first)
      return say(
        'Superposition',
        'The cloud can take the place of any particle. Hover over the forks to find **Rho + 未確定**, then click either arm.',
      )
    return false
  }
  if (event !== 'result') return false
  const o = selection?.outcome
  if (!o) return false
  if (row.annihilated && o.destination)
    return say(name(o.key), `**Extract** sends ${name(o.key)} to **${o.destination}**.`)
  if (o.step?.[0] === 'return') {
    const [nucleus, orbit] = parts(o.key)
    const structure =
      nucleus === orbit
        ? `${name(nucleus)} is both the nucleus and the satellite.`
        : `${name(orbit)} orbits the virtual ${name(nucleus)} we started with.`
    return say(
      name(o.key),
      `${structure} Choose **Extract** to send the whole Resonance to **${o.destination}**.`,
    )
  }
  if (o.node?.rule === 'r' && resonance && satellite === o.key)
    return say(
      'Recirculation',
      `${name(o.key)} would stay on this track. Click outside it and look for **${name(resonance.key)}**.`,
    )
  if (o.edit?.fork) {
    const { base, side } = o.edit.fork
    if (first && side !== 1)
      return say(
        'Check the order',
        'We need Rho first and Delta second. Click outside and find the fork marked **Rho + 未確定**.',
      )
    if (!o.key)
      return say(
        'Materialize',
        first
          ? 'Rho is enough to make the Superposition. We only need a model of Delta. Choose **Materialize** to build it.'
          : `Choose **Materialize** to fill the other arm. The ${name(base.f)} arm stays in place.`,
      )
    if (first && o.key !== level.goal)
      return say(
        'A different alternative',
        'Choose **Materialize** again. Reset the model and drag Delta onto the cloud.',
      )
    return say(
      name(o.key),
      `**Extract** keeps the entire Superposition. To change ${name(o.edit.model)}, choose **Materialize** again.`,
    )
  }
  if (o.edit) {
    if (!o.key && lesson === 'A second satellite')
      return say('One nucleus', 'Choose **Materialize** to make Rho in the Synth.')
    if (!o.key && lesson === 'An open experiment')
      return say(
        'Choose a nucleus',
        'Kappa has Delta-1 as its nucleus. Choose **Materialize** to make Delta-1 in the Synth.',
      )
    if (!o.key)
      return say(
        'An open experiment',
        intro
          ? 'You can choose any particle here. To follow the suggested experiment, click outside and inspect Rho.'
          : 'Choose **Materialize** to build a starting particle. Extracting it opens a new track.',
      )
    return say(
      name(o.key),
      `Choose **Extract** to start a new track with virtual ${name(o.key)}. To change it first, choose **Materialize** again.`,
    )
  }
  if (o.method === 'id')
    return say(
      'Annihilation',
      `Choose **Extract**. On the new track, look for a particle and a copy with one extra inversion.`,
    )
  if (o.method === 'cd' && frame.goal)
    return say(
      'A virtual particle',
      intro
        ? 'This Rho is **virtual**. We can try reactions with it on a separate track. Choose **Extract** to start one.'
        : `**Extract** opens a track with virtual ${name(o.key)}. Can we produce ${name(parts(frame.goal)[1])} there?`,
    )
  if (first && o.key !== level.goal)
    return say(
      'Find the cloud',
      'Click outside and inspect the fork with Rho first and a cloud on the other arm.',
    )
  if (satellite === o.key)
    return say(
      name(o.key),
      `There’s our satellite. **Extract** ${name(o.key)} to add it to this track.`,
    )
  return false
}

const entry: Record<string, string> = {
  'Under the hypothesis':
    'We have Rho. Suppose we also had Delta. Could we make their Bond? Run the accelerator empty and look for Delta.',
  Relay: 'If we had Rho, could we obtain Lambda? Start an empty run and look for Rho.',
  'Virtual backscatter':
    'Kappa has an inversion on each part. Which particle would you start with? Try an empty run.',
  Instability:
    'Suppose we had Rho. Could we produce both a particle and its inversion? Run the accelerator empty and look for Rho.',
  'An open experiment':
    'Remember Kappa? We need one to release Sigma from Meson. This time we’ll choose our own virtual particle. Run the accelerator empty.',
  'A second satellite':
    'Look inside the Bond. Pion and Beta both have Rho as their nucleus. Can we make both on one track? Run the accelerator empty.',
  Containment:
    'If we had Sigma, could we obtain Rho-1? Run the accelerator empty. This time BOOM will offer two approaches.',
  'Spectator effect':
    'Suppose we had Rho. If we then started another experiment with Delta, could we still use Rho?',
  'Resonant capture':
    'Here a whole Pion serves as a nucleus. Suppose we had Rho and then Pion. What could we obtain?',
  'Cascade transfer':
    'Suppose we had both Resonances. What could we obtain if we had the nucleus of the first?',
  'The missing Bond':
    'To release Sigma from Heivon, we need the Bond of Rho and Delta. Which of our samples can give us Delta?',
}

// A track's input stays local. A single extraction crosses one fork.
export function explainBranch(
  { level, actors, inventory, proof, tip }: Guidance,
  event: LessonEvent,
) {
  if (event === 'inspect') return
  const f = proof.current(),
    lesson = level.title
  const has = (key: string) => [...inventory.values()].some((p) => p.f === key)
  const satellite = suggestedSatellite(lesson, f)
  const say = (title: string, body: string | string[], side = 'palette') =>
    tip(f.id + '-' + title, side, title, body, event !== 'move')
  if (event === 'stage') {
    if (satellite && actors.length === 1 && actors[0].key === satellite && f.assumption)
      return say(
        'One particle',
        lesson === 'Echo symmetry'
          ? 'Any particle we run alone here can orbit our virtual Rho. Even Rho itself. Press **Run**.'
          : `Press **Run**. Look for **${name(f.assumption.f + satellite + '>')}** in BOOM.`,
      )
    if (lesson === 'A second satellite' && f.kind === 'normal') {
      if (actors.some((a) => a.key === 'AB>') && actors.some((a) => a.key === 'AC>'))
        return say('One Bond', 'Press **Run**. Find the Bond with Pion first and Beta second.')
      if (actors.length === 1 && ['AB>', 'AC>'].includes(actors[0].key) && has('AB>') && has('AC>'))
        return say(
          'One Bond',
          `Add ${actors[0].key === 'AB>' ? 'Beta' : 'Pion'} to the same track.`,
        )
    }
    if (lesson === 'Under the hypothesis' && f.goal === 'AB&' && !has('AB&')) {
      if (actors.length === 2)
        return say('A Bond', 'Choose **Run**. Look for the Bond with Rho first.')
      if (actors.length === 1)
        return say(
          'Two samples',
          `Drag ${actors[0].key === 'A' ? 'Delta' : 'Rho'} onto the same track.`,
        )
    }
    return
  }
  const child = f.children.find((c) => c.end === null && !c.archived)
  if (child && (event === 'enter' || event === 'focus'))
    return say(
      'Open experiment',
      `Click ${experimentId(child.id)} to continue there, or run another experiment here.`,
      'modes',
    )
  if (f.kind === 'normal') {
    if (lesson === 'A second satellite') {
      if (has('AB>') && has('AC>'))
        return say('One Bond', 'Both Resonances are here. Collide Pion with Beta.')
      const rhoTrack = f.children.find((c) => c.assumption.f === 'A' && !c.archived)
      if (rhoTrack && (has('AB>') || has('AC>')))
        return say(
          'One more satellite',
          `You can use the same virtual Rho again. Click **${experimentId(rhoTrack.id)}** on the left to revisit its track.`,
        )
    }
    if (lesson === 'Echo symmetry')
      return say(
        'Zero-point energy',
        [
          'Even a perfect vacuum contains a little energy. We call this zero-point energy.',
          'As it happens, a little is all we need.',
          'Leave the track empty and hit **Run**.',
        ],
        'modes',
      )
    if (lesson === 'An open experiment' && has('B~A~>'))
      return say('Kappa', 'We have Kappa. Collide it with Meson to release Sigma.')
    if (lesson === 'The missing Bond') {
      if (has('AB&'))
        return say('The missing nucleus', 'Collide the Bond with Heivon to release Sigma.')
      if (has('B'))
        return say('The two parts', 'Collide Rho with Delta and extract the Bond with Rho first.')
    }
    if (entry[lesson]) return say(lesson, entry[lesson], 'modes')
    return
  }
  const parent = experimentId(f.parent)
  if (f.kind === 'id') {
    if (f.assumption.f === 'A' && has('AB>') && has('AB~>')) {
      if (has('B') && has('B~'))
        return say('Annihilation', 'Collide Delta with Delta-1. Look at the center of BOOM.')
      if (has('B') || has('B~'))
        return say(
          'The other reaction',
          has('B')
            ? 'Collide Rho with Axion and extract Delta-1.'
            : 'Collide Rho with Pion and extract Delta.',
        )
      return say(
        'Two reactions',
        'Use Rho with Pion and again with Axion. Compare their satellites.',
      )
    }
    return say(
      'Annihilation',
      `Suppose we have ${name(f.assumption.f)}. Can we obtain a particle and its inversion? Collide them to recover ${name(f.target)}.`,
    )
  }
  const input = name(f.assumption.f)
  if (satellite && has(satellite)) {
    const product = name(f.assumption.f + satellite + '>')
    if (lesson === 'Echo symmetry' && f.target === 'AA>')
      return say(
        'Virtual Rho',
        'Gamma needs Rho as its satellite. Conveniently, that’s what we have. Run **Rho** alone on this track.',
      )
    if (lesson === 'A second satellite')
      return say(
        product,
        `Virtual Rho supplies the nucleus. We already have ${name(satellite)} on the track above. Run **${name(satellite)}** alone here to make **${product}**.`,
      )
    return say(
      'The satellite',
      `We have ${name(satellite)}. Run it alone and extract **${product}** to send the whole Resonance to **${parent}**.`,
    )
  }
  if (f.openEnded) {
    if (lesson === 'An open experiment' && satellite === 'A~')
      return say('Delta-1', 'Collide Delta-1 with Pion. Extract Rho-1.')
    return say(
      'An open experiment',
      `What could we make with ${input}? Run any sample alone to see it orbit ${input}. Extract that Resonance to send it to **${parent}**.`,
    )
  }
  if (lesson === 'Under the hypothesis')
    return say(
      'Both samples',
      'We can use Delta here, along with Rho from the upper track. Collide the two.',
    )
  if (lesson === 'Relay')
    return has('Q')
      ? say('A second reaction', 'Use Delta with Kaon and extract Lambda.')
      : say('First reaction', 'Collide Rho with Pion and extract Delta.')
  if (f.target === 'B~A~>')
    return say('Backscatter', 'Collide Delta-1 with Pion. Extract Rho-1 for the satellite.')
  if (lesson === 'Containment' && f.goal === 'A~')
    return has('AB>')
      ? say(
          'One more track',
          'Run the accelerator empty again. This time, try Rho and look for a contradiction.',
        )
      : say('Pion', 'Use Sigma with Cascade to recover Pion. We’ll need it on the next track.')
  if (f.goal.endsWith('>'))
    return say(
      'Another experiment',
      `Our next target is ${name(f.goal)}. Run the accelerator empty again. You’ll keep the samples from this track.`,
    )
  return say(
    name(f.target),
    `With ${input} available here, can we produce ${name(f.goal)}? We’ll need it as the satellite of ${name(f.target)}.`,
  )
}
