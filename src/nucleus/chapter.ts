import { matter } from './matter'
import { levels } from './levels'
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
const branchSource = name('AB&C>')
// forallx Calgary §§17, 19–21. A rule gives a step from samples. A theorem
// is proved without samples, then instantiated wherever its pattern fits.
// https://forallx.openlogicproject.org/html/Ch17.html
interface Pattern {
  name: string
  pattern: string[]
  discovery: string
  use: string
}

// QED 1.1, 2.1, 2.2(a), 3.1(a) introduce rules with examples, then use
// metavariables to cover all substitutions, including structured particles.
// https://teorth.github.io/QED/
export const reactions: Record<string, Pattern> = {
  'Making a Bond': {
    name: 'Bond',
    pattern: ['X', '+', 'Y', '→', 'XY&'],
    discovery: 'If you have both particles, you can make their Bond.',
    use: 'Collide any two samples. For two different particles, BOOM shows a Bond in each order. Extract the one you need.',
  },
  Separation: {
    name: 'Separation',
    pattern: ['XY&', '→', 'X', 'or', 'Y'],
    discovery: 'If you have a Bond, you can separate out either part.',
    use: 'Run the Bond alone and extract one part. You still have the Bond, so you can run it again for the other part.',
  },
  'Making a Superposition': {
    name: 'Superposition',
    pattern: ['X', '→', 'XY|', 'or', 'YX|'],
    discovery: 'From one particle you can obtain its Superposition with any particle.',
    use: 'Choose a fork with a cloud. Select Materialize and model that part in the Synth. Choose Materialize again, then extract the Superposition. Either part can be the one you started with.',
  },
  Resolution: {
    name: 'Resolution',
    pattern: ['XY|', '+', 'X~', '→', 'Y'],
    discovery:
      'Given a Superposition and the inversion of one part, you can obtain the other part.',
    use: 'Collide the Superposition with an inverted copy of either part. Extract the other part.',
  },
  'Resonant transfer': {
    name: 'Resonant transfer',
    pattern: ['XY>', '+', 'X', '→', 'Y'],
    discovery: 'From a Resonance and its nucleus you can obtain its satellite.',
    use: 'Collide the Resonance with a copy of its nucleus. Extract the satellite.',
  },
  Backscatter: {
    name: 'Backscatter',
    pattern: ['XY>', '+', 'Y~', '→', 'X~'],
    discovery:
      'From a Resonance and the inversion of its satellite you can obtain the inversion of its nucleus.',
    use: 'Collide the Resonance with an inverted copy of its satellite. Extract the inverted nucleus.',
  },
}

interface Law extends Pattern {
  ref: string
  prompt?: string
  examples?: string[][]
}
export const laws: Record<string, Law> = {
  dn: {
    name: 'Double inversion',
    pattern: ['X', '↔', 'X~~'],
    discovery:
      'One inversion reverses a particle’s spin. A second inversion restores it. The two shells still belong to the particle.',
    use: `Run a particle alone to add two shells or remove two outer shells. If you need ${rho}, run ${name('A~~')} alone and extract ${rho}.`,
    examples: [
      ['A', '↔', 'A~~'],
      ['A~', '↔', 'A~~~'],
    ],
    ref: 'DN',
  },
  t1: {
    name: 'Echo symmetry',
    pattern: ['XX>'],
    discovery:
      'Suppose we have a particle. We can use that very particle as the satellite. So we can obtain a Resonance with two identical parts, even when we start with no samples.',
    use: 'Choose any particle in the Synth. It takes both places, even if your collection is empty.',
    prompt: 'Choose the particle to use in both places.',
    ref: 'T1',
  },
  t2: {
    name: 'Spectator effect',
    pattern: ['X', '→', 'YX>'],
    discovery:
      'Suppose we have a particle. Now suppose we also have a second one. The first is still available, so it can serve as the satellite of a Resonance with the second as its nucleus.',
    use: 'Choose the satellite from your collection. Any particle can take the place of the nucleus. Model it in the Synth.',
    prompt: 'Choose a nucleus for your satellite.',
    ref: 'T2',
  },
  t3: {
    name: 'Resonant capture',
    pattern: ['X', '→', 'XY>Y>'],
    discovery:
      'Suppose you have a particle. Any Resonance with that nucleus will release its satellite. So the whole Resonance can serve as the nucleus of a new one with that same satellite.',
    use: `Choose a sample and model the satellite. With ${rho} and ${delta}, the result has a whole ${pion} for its nucleus and ${delta} for its satellite.`,
    prompt: 'Choose the satellite you want to release.',
    ref: 'T3',
  },
  t4: {
    name: 'Cascade transfer',
    pattern: ['XY>', '+', 'YZ>', '→', 'XZ>'],
    discovery:
      'Suppose the first satellite is the second nucleus. A copy of the first nucleus would release the first satellite, which in turn would release the second.',
    use: `Collide the two Resonances. The result keeps the first nucleus and the last satellite. For example, ${pion} and ${kaon} give you ${muon}.`,
    ref: 'T4',
  },
}

type Lesson = [string, string, ...string[][]]

// Both challenges build the same Bond but use it to release different satellites.
function chain(feedback: boolean): Lesson {
  const source = feedback ? 'BC~&BE>>' : 'BC~&E>'
  const finish = feedback
    ? `Extract ${kaon}. Collide it with the ${delta} you obtained earlier and extract ${lambda}.`
    : `Extract ${lambda}.`
  const lesson: Lesson = [
    `Look inside ${name(source)}. Its nucleus is a Bond. Can you make both parts while working on ${muon}?`,
    `Run empty and extract ${rho}. Collide it with ${pion} to obtain ${delta}. Use ${delta} with ${name('BCD>>')} to release ${name('CD>')}. Run empty again. Inspect the cloud and choose Materialize. Model ${sigma}, select Materialize, then Extract. Collide ${sigma} separately with ${name('CD>')} and ${name('CD~>')}. Collide the resulting ${tau} and ${name('D~')}. Extract ${name('C~')} from the centre. On the track above, bond ${delta} with ${name('C~')} in that order. Collide ${name('BC~&')} with ${name(source)}. ${finish} Run ${lambda} alone and extract ${muon}.`,
    ['A', '+', 'AB>', '→', 'B'],
    ['B', '+', 'BCD>>', '→', 'CD>'],
    ['C', '+', 'CD>', '→', 'D'],
    ['C', '+', 'CD~>', '→', 'D~'],
    ['D', '+', 'D~', '→', 'C~'],
    ['B', '+', 'C~', '→', 'BC~&'],
    ['BC~&', '+', source, '→', feedback ? 'BE>' : 'E'],
  ]
  if (feedback) lesson.push(['B', '+', 'BE>', '→', 'E'])
  lesson.push(['AE>'])
  return lesson
}

// Keep the walkthrough behind “Walk me through it” so players can experiment.
export const lessons: Record<string, Lesson> = {
  // forallx Calgary §§9, 11. Vary the inputs and read each layer from the inside out.
  // https://forallx.openlogicproject.org/html/Ch9.html
  Spin: [
    'Every particle in our universe, from the simplest to the most complicated, has a spin. Its spin is either UP or DOWN.',
    `Click ${rho} on the shelf to change its spin. Watch the field around the particle. Mint means UP and red means DOWN. We usually leave the field lines out to make experiments easier to read.`,
  ],
  'One shell at a time': [
    'Each shell reverses the spin of the particle inside it.',
    `Drag Invert onto ${rho}. Compare ${rho} with ${name('A~')}. Add a second shell and compare ${name('A~~')} with ${rho}. Change ${rho}’s spin and check again. Drag a gold ring away to remove it.`,
    ['A', '→', 'A~', '→', 'A~~'],
  ],
  'Spin of a Bond': [
    'A Bond spins UP if both particles inside it spin UP. In every other case it spins DOWN.',
    `Set ${rho} and ${delta} to UP on the shelf. Now change the spin of either one. What happens to their Bond? Try the other two rows of the spin record.`,
  ],
  'Inner structure': [
    `In this Bond, the shell surrounds ${rho} alone. Find the spin of ${name('A~')} first. Then use that spin and ${delta}’s to find the spin of the Bond.`,
    `Set ${rho} to DOWN. Its shell reverses that spin, so ${name('A~')} spins UP. Set ${delta} to UP. Both parts of the Bond now spin UP.`,
  ],
  'Spin of a Superposition': [
    'A Superposition spins UP if at least one of its parts spins UP. That includes the case where both spin UP.',
    `Set both particles to DOWN. Now change just ${rho}, then change ${delta} as well. Compare all three results with the spin record.`,
  ],
  'Spin of a Resonance': [
    `In a Resonance, one particle orbits another. In ${pion}, ${rho} is the nucleus and ${delta} is its satellite. The Resonance spins DOWN in just one case.`,
    `Set ${rho} to UP and ${delta} to DOWN. This is the only row in which ${pion} spins DOWN. Try changing either spin.`,
  ],
  // forallx §§1, 16–17 and QED 1.1. Identify the initial samples and target before the first run.
  'First light': [
    'We’ve got a sample of Rho on the left. Can we use it to make Rho-2, the target at the top right?',
    'Drag Rho onto the dotted track in the Core and press Run. In BOOM, hover over the bright spots to find Rho-2. Click it to see its two shells, then select Extract.',
    ['A', '→', 'A~~'],
  ],
  // forallx §17.2. Repeat a sample already in scope.
  Recirculation: [
    'Our sample is Rho. Our target is also Rho. This should be a short experiment.',
    'Run Rho alone. In BOOM, find Rho with no shells and select Extract. We call this recirculation. It works with any particle.',
    ['A', '→', 'A'],
  ],
  'Reversal of a reaction': [
    'We started with Rho and recovered Rho-2. Can we go the other way?',
    'Run Rho-2 alone. Compare the particles in BOOM. Extract Rho with no shells.',
    ['A~~', '→', 'A', 'or', 'A~~', 'or', 'A~~~~'],
  ],
  'Successive reactions': [
    'An experiment may take several runs. What can you produce in one run from Rho?',
    'Extract Rho-2. It joins the original sample in your collection. Run Rho-2 alone and recover Rho-4.',
    ['A', '→', 'A~~', '→', 'A~~~~'],
  ],
  'Another sample': [
    'We have seen what happens when we accelerate Rho. What happens with Delta?',
    'Run Delta by itself and extract Delta-2. Compare this reaction with the one that gave us Rho-2.',
    ['B', '→', 'B~~'],
  ],
  // forallx §8.3 and QED 2.2(a). One pattern covers every substitution.
  'Double inversion': [
    'A metaparticle is a placeholder. Any particle can take its place. Use the same particle wherever the same cube occurs.',
    'Delta-3 has three shells. The pattern supplies the outer two. Drag Delta-1 onto either cube and compare the two sides.',
    ['B~', '↔', 'B~~~'],
  ],
  'Substituting a Bond': [
    'Can an entire Bond take the place of a metaparticle?',
    'Drag the Bond of Rho and Delta onto a cube. The two shells surround the whole Bond.',
    ['AB&', '↔', 'AB&~~'],
  ],
  'Making a Bond': [
    `You have a sample of ${rho} and a sample of ${delta}. Your target is their Bond, ${bonded}.`,
    `Drag ${rho} and ${delta} onto the track and select Run. Each fork in BOOM carries one Bond. Click the fork with ${rho} first and extract ${bonded}.`,
    ['A', '+', 'B', '→', 'AB&'],
  ],
  // QED §2.1. Extract both sides separately, then recombine in reverse order.
  Rearrangement: [
    `Your target has the same two parts as ${bonded}. What has changed?`,
    `Run ${bonded} alone and extract ${delta}. Run it again and extract ${rho}. Collide the two samples and extract the Bond with ${delta} on the left.`,
    ['AB&', '→', 'B'],
    ['AB&', '→', 'A'],
    ['B', '+', 'A', '→', 'BA&'],
  ],
  // QED §3.1(a) and forallx §17.7. Only one disjunct requires a sample.
  'Making a Superposition': [
    `We have ${rho}. Can we obtain a Superposition of ${rho} and ${delta} without a sample of ${delta}?`,
    `Run ${rho} alone. In BOOM, inspect the fork with ${rho} first and a cloud second. Choose Materialize. Drag ${delta} onto the cloud in the Synth and select Materialize again. Back in BOOM, extract ${superposed}.`,
    ['A', '→', 'AB|'],
  ],
  Separation: [
    `We have ${bonded}, a Bond of ${rho} and ${delta}. Can we obtain ${delta} alone?`,
    `Run the Bond alone. Look for the two tracks carrying ${rho} and ${delta} separately. Inspect ${delta} and select Extract.`,
    ['AB&', '→', 'A', 'or', 'B'],
    ['AB&', '→', 'AB&~~'],
  ],
  'Resonant transfer': [
    `To release the satellite of a Resonance, strike it with an exact match for its nucleus. Check the structure of ${pion}.`,
    `Drag ${pion} onto the track. Drop ${rho} on the same track. Watch the beam split. Select Run and extract ${delta} in BOOM.`,
    ['AB>', '+', 'A', '→', 'B'],
  ],
  Resolution: [
    `We have a Superposition of ${rho} and ${delta}. We also have a sample that can rule out one of them.`,
    `Collide ${name('AB|')} with ${name('A~')}. The extra inversion rules out ${rho}. That leaves ${delta}. Inspect it in BOOM and select Extract.`,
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
  'The missing Bond': [
    `The nucleus of ${branchSource} is ${bonded}. Can you obtain both parts of this Bond?`,
    `Collide ${rho} with ${pion} and extract ${delta}. Collide ${rho} with ${delta} and extract ${bonded}, with ${rho} first. Collide it with ${branchSource} to release ${sigma}.`,
    ['A', '+', 'AB>', '→', 'B'],
    ['A', '+', 'B', '→', 'AB&'],
    ['AB&', '+', 'AB&C>', '→', 'C'],
  ],

  // forallx §§17.2, 17.4. The assumption itself can supply the consequent.
  'Echo symmetry': [
    `${name('AA>')} has ${rho} for both its nucleus and its satellite. Suppose we had ${rho}. Would we already have the satellite?`,
    `Leave the track empty and select Run. Extract ${rho} to start a new track with a virtual sample. Run ${rho} alone. Inspect ${name('AA>')} in BOOM. Both its nucleus and its satellite are ${rho}. Extract ${name('AA>')} to send the whole Resonance to the track above.`,
    ['AA>'],
  ],
  // forallx §17.4. R ⊢ L → (R ∧ L), followed by P → Q, Q → R ⊢ P → R.
  'Under the hypothesis': [
    `We have ${rho}. Suppose we also had ${delta}. What could we obtain from the two together?`,
    `Run empty and extract virtual ${delta}. You still have ${rho} on the new track. Collide the two and extract ${bonded}, with ${rho} first. Run ${bonded} alone. In BOOM, find ${name('BAB&>')} with ${delta} as its nucleus and the Bond as its satellite. Extract it.`,
    ['A', '+', 'B', '→', 'AB&'],
    ['BAB&>'],
  ],
  Relay: [
    `We have ${pion} and ${kaon}. To obtain ${muon}, suppose we have its nucleus, ${rho}. Can we now obtain its satellite, ${lambda}?`,
    `Run empty and extract ${rho}. Collide ${rho} with ${pion} and extract ${delta}. Collide ${delta} with ${kaon} and extract ${lambda}. Run ${lambda} alone and extract ${muon}.`,
    ['P', '+', 'PQ>', '→', 'Q'],
    ['Q', '+', 'QR>', '→', 'R'],
    ['PR>'],
  ],
  'Virtual backscatter': [
    `${kappa} has a shell around each part. Which particle should we suppose we have?`,
    `Run empty and extract ${name('B~')}, the nucleus of ${kappa}. Collide it with ${pion} and extract ${name('A~')}. Run ${name('A~')} alone and extract ${kappa}.`,
    ['B~', '+', 'AB>', '→', 'A~'],
    ['B~A~>'],
  ],
  // forallx §17.8. A contradiction under A establishes ¬A.
  Instability: [
    `Suppose we have ${rho}. Can we obtain both ${delta} and its inversion from that same assumption?`,
    `Run empty and extract ${rho} for Annihilation. Collide ${rho} with ${pion} to recover ${delta}. Use the same ${rho} with ${axion} to recover ${name('B~')}. Collide these opposites and extract ${name('A~')} from the centre of BOOM.`,
    ['A', '+', 'AB>', '→', 'B'],
    ['A', '+', 'AB~>', '→', 'B~'],
    ['B', '+', 'B~', '→', 'A~'],
  ],
  // forallx §17.5. A subproof may begin with any assumption.
  'An open experiment': [
    `To release ${sigma} from ${meson}, we need its nucleus, ${kappa}. Suppose we have ${name('B~')}. Can we obtain ${name('A~')}?`,
    `Run empty. Inspect the cloud in BOOM and choose Materialize. In the Synth, drag ${delta} onto the cloud and add one shell. Select Materialize, then Extract. On the new track, collide ${name('B~')} with ${pion} and extract ${name('A~')}. Run ${name('A~')} alone and extract ${kappa}. On the original track, collide ${kappa} with ${meson} and extract ${sigma}.`,
    ['B~', '+', 'AB>', '→', 'A~'],
    ['B~A~>'],
    ['B~A~>', '+', 'B~A~>C>', '→', 'C'],
  ],
  'A second satellite': [
    'Look inside the target. Pion and Beta both have Rho as their nucleus. Could we make both on the same track?',
    'Run empty. Choose Materialize on the cloud, model Rho, then choose Materialize and Extract. Run Delta alone and extract Pion. Click the track that started with Rho. Run Sigma alone there and extract Beta. On the original track, collide Pion and Beta and extract their Bond, Pion first.',
    ['AB>', '+', 'AC>', '→', 'AB>AC>&'],
  ],
  Containment: [
    `The satellite of ${name('CA~>')} is ${name('A~')}. Suppose we had ${sigma}. Could a second virtual particle help us obtain ${name('A~')}?`,
    `Run empty and extract ${sigma} for Resonance. Collide it with ${name('CAB>>')} and extract ${pion}. Run empty again and extract ${rho} for Annihilation. Use ${rho} with ${pion} and ${axion} in separate runs. Collide ${delta} with ${name('B~')} and extract ${name('A~')}. Back on the ${sigma} track, run ${name('A~')} alone and extract ${name('CA~>')}.`,
    ['C', '+', 'CAB>>', '→', 'AB>'],
    ['A', '+', 'AB>', '→', 'B'],
    ['A', '+', 'AB~>', '→', 'B~'],
    ['B', '+', 'B~', '→', 'A~'],
    ['CA~>'],
  ],

  // QED's push rule and forallx §17.5. Earlier assumptions remain in scope.
  'Spectator effect': [
    `Suppose we have ${rho}. If we then suppose we have ${delta}, can we still use ${rho}?`,
    `Run empty and extract ${rho} for Resonance. Run empty again and extract ${delta} for Resonance. Run ${rho} alone and extract ${name('BA>')}. On the ${rho} track, run ${name('BA>')} alone and extract ${name('ABA>>')}.`,
    ['BA>'],
    ['ABA>>'],
  ],
  'Resonant capture': [
    `The satellite of ${name('AAB>B>>')} has a whole ${pion} for a nucleus. If we had ${pion}, what would release ${delta}?`,
    `Run empty and extract ${rho} for Resonance. Run empty again and extract ${pion} for Resonance. Collide ${rho} with ${pion} and extract ${delta}. Run ${delta} alone and extract ${name('AB>B>')}. Run that Resonance alone and extract ${name('AAB>B>>')}.`,
    ['A', '+', 'AB>', '→', 'B'],
  ],
  'Cascade transfer': [
    `Work backwards from ${sigma}. Which particle holds it, and what matches that particle’s nucleus?`,
    `Start three successive tracks. Each time, run empty and extract the nucleus for Resonance. In order, these are ${pion}, ${name('BC>')} and ${rho}. Collide ${rho} with ${pion} and extract ${delta}. Collide ${delta} with ${name('BC>')} and extract ${sigma}. Run ${sigma} alone and extract ${name('AC>')}. Run ${name('AC>')} alone and extract ${name('BC>AC>>')}. Run that Resonance alone and extract ${name('AB>BC>AC>>>')}.`,
    ['A', '+', 'AB>', '→', 'B'],
    ['B', '+', 'BC>', '→', 'C'],
  ],

  'Double reversal': [
    `${delta} is inside ${name('PQ>~~')}. Both inversions surround the entire Resonance.`,
    `${name('PQ>~~')} has the same spin as ${pion}, but its nucleus is inaccessible. Run ${name('PQ>~~')} alone. Click anywhere on a fork to inspect the whole particle. Extract ${pion}, then collide it with ${rho} to release ${delta}.`,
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
    `Run empty and extract ${pion} for Resonance. Its satellite is ${delta}. You already have ${name('Q~')}. Collide it with ${pion} and extract ${name('P~')}. Run ${name('P~')} alone and extract ${name('PQ>P~>')}.`,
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
  'Chain Reaction': chain(false),
  Feedback: chain(true),
}

// Keep model instructions identical in the workbench and guide.
for (const level of levels) {
  if (!level.workshop) continue
  const { prompt, next, result } = matter[level.control]
  const walkthrough = next ? next.prompt + ' ' + result : result
  lessons[level.title] = [
    prompt.replaceAll('**', ''),
    walkthrough.replaceAll('**', ''),
    [level.goal],
  ]
}
