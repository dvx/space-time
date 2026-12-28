import { parse } from '@logic/formula'
import type { Chapter } from './levels'

// An isolated workbench and two playable assignments for tuning the new
// connector before Chapter 7 and its story passages join the main campaign.
export const symmetryPreview =
  import.meta.env.DEV && new URLSearchParams(location.search).get('preview') === 'symmetry'

export function previewDrafts() {
  return [
    'A <-> B',
    '~(A <-> B)',
    '(A & B) <-> (B & A)',
    '(A -> ~(B | C)) <-> (~A & (C -> B))',
  ].map(parse)
}

// Diagram-only discoveries for the preview. The authored passages come later.
export const previewReactions = {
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

export function previewChapter(): Chapter {
  return {
    title: 'Symmetry',
    required: [
      {
        id: '7.01',
        previewTitle: previewReactions['7.01'].name,
        control: 'preview',
        givens: ['A <-> B', 'A'],
        goal: 'B',
        teaches: ['r', 'dn', 'adj', 's', 'mp', 'be'],
      },
      {
        id: '7.03',
        previewTitle: previewReactions['7.03'].name,
        control: 'preview',
        givens: ['A -> B', 'B -> A'],
        goal: 'A <-> B',
        teaches: ['cb'],
      },
    ],
  }
}
