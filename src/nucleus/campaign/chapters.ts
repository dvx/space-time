import type { Chapter } from './levels'
import { allPreviews, preview } from './preview'

// The playable experiments keep their passage IDs. Chapter membership and the
// route come from these lists, never from a numeric sort of the IDs.
const first: Chapter = {
  title: 'First experiments',
  required: [
    {
      id: '0.01',
      goal: 'A',
      control: 'build-rho',
      lesson: { firstPart: 'A', completion: 'place' },
    },
    {
      id: '0.02',
      givens: ['A'],
      goal: 'A',
      control: 'beam',
      teaches: ['r'],
      lesson: { capacity: 1, previewDoubleNegation: true },
    },
    { id: '0.03', givens: ['A', 'B'], goal: 'A&B', control: 'combine', teaches: ['adj'] },
  ],
}

const bonds: Chapter = {
  title: 'Bonds and Resonances',
  required: [
    { id: '0.04', givens: ['A&B'], goal: 'B', control: 'separation', teaches: ['s'] },
    { id: '0.05', givens: ['A&B'], goal: 'B&A', control: 'rearrange' },
    {
      id: '0.06',
      goal: 'A->B',
      control: 'build-resonance',
      seed: 'A',
      lesson: { shelf: 'AB', forms: '&>', invert: false, completion: 'place' },
    },
    { id: '0.07', givens: ['A', 'A->B'], goal: 'B', control: 'transfer', teaches: ['mp'] },
    { id: '0.08', givens: ['A&C', 'A->B'], goal: 'B', control: 'hidden' },
  ],
}

const branches: Chapter = {
  title: 'Empty runs',
  required: [
    {
      id: '0.09',
      givens: ['A'],
      goal: 'B->(A&B)',
      control: 'empty-chamber',
      teaches: ['cd'],
      lesson: { assumption: 'B' },
    },
    { id: '0.10', givens: ['A->B', 'B->C'], goal: 'A->C', control: 'chain' },
    { id: '0.11', givens: ['A', '(B->(A&B))->C'], goal: 'C', control: 'bring-home' },
    { id: '0.12', givens: ['(A&B)->C'], goal: 'A->(B->C)', control: 'nested', teaches: ['nested'] },
  ],
  practice: [
    { id: '0.B2', after: '0.10', givens: ['A->B', 'A->C'], goal: 'A->(B&C)', control: 'shared' },
  ],
  challenges: [{ id: '0.B3', givens: ['A->(B->C)'], goal: '(A&B)->C', control: 'unpack' }],
}

const laws: Chapter = {
  title: 'Universal laws',
  required: [
    { id: '0.13', goal: 'A->A', control: 'echo', unlock: 't1' },
    { id: '0.14', goal: '(A&B)->(A&B)', control: 'singularity', teaches: ['singularity'] },
  ],
  challenges: [{ id: '0.B1', givens: ['(B->B)->C'], goal: 'C', control: 'missing' }],
}

export const chapters: Chapter[] = [
  ...(preview ? [] : [first, bonds, branches, laws]),
  ...allPreviews.map(({ chapter }) => chapter),
]
