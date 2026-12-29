import { parse } from '@logic/formula'
import type { Assignment, Chapter, Tool } from './levels'

const params = import.meta.env.DEV ? new URLSearchParams(location.search) : null
export const unlockAll = params?.get('unlock') === 'all'
export const previewExperiment = params?.get('experiment')

// Diagram-only discoveries for the preview. The authored passages come later.
export const symmetryReactions = {
  '7.01': {
    name: 'Symmetry extraction',
    rule: 'be' as const,
    pattern: ['AB=', '→', 'AB>', 'or', 'BA>'],
    discovery: '',
    use: '',
  },
  '7.03': {
    name: 'Symmetry formation',
    rule: 'cb' as const,
    pattern: ['AB>', '+', 'BA>', '→', 'AB=', 'or', 'BA='],
    discovery: '',
    use: '',
  },
}

function symmetry() {
  const chapter: Chapter = {
    title: 'Symmetry',
    required: [
      {
        id: '7.01',
        previewTitle: symmetryReactions['7.01'].name,
        control: 'preview',
        givens: ['A <-> B', 'A'],
        goal: 'B',
        teaches: ['r', 'dn', 'adj', 's', 'mp', 'be'],
      },
      {
        id: '7.03',
        previewTitle: symmetryReactions['7.03'].name,
        control: 'preview',
        givens: ['A -> B', 'B -> A'],
        goal: 'A <-> B',
        teaches: ['cb'],
      },
    ],
  }
  const drafts = [
    'A <-> B',
    '~(A <-> B)',
    '(A & B) <-> (B & A)',
    '(A -> ~(B | C)) <-> (~A & (C -> B))',
  ].map(parse)
  return { id: 'symmetry', open: false, chapter, drafts, initial: drafts[0] }
}

const branchTools: Tool[] = ['r', 'dn', 'adj', 's', 'add', 'mtp', 'mp', 'mt', 'cd', 'nested', 'id']
export const previewTools: Tool[] = [...branchTools, 'be', 'cb']

function withTools(teaches: Tool[]) {
  return (id: string, previewTitle: string, goal: string, givens?: string[]): Assignment => ({
    id,
    previewTitle,
    control: 'preview',
    goal,
    givens,
    teaches,
  })
}

function annihilation() {
  const puzzle = withTools(branchTools)
  const chapter: Chapter = {
    title: 'Annihilation',
    required: [
      puzzle('6.04', 'Annihilation', '~(A -> B)', ['A', '~B']),
      puzzle('6.05', 'Assuming Rho', '~A', ['A -> B', 'A -> ~B']),
      puzzle('6.06', 'Assuming Rho-1', 'A', ['~A -> B', '~A -> ~B']),
    ],
    practice: [
      puzzle('6.02', 'Bond on EXP-0', 'B & ~B', ['A', '~B', 'A -> B']),
      puzzle('6.03', 'Bond on a branch', '(A -> B) -> (B & ~B)', ['A', '~B']),
    ],
  }
  const drafts = ['A -> B', '~A'].map(parse)
  return { id: 'annihilation', open: true, chapter, drafts, initial: drafts[0] }
}

const puzzle = withTools(previewTools)
const association = puzzle('5.R1', 'Association', '(((A&B)&C)->(A&(B&C))) & ((A&(B&C))->((A&B)&C))')
const distribution = puzzle('8.R1', 'Distribution and factoring', '(A&(B|C)) <-> ((A&B)|(A&C))')

// Use the planned premises and goals. Every experiment can be opened directly
// and proved with the existing basic reactions and nested tracks, without stars.
function complex() {
  const chapter: Chapter = {
    title: 'Complex particles',
    required: [
      association,
      distribution,
      puzzle('8.02', 'Common return', '((A->C)&(B->C)) -> ((A|B)->C)'),
      puzzle('7.B2', 'Reversing three particles', '(A&(B&C)) <-> ((C&B)&A)'),
      puzzle('8.07', 'De Morgan I', '~(A|B) <-> (~A&~B)'),
      puzzle('6.B1', 'Noncontradiction', '~((A&B)&~(A&B))'),
      puzzle('9.09', 'Peirce’s Law', '((A->B)->A) -> A'),
      puzzle('7.08', 'Mutual exchange', 'B', ['(((C&A)&A)<->(A&(C&A))) -> B']),
    ],
  }
  // The interesting particle in 7.08 is the given Resonance. The target is Delta.
  const drafts = chapter.required.map(({ givens, goal }) => parse(givens?.[0] ?? goal))
  const index = chapter.required.findIndex(({ id }) => id === params?.get('particle'))
  return { id: 'complex', open: true, chapter, drafts, initial: drafts[index] ?? drafts[0] }
}

function shortcuts(includeShared = true) {
  // Keep the mock runs out of the preview where players earn their tools.
  const mocks = unlockAll
    ? [
        puzzle('M.01', 'Busy solo', 'D -> (A -> ((A & B) -> C))', ['(A & B) -> (A -> C)']),
        puzzle('M.02', 'Busy collision', 'B | ~B', ['A | B', '~A | ~B']),
        puzzle('M.03', 'Stacked inversions', 'A | ~A', ['A | ~~A', '~A | ~~~A']),
        puzzle('M.04', 'Nested Bonds', 'A & (B & (C | D))', ['((A & B) & C) | ((A & B) & D)']),
      ]
    : []
  const chapter: Chapter = {
    title: 'Shortcuts',
    required: [
      puzzle('5.B2', 'Importation', '(A & B) -> C', ['A -> (B -> C)']),
      ...mocks,
      puzzle('5.09', 'Bond reversal', 'A', ['B & C', '(C & B) -> A']),
      puzzle('5.10', 'Exportation', 'A -> (B -> C)', ['(A & B) -> C']),
      ...(includeShared ? [association] : []),
      puzzle('5.R2', 'Absorption', '(A -> (A & B)) & (A -> (B & A))', ['A -> B']),
      puzzle('6.10', 'Contraposition', '~C -> ~B', ['B -> C']),
      puzzle('7.06', 'Bond substitution', 'C & B', ['A & B', 'A <-> C']),
      puzzle('7.R1', 'Resonance substitution', 'C <-> B', ['A <-> C', 'A -> B', 'B -> A']),
      puzzle('8.05', 'De Morgan I', '~A & ~B', ['~(A | B)']),
      puzzle('8.06', 'De Morgan I in reverse', '~(A | B)', ['~A & ~B']),
      puzzle('8.08', 'De Morgan II', '~(A & B)', ['~A | ~B']),
      puzzle('8.09', 'De Morgan II in reverse', '~A | ~B', ['~(A & B)']),
      puzzle('8.11', 'Superposition transfer', 'C | B', ['A | B', 'A -> C']),
      puzzle('8.12', 'Resolution', 'C | B', ['A | B', '~A | C']),
      puzzle('8.13', 'Resolution in sequence', 'B & C', ['A | B', '~A | C', '(C | B) -> (B & C)']),
      puzzle('8.B1', 'Contraction', 'B', ['B | B']),
      puzzle('8.B2', 'Double resolution', 'C', ['A | B', '~A | C', '~B | C']),
      ...(includeShared ? [distribution] : []),
      puzzle('9.01', 'Material implication', '~A | B', ['A -> B']),
      puzzle('9.02', 'Material implication in reverse', 'A -> B', ['~A | B']),
      puzzle('9.06', 'Permutation', 'B -> (A -> C)', ['A -> (B -> C)']),
      puzzle('9.08', 'Peirce’s deduction', 'A', ['(A -> B) -> A']),
    ],
  }
  const drafts = [chapter.required[0], ...mocks].flatMap(({ givens = [] }) => givens.map(parse))
  return { id: 'shortcuts', open: true, chapter, drafts, initial: drafts[0] }
}

function selectPreview() {
  const mode = params?.get('preview')
  if (mode === 'symmetry') return symmetry()
  if (mode === 'annihilation') return annihilation()
  if (mode === 'complex') return complex()
  if (mode === 'shortcuts') return shortcuts()
  return null
}

export const preview = selectPreview()
// The combined picker already has 5.R1 and 8.R1 under Complex particles.
export const allPreviews = preview
  ? [preview]
  : unlockAll
    ? [symmetry(), annihilation(), complex(), shortcuts(false)]
    : []

// A single preview with unlock=all can use shortcuts earned in other chapters.
export const reactionLessons =
  unlockAll && preview && preview.id !== 'shortcuts'
    ? shortcuts().chapter.required
    : allPreviews.flatMap(({ chapter }) => chapter.required)
