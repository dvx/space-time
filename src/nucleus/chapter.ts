import { particleName as name } from '@game/particle-names'

// The guide and the instrument display read the same particle catalogue.
const rho = name('A'),
  delta = name('B'),
  sigma = name('C'),
  tau = name('D'),
  lambda = name('E')
const pion = name('AB>'),
  kaon = name('QR>'),
  muon = name('PR>'),
  kappa = name('B~A~>')
const meson = name('B~A~>C>'),
  axion = name('AB~>')

const bonded = name('AB&'),
  superposed = name('AB|')
export const arrangement = {
  intro: [
    'Broadly speaking, matter takes three forms.',
    'We say two particles are **resonant** when one orbits the other.',
    'We say two particles are **bonded** when they’re held together, side by side, within a single field.',
    'And when two particles repel each other, pushing one another to opposite edges of the field, we say they’re in **superposition**.',
  ],
  satellite: [
    `This is a ${pion}. The ${rho} at its heart is called the **nucleus**. The ${delta} orbiting it is called the **satellite**.`,
    `Go ahead and pull ${delta} out of orbit.`,
  ],
  detached: [`An ordinary ${rho}. Now drag ${delta} from the tray back onto ${rho}.`],
  reattached: [`${rho} and ${delta} are resonant once again. Select **Save model**.`],
  bond: [
    `Let’s take that same ${pion} and see what happens when we change the relationship between its two particles.`,
    'Right-click either particle and choose **Bond**.',
  ],
  bonded: [
    `Notice how ${delta} has left its orbit. The two particles are now held together by a common field.`,
    `A ${rho} bonded to a ${delta} makes a ${bonded}. Select **Save model**.`,
  ],
  superposition: [
    'What happens when the two particles repel each other?',
    'Right-click the Bond and choose **Superposition**.',
  ],
  superposed: [
    `${rho} and ${delta} have pushed each other to opposite edges of the field.`,
    `We call this particle ${superposed}. Select **Save model**.`,
  ],
  recap: [
    `${pion}, ${bonded} and ${superposed}. Three entirely different particles, all made from the same ${rho} and ${delta}.`,
    'So far, we’ve only considered structures made up of two elementary particles. Let’s take a look at something a little more interesting.',
  ],
}

interface Law {
  name: string
  ref: string
  subtitle: string
  discovery: string
  use: string
  prompt?: string
  example?: string[]
  examples?: string[][]
}
export const laws: Record<string, Law> = {
  dn: {
    name: 'Polarity invariance',
    subtitle: 'Double inversion',
    discovery: `Our polarity meter can’t tell ${rho} and ${name('A~~')} apart. ATLAS can. The first inversion reverses polarity. The second restores it. Both inversions still show up in the structure.`,
    use: `The number counts inversions around the whole particle. A solo run can add two or remove two. If you need an exact match for ${rho}, run ${name('A~~')} alone and extract ${rho}. The same procedure takes ${name('A~~~')} back to ${name('A~')}.`,
    examples: [
      ['A', '↔', 'A~~'],
      ['A~', '↔', 'A~~~'],
    ],
    ref: 'DN',
  },
  t1: {
    name: 'Echo symmetry',
    subtitle: 'Law of coherent return',
    discovery:
      'The detector registered the same pulse twice, exactly one revolution apart. The second pulse settled around the first as a satellite.',
    use: 'Choose any particle in the Synth. It becomes both the nucleus and the satellite of a new Resonance. This works even with an empty collection.',
    prompt: 'Which particle should the chamber repeat?',
    example: ['PP>'],
    ref: 'T1',
  },
  t2: {
    name: 'Spectator effect',
    subtitle: 'Law of spectator invariance',
    discovery:
      'We changed the nucleus between runs. The satellite came through unchanged every time.',
    use: 'Select a sample from your collection to serve as the satellite. Model any nucleus in the Synth. The chamber supplies the complete Resonance.',
    prompt: 'Choose a nucleus for your satellite.',
    example: ['P', '→', 'QP>'],
    ref: 'T2',
  },
  t3: {
    name: 'Resonant capture',
    subtitle: 'Law of delayed emission',
    discovery:
      'The first pulse faded before the second arrived. Its effect lingered. The satellite broke free just as if the two pulses had collided.',
    use: `Select a sample and model the satellite you want to release. Try ${rho} and ${delta}. The law produces ${name('AB>B>')}, with a whole ${pion} for its nucleus. Collide it with ${pion} to release ${delta}.`,
    prompt: 'Choose the satellite you want to release.',
    example: ['P', '→', 'PQ>Q>'],
    ref: 'T3',
  },
  t4: {
    name: 'Cascade transfer',
    subtitle: 'Law of transient coupling',
    discovery:
      'For a fraction of a second the first satellite occupied the same space as the second nucleus. When the two vanished, the remaining nucleus and satellite stayed together.',
    use: `Match the satellite of one Resonance to the nucleus of another. In ${pion} and ${kaon}, that’s ${delta}. Collide them and extract ${muon}. It retains the first nucleus and the last satellite.`,
    example: ['PQ>', '+', 'QR>', '→', 'PR>'],
    ref: 'T4',
  },
}

// Each level has a short observation, an optional walkthrough, then diagrams.
// Keep the walkthrough behind “Walk me through it” so players can experiment.
export const lessons: Record<string, [string, string, ...string[][]]> = {
  'First principles': [
    `The Synth holds a model of ${rho} in a magnetic field. Try reversing its polarity. Watch the name as you work.`,
    `Drag the Invert tool onto ${rho}. The ring marks one inversion. Repeat to make ${name('A~~')}. Pull the outer ring away and watch the count drop. Try a few more inversions, then return to ${name('A~~')} and select Save model.`,
    ['A', '→', 'A~', '→', 'A~~'],
  ],
  Hypothesis: [
    `We predict that a sample of ${rho} will pick up two inversions in the accelerator. The particle we expect to recover is our target. Let’s model it before we run the experiment.`,
    `Drag ${rho} into the empty field. Drag Invert onto it twice. When the name reads ${name('A~~')}, select Set target. You’ll see that model at the upper right in the accelerator.`,
    ['A~~'],
  ],
  'First light': [
    `The accelerator sends a particle around the chamber at high speed. There’s a sample of ${rho} in your collection on the left. Let’s see if our prediction holds.`,
    `Drag ${rho} onto the dotted track and select Run. The black display is ATLAS, our detector. Drag to rotate it. Click the bright end of a track to inspect the particle. When you find ${name('A~~')}, select Extract. We can recover one particle per run.`,
    ['A', '→', 'A~~'],
  ],
  'Double inversion': [
    `This time the lab sent us ${name('A~~')}. Can you reverse the process and recover ${rho}?`,
    `Run ${name('A~~')} alone. One track leads to a particle with two more inversions. The other leads to one with two fewer. Inspect the bright ends and extract ${rho}. You can always run the original sample again.`,
    ['A~~', '→', 'A', 'or', 'A~~~~'],
  ],

  Resonance: [
    `We say two particles are resonant when one orbits the other. In a ${pion}, ${rho} is the nucleus and ${delta} is the satellite.`,
    `Pull ${delta} out of orbit. Drag ${delta} from the tray back onto ${rho}. Select Save model.`,
    ['A', '+', 'B', '→', 'AB>'],
  ],
  Bond: [
    `We say two particles are bonded when they’re held together, side by side, within a single field.`,
    `Right-click either particle and choose Bond. A ${rho} bonded to a ${delta} makes a ${bonded}. Select Save model.`,
    ['AB&'],
  ],
  Superposition: [
    `When two particles repel each other, pushing one another to opposite edges of the field, we say they’re in superposition.`,
    `Right-click the Bond and choose Superposition. ${rho} and ${delta} form ${superposed}. Select Save model.`,
    ['AB|'],
  ],
  'Internal structure': [
    `A nucleus can have a structure of its own. Watch how much of the model the field surrounds before you release the tool.`,
    `First, drag Invert onto the ${rho} nucleus of ${pion}. Next, invert the whole ${pion}, including its satellite. For the last model, drag ${sigma} onto the whole Bond and choose Resonance. Check that ${sigma} circles both particles together. Save each model in turn.`,
    ['A~B>'],
    ['AB>~'],
    ['AB&C>'],
  ],

  Separation: [
    `The lab sent us ${name('AB&')}, a Bond of ${rho} and ${delta}. A single run can leave several tracks in ATLAS. Which one carries ${delta} alone?`,
    `Run the Bond alone. Two tracks carry the separate particles. A forked track carries the entire Bond with two inversions. Follow a single track and inspect the bright end. Extract ${delta}.`,
    ['AB&', '→', 'A', 'or', 'B'],
    ['AB&', '→', 'AB&~~'],
  ],
  'Resonant transfer': [
    `To release the satellite of a Resonance, strike it with an exact match for its nucleus. Check the structure of ${pion}.`,
    `Drag ${pion} onto the track. Drop ${rho} on the same track. Watch the beam split. Select Run and extract ${delta} in ATLAS.`,
    ['AB>', '+', 'A', '→', 'B'],
  ],
  Resolution: [
    `We have a Superposition of ${rho} and ${delta}. We also have a sample that can rule out one of them.`,
    `Collide ${name('AB|')} with ${name('A~')}. The extra inversion rules out ${rho}. That leaves ${delta}. Inspect it in ATLAS and select Extract.`,
    ['AB|', '+', 'A~', '→', 'B'],
  ],
  Isolation: [
    `Where in the collection do you see ${tau}? Work back from that particle. What would rule out the other possibility?`,
    `Run ${name('AC&')} alone and extract ${rho}. Collide ${rho} with ${axion} to release ${name('B~')}. Extract it. Now collide ${name('B~')} with ${name('BD|')} to rule out ${delta} and recover ${tau}.`,
    ['AC&', '→', 'A'],
    ['A', '+', 'AB~>', '→', 'B~'],
    ['B~', '+', 'BD|', '→', 'D'],
  ],

  Backscatter: [
    `This time we’re interested in the nucleus of ${pion}. What happens if we bombard the satellite instead?`,
    `The satellite is ${delta}. Collide ${pion} with ${name('B~')}, a copy of the satellite with one extra inversion. The nucleus emerges with an extra inversion of its own. Extract ${name('A~')}.`,
    ['AB>', '+', 'B~', '→', 'A~'],
  ],
  Relay: [
    `No inversion surrounds ${muon} as a whole. We call this an exposed Resonance. Virtual mode can supply an ephemeral copy of its nucleus.`,
    `Select Virtual. The chamber supplies ${rho} and the target changes to the satellite, ${lambda}. Collide ${rho} with ${pion} and extract ${delta}. Collide ${delta} with ${kaon} and extract ${lambda}. The virtual samples disappear and you keep ${muon}.`,
    ['P', '+', 'PQ>', '→', 'Q'],
    ['Q', '+', 'QR>', '→', 'R'],
    ['PR>'],
  ],
  'Virtual backscatter': [
    `${kappa} has an inversion on its nucleus and another on its satellite. Neither surrounds the entire Resonance. Which mode can you use?`,
    `Select Virtual. The chamber supplies ${name('B~')}. Collide it with ${pion} just as you did in Backscatter. Extract ${name('A~')} to complete ${kappa}.`,
    ['B~', '+', 'AB>', '→', 'A~'],
    ['B~A~>'],
  ],
  Instability: [
    `${name('A~')} has no satellite, so Virtual mode is unavailable. Annihilation works on any target. The eclipse calls for a collision between any particle and a copy with one extra inversion.`,
    `Select Annihilation. Collide the temporary ${rho} with ${pion} to recover ${delta}. Use the same ${rho} with ${axion} to recover ${name('B~')}. Collide those two opposites. When the debris clears, extract ${name('A~')} from the middle of ATLAS.`,
    ['A', '+', 'AB>', '→', 'B'],
    ['A', '+', 'AB~>', '→', 'B~'],
    ['B', '+', 'B~', '→', 'A~'],
  ],
  'Intermediate targets': [
    `To release ${sigma} from ${meson}, you’ll need a copy of its nucleus. You’ve made one before.`,
    `Inspect ${meson} and select its nucleus, ${kappa}. Select Set target to open it in the Synth. Confirm with Set target. In Virtual mode, collide ${name('B~')} with ${pion} and extract ${name('A~')}. Your original target returns. Collide ${kappa} with ${meson} to release ${sigma}.`,
    ['B~', '+', 'AB>', '→', 'A~'],
    ['B~A~>', '+', 'B~A~>C>', '→', 'C'],
  ],
  Containment: [
    'You can start another experiment while a virtual sample is still available. Finish the innermost experiment first.',
    `Select Virtual. Collide ${sigma} with ${name('CAB>>')} and extract ${pion}. Now select Annihilation. Use the temporary ${rho} with ${pion} and ${axion} in separate runs. Collide ${delta} with ${name('B~')}. Extract ${name('A~')} to complete the original target.`,
    ['C', '+', 'CAB>>', '→', 'AB>'],
    ['B', '+', 'B~', '→', 'A~'],
    ['CA~>'],
  ],

  'Echo symmetry': [
    'The particle collection is empty. Examine the target. What happens when the nucleus and satellite are identical?',
    `Select Virtual. The chamber supplies ${rho}, which is also the satellite you need. Run it alone. Find the unchanged ${rho} in ATLAS and extract it. The virtual sample disappears and you keep ${name('AA>')}.`,
    ['A', '→', 'A'],
    ['AA>'],
  ],
  'Spectator effect': [
    'A virtual sample remains available when you introduce a second one. You don’t have to fire every sample you introduce.',
    `Select Virtual to introduce ${rho}. Select Virtual again to introduce ${delta}. The new target is ${rho}. Run the first sample alone and extract it unchanged. That completes ${name('BA>')}, the satellite of ${name('ABA>>')}. ${delta} can sit this one out.`,
    ['A', '→', 'A'],
    ['BA>'],
    ['ABA>>'],
  ],
  'Resonant capture': [
    `The target’s satellite has a whole ${pion} for a nucleus. What other sample would release ${delta}?`,
    `Select Virtual twice. The first nucleus is ${rho}. The second is ${pion}. Collide them and extract ${delta}.`,
    ['A', '+', 'AB>', '→', 'B'],
  ],
  'Cascade transfer': [
    `Work backward from ${sigma}. Which particle holds it, and what matches that particle’s nucleus?`,
    `Select Virtual three times. You now have ${pion}, ${name('BC>')} and ${rho}. Collide ${rho} with ${pion} and extract ${delta}. Collide ${delta} with ${name('BC>')} and extract ${sigma}.`,
    ['A', '+', 'AB>', '→', 'B'],
    ['B', '+', 'BC>', '→', 'C'],
  ],

  'Double reversal': [
    `${delta} is inside ${name('PQ>~~')}. Both inversions surround the entire Resonance.`,
    `${name('PQ>~~')} has the same polarity as ${pion}, but its nucleus is inaccessible. Run ${name('PQ>~~')} alone. In ATLAS, select both bright ends of the same fork to inspect the whole particle. Extract ${pion}, then collide it with ${rho} to release ${delta}.`,
    ['PQ>~~', '→', 'PQ>'],
    ['PQ>', '+', 'P', '→', 'Q'],
  ],
  Countercharge: [
    `Inspect ${name('RQ~>')}. Its satellite already carries an inversion. Backscatter requires one more.`,
    `Collide ${rho} with ${pion} to release ${delta}. Run ${delta} alone and extract ${name('Q~~')}. Collide that particle with ${name('RQ~>')} and extract ${name('R~')}.`,
    ['Q', '→', 'Q~~'],
    ['RQ~>', '+', 'Q~~', '→', 'R~'],
  ],
  'Nested particles': [
    'The nucleus of one particle is the entire satellite of the other.',
    `Collide ${name('S~')} with ${name('QR>S>')} and extract ${name('QR>~')}. Its inversion surrounds the whole ${kaon}. Collide it with ${name('PQR>>')} to recover ${name('P~')}.`,
    ['QR>S>', '+', 'S~', '→', 'QR>~'],
    ['PQR>>', '+', 'QR>~', '→', 'P~'],
  ],
  Reversal: [
    `The nucleus of your target is a whole ${pion}. Which sample would you need for backscatter?`,
    `Select Virtual to introduce ${pion}. Its satellite is ${delta}. You already have ${name('Q~')}. Collide the two samples and extract ${name('P~')}.`,
    ['PQ>', '+', 'Q~', '→', 'P~'],
  ],
  'Cold injection': [
    `To release ${delta}, you need a particle with a ${rho} nucleus and a ${name('R~')} satellite.`,
    `Open Discoveries and use Spectator effect. Pick ${name('R~')} from your collection, then choose ${rho} as the nucleus. Collide the resulting particle with ${name('PR~>Q>')}.`,
    ['R~', '→', 'PR~>'],
    ['PR~>', '+', 'PR~>Q>', '→', 'Q'],
  ],
  'Long baseline': [
    'Can you keep the first nucleus and the last satellite?',
    `Find ${rho} as a satellite in ${name('QP>')} and as a nucleus in ${muon}. Collide the two and extract ${kaon}. Its ${lambda} satellite matches the nucleus of ${name('RS~>')}. Collide them and extract ${name('QS~>')}.`,
    ['QP>', '+', 'PR>', '→', 'QR>'],
    ['QR>', '+', 'RS~>', '→', 'QS~>'],
  ],
}
