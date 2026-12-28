import { parse } from '@logic/formula'
import type { Assignment, Chapter } from './levels'

const params = import.meta.env.DEV ? new URLSearchParams(location.search) : null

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
  return { id: 'symmetry', chapter, drafts, initial: drafts[0] }
}

// Use the planned premises and goals. Every experiment can be opened directly
// and proved with the existing basic reactions and nested tracks, without stars.
function complex() {
  function puzzle(id: string, previewTitle: string, goal: string, givens?: string[]): Assignment {
    return {
      id,
      previewTitle,
      control: 'preview',
      goal,
      givens,
      teaches: ['r', 'dn', 'adj', 's', 'add', 'mtp', 'mp', 'mt', 'cd', 'nested', 'id', 'be', 'cb'],
    }
  }
  const chapter: Chapter = {
    title: 'Complex particles',
    required: [
      puzzle('5.R1', 'Association', '(((A&B)&C)->(A&(B&C))) & ((A&(B&C))->((A&B)&C))'),
      puzzle('8.R1', 'Distribution and factoring', '(A&(B|C)) <-> ((A&B)|(A&C))'),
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
  return { id: 'complex', chapter, drafts, initial: drafts[index] ?? drafts[0] }
}

const mode = params?.get('preview')
export const preview = mode === 'symmetry' ? symmetry() : mode === 'complex' ? complex() : null
