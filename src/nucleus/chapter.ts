import { theoremShape } from '@logic/theorems'
import type { Rule } from '@logic/inference'

interface Pattern {
  name: string
  rule?: Rule
  pattern: string[]
  discovery: string
  use: string
}

// Use the samples from the experiment in each diagram.
export const reactions: Record<string, Pattern> = {
  'First light': {
    name: 'Recirculation',
    rule: 'r',
    pattern: ['A', '→', 'A'],
    discovery: 'Run a sample alone and you can recover it unchanged.',
    use: 'Look for the beam marked Recirculation.',
  },
  'Making a Bond': {
    name: 'Bond',
    rule: 'adj',
    pattern: ['A', '+', 'B', '→', 'AB&'],
    discovery: 'Collide two different samples and you can extract a Bond in either order.',
    use: 'Hover over each Bond to check the order of its parts.',
  },
  Separation: {
    name: 'Separation',
    rule: 's',
    pattern: ['AB&', '→', 'A', 'or', 'B'],
    discovery: 'Run a Bond alone to separate its two parts. You can extract either one.',
    use: 'The original Bond stays in your collection. Run it again to recover the other part.',
  },
  Pion: {
    name: 'Resonance',
    pattern: ['AB>'],
    discovery: 'The particle at the center is the nucleus. The one in orbit is the satellite.',
    use: 'In Pion the nucleus is Rho and the satellite is Delta.',
  },
  'Resonant transfer': {
    name: 'Resonant transfer',
    rule: 'mp',
    pattern: ['AB>', '+', 'A', '→', 'B'],
    discovery: 'Collide a Resonance with a sample matching its nucleus to release the satellite.',
    use: 'With Pion, Rho goes in and Delta comes out.',
  },
  'Virtual Delta': {
    name: 'Virtual tracks',
    rule: 'cd',
    pattern: ['BAB&>'],
    discovery:
      'An empty run lets you open a track with a virtual particle. You can use all your original samples there.',
    use: 'To bring a result back, run it alone and extract the Resonance marked ↑. The virtual particle becomes the nucleus. The sample you ran becomes the satellite.',
  },
}

interface Law extends Pattern {
  ref: string
}
export const laws: Record<string, Law> = {
  // The substitution workbench still uses this pattern.
  dn: {
    name: 'Double inversion',
    pattern: ['X', '↔', 'X~~'],
    discovery: 'A double inversion adds two shells around the entire particle.',
    use: 'Run a particle alone to add two shells or remove two outer shells.',
    ref: 'DN',
  },
  t1: {
    name: 'Echo symmetry',
    pattern: [theoremShape('t1')],
    discovery: 'You can make a Resonance with the same particle at the center and in orbit.',
    use: 'On an empty run, click the Singularity and select Echo symmetry. Click either blue cube to open Synth. A single draft fills both positions.',
    ref: 'T1',
  },
}

type Lesson = [hint: string, walkthrough: string, ...examples: string[][]]
export const lessons: Record<string, Lesson> = {
  'First light': [
    'You can draft Delta in Synth before you have a sample.',
    'Open **Synth**. Drag **Delta** onto the workbench. Press **Synth** to return to the chamber. Drag **Rho** onto the dotted track. Press **Run**. Inspect the Rho without shells. Select **Extract**.',
    ['A', '→', 'A'],
  ],
  'Making a Bond': [
    'Hover over each Bond in BOOM and check the order of the names.',
    'Drag Rho and Delta onto the same track. Press **Run**. Click the Bond marked **Rho + Delta** and select **Extract**.',
    ['A', '+', 'B', '→', 'AB&'],
  ],
  Separation: [
    'Both parts of the Bond can come out separately.',
    'Run the Bond alone. Click the beam that ends in Delta and select **Extract**.',
    ['AB&', '→', 'B'],
  ],
  Rearrangement: [
    'After you extract one part, you still have the original Bond. Which part are you missing?',
    'Run the Bond alone and extract Rho. Run the original Bond again and extract Delta. Collide them and extract the Bond marked **Delta + Rho**.',
    ['B', '+', 'A', '→', 'BA&'],
  ],
  Pion: [
    'In a Resonance, one particle orbits another.',
    'Start with Rho on the bench. Drag Delta onto Rho and choose **Resonance**. Delta should now be in orbit around Rho.',
    ['AB>'],
  ],
  'Resonant transfer': [
    'Collide Pion with Rho.',
    'Collide Pion with Rho and extract Delta.',
    ['AB>', '+', 'A', '→', 'B'],
  ],
  'Hidden nucleus': [
    'You need a loose Rho. Which sample can give you one?',
    'Run the Rho–Sigma Bond alone and extract Rho. Collide Rho with Pion and extract Delta.',
    ['AC&', '→', 'A'],
    ['AB>', '+', 'A', '→', 'B'],
  ],
  'Virtual Delta': [
    'The target has Delta at its center. An empty run gives you access to a virtual Delta.',
    'Run empty. Inspect **Delta · Resonance** and select **Extract**. On the virtual track, collide Rho and Delta. Extract the Bond with Rho first. Run the Bond alone and extract the Resonance marked **↑**.',
    ['A', '+', 'B', '→', 'AB&'],
    ['BAB&>'],
  ],
  'Echo symmetry': [
    'Run empty and open a track with Rho. You already have the satellite.',
    'Run empty. Inspect **Rho · Resonance** and select **Extract**. Run the virtual Rho alone and extract **Gamma · ↑**.',
    ['AA>'],
  ],
  'Same shape': [
    'The nucleus and satellite are identical. Look for Echo symmetry in the Singularity.',
    'Run empty. Click the black sphere on the outer ring of BOOM and select **Echo symmetry**. Click either blue cube. In Synth, drag Rho onto the bench, then Delta onto Rho. Choose **Bond**. Press **Synth** to return and extract the Resonance.',
    ['AB&AB&>'],
  ],
  'The missing nucleus': [
    'Which star lets you fill both positions at once?',
    'Run empty. Click the Singularity and select **Echo symmetry**. Click either blue cube and drag Delta onto the bench. Press **Synth** to return and extract the Resonance. Collide it with your starting sample to release Sigma.',
    ['BB>C>', '+', 'BB>', '→', 'C'],
  ],
}
