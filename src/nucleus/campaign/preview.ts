import { parse } from '@logic/formula'
import { shortcutRewards } from '@logic/shortcuts'
import type { TheoremId } from '@logic/theorems'
import { lawName, storyText } from '../story'
import type { Assignment, Chapter, Tool } from './levels'

const params = import.meta.env.DEV ? new URLSearchParams(location.search) : null
export const unlockAll = params?.get('unlock') === 'all'
export const previewExperiment = params?.get('experiment')

// Diagram-only discoveries for the preview. The authored passages come later.
export const symmetryReactions = {
  '7.01': {
    name: lawName('be'),
    rule: 'be' as const,
    pattern: ['AB=', '→', 'AB>', 'or', 'BA>'],
    discovery: '',
    use: '',
  },
  '7.03': {
    name: lawName('cb'),
    rule: 'cb' as const,
    pattern: ['AB>', '+', 'BA>', '→', 'AB=', 'or', 'BA='],
    discovery: '',
    use: '',
  },
}

function symmetry() {
  const chapter: Chapter = {
    title: storyText('preview', 'symmetry'),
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
  return (
    id: string,
    goal: string,
    givens?: string[],
    law: string | undefined = shortcutRewards.get(id),
  ): Assignment => ({
    id,
    previewTitle: law ? lawName(law) : storyText('preview', id),
    control: 'preview',
    goal,
    givens,
    teaches,
  })
}

function annihilation() {
  const puzzle = withTools(branchTools)
  const chapter: Chapter = {
    title: lawName('id'),
    required: [
      puzzle('6.04', '~(A -> B)', ['A', '~B'], 'id'),
      puzzle('6.05', '~A', ['A -> B', 'A -> ~B']),
      puzzle('6.06', 'A', ['~A -> B', '~A -> ~B']),
    ],
    practice: [
      puzzle('6.02', 'B & ~B', ['A', '~B', 'A -> B']),
      puzzle('6.03', '(A -> B) -> (B & ~B)', ['A', '~B']),
    ],
  }
  const drafts = ['A -> B', '~A'].map(parse)
  return { id: 'annihilation', open: true, chapter, drafts, initial: drafts[0] }
}

const puzzle = withTools(previewTools)

const association = puzzle('5.R1', '(((A&B)&C)->(A&(B&C))) & ((A&(B&C))->((A&B)&C))')
const distribution = puzzle('8.R1', '(A&(B|C)) <-> ((A&B)|(A&C))')
const commonReturn = puzzle('8.02', '((A -> C) & (B -> C)) -> ((A | B) -> C)', [], 'commonReturn')
const firstSymmetry = puzzle('8.07', '~(A | B) <-> (~A & ~B)', [], 't66')
const invertedPair = puzzle('6.B1', '~((A & B) & ~(A & B))', [], 't36')
const recurrence = puzzle('9.09', '((A -> B) -> A) -> A', [], 't23')

// Use the planned premises and goals. Every experiment can be opened directly
// and proved with the existing basic reactions and nested tracks, without stars.
function complex(includeShared = true) {
  const chapter: Chapter = {
    title: storyText('preview', 'complex'),
    required: [
      association,
      distribution,
      ...(includeShared ? [commonReturn] : []),
      puzzle('7.B2', '(A&(B&C)) <-> ((C&B)&A)'),
      ...(includeShared ? [firstSymmetry, invertedPair, recurrence] : []),
      puzzle('7.08', 'B', ['(((C&A)&A)<->(A&(C&A))) -> B'], 't24'),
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
        puzzle('M.01', 'D -> (A -> ((A & B) -> C))', ['(A & B) -> (A -> C)']),
        puzzle('M.02', 'B | ~B', ['A | B', '~A | ~B']),
        puzzle('M.03', 'A | ~A', ['A | ~~A', '~A | ~~~A']),
        puzzle('M.04', 'A & (B & (C | D))', ['((A & B) & C) | ((A & B) & D)']),
        puzzle('M.05', 'A & C', ['A & A', 'A <-> C']),
      ]
    : []
  const chapter: Chapter = {
    title: storyText('preview', 'shortcuts'),
    required: [
      puzzle('5.B2', '(A & B) -> C', ['A -> (B -> C)']),
      ...mocks,
      puzzle('5.09', 'A', ['B & C', '(C & B) -> A']),
      puzzle('5.10', 'A -> (B -> C)', ['(A & B) -> C']),
      ...(includeShared ? [association] : []),
      puzzle('5.R2', '(A -> (A & B)) & (A -> (B & A))', ['A -> B']),
      puzzle('6.10', '~C -> ~B', ['B -> C']),
      puzzle('7.06', 'C & B', ['A & B', 'A <-> C']),
      puzzle('7.R1', 'C <-> B', ['A <-> C', 'A -> B', 'B -> A']),
      puzzle('8.05', '~A & ~B', ['~(A | B)']),
      puzzle('8.06', '~(A | B)', ['~A & ~B']),
      puzzle('8.08', '~(A & B)', ['~A | ~B']),
      puzzle('8.09', '~A | ~B', ['~(A & B)']),
      puzzle('8.11', 'C | B', ['A | B', 'A -> C']),
      puzzle('8.12', 'C | B', ['A | B', '~A | C']),
      puzzle('8.13', 'B & C', ['A | B', '~A | C', '(C | B) -> (B & C)']),
      puzzle('8.B1', 'B', ['B | B']),
      puzzle('8.B2', 'C', ['A | B', '~A | C', '~B | C']),
      ...(includeShared ? [distribution] : []),
      puzzle('9.01', '~A | B', ['A -> B']),
      puzzle('9.02', 'A -> B', ['~A | B']),
      puzzle('9.06', 'B -> (A -> C)', ['A -> (B -> C)']),
      puzzle('9.08', 'A', ['(A -> B) -> A']),
    ],
  }
  const drafts = [chapter.required[0], ...mocks].flatMap(({ givens = [] }) => givens.map(parse))
  return { id: 'shortcuts', open: true, chapter, drafts, initial: drafts[0] }
}

function stars() {
  // Isolate the star progression. The other previews cover earning shortcuts.
  const earn = (id: string, unlock: TheoremId, goal: string): Assignment => ({
    ...puzzle(id, goal, [], unlock),
    unlock,
  })
  const chapter: Chapter = {
    title: storyText('preview', 'stars'),
    required: [
      {
        ...earn('5.04', 't1', 'A -> A'),
        teaches: [...previewTools, ...shortcutRewards.values()],
      },
      { ...puzzle('5.05', '(A & B) -> (A & B)'), teaches: ['singularity'] },
      earn('5.06', 't2', 'A -> (B -> A)'),
      earn('5.08', 'exchange', '(A & B) -> (B & A)'),
      earn('6.11', 't36', '~(A & ~A)'),
      earn('7.07', 't24', '(A & B) <-> (B & A)'),
      { ...commonReturn, unlock: 'commonReturn' },
      { ...firstSymmetry, unlock: 't66' },
      earn('9.03', 't46', '(A -> B) <-> (~A | B)'),
      { ...recurrence, unlock: 't23' },
    ],
    challenges: [
      earn('5.12', 't4', '(A -> B) -> ((B -> C) -> (A -> C))'),
      earn('5.B4', 't3', 'A -> ((A -> B) -> B)'),
      earn('6.07b', 't19', '(~A -> A) -> A'),
      earn('6.09', 't13', '(A -> B) -> (~B -> ~A)'),
      earn('6.13', 't59', 'A | ~A'),
      earn('8.10', 't65', '~(A & B) <-> (~A | ~B)'),
      invertedPair,
      puzzle('8.B5', 'C', ['A | B', 'A -> C', 'B -> C']),
      { ...puzzle('9.10', 'A -> A'), requires: ['5.06', '5.12', '9.09'] },
      puzzle('9.B3', recurrence.goal),
    ],
  }
  const drafts = ['A & B', 'A -> B', '(A -> B) -> A', 'A | B', 'C & A'].map(parse)
  return { id: 'stars', open: false, chapter, drafts, initial: drafts[0] }
}

function selectPreview() {
  const mode = params?.get('preview')
  if (mode === 'symmetry') return symmetry()
  if (mode === 'annihilation') return annihilation()
  if (mode === 'complex') return complex()
  if (mode === 'shortcuts') return shortcuts()
  if (mode === 'stars') return stars()
  return null
}

export const preview = selectPreview()
// The combined picker lists shared experiments once, under the chapter
// that awards their star or (for 5.R1 and 8.R1) shows the complex target.
export const allPreviews = preview
  ? [preview]
  : unlockAll
    ? [symmetry(), annihilation(), complex(false), shortcuts(false), stars()]
    : []
