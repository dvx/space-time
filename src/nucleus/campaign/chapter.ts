import { storyText } from '../story'
import { theoremShape } from '@logic/theorems'
import type { Rule } from '@logic/inference'
import { preview, symmetryReactions } from './preview'
import { parse } from '@logic/formula'

interface Pattern {
  name: string
  rule?: Rule
  pattern: string[]
  discovery: string
  use: string
}

function discovery(id: string, key = 'discovery') {
  return {
    name: storyText(id, key + '-name'),
    discovery: storyText(id, key),
    use: storyText(id, key + '-use'),
  }
}

// Use the samples from the experiment in each diagram.
export const reactions: Record<string, Pattern> = {
  ...(preview?.id === 'symmetry' && symmetryReactions),
  '0.02': {
    ...discovery('0.02'),
    rule: 'r',
    pattern: ['A', '→', 'A'],
  },
  '0.03': {
    ...discovery('0.03'),
    rule: 'adj',
    pattern: ['A', '+', 'B', '→', 'AB&'],
  },
  '0.04': {
    ...discovery('0.04'),
    rule: 's',
    pattern: ['AB&', '→', 'A', 'or', 'B'],
  },
  '0.06': {
    ...discovery('0.06'),
    pattern: ['AB>'],
  },
  '0.07': {
    ...discovery('0.07'),
    rule: 'mp',
    pattern: ['AB>', '+', 'A', '→', 'B'],
  },
  '0.09': {
    ...discovery('0.09'),
    rule: 'cd',
    pattern: ['BAB&>'],
  },
}

interface Law extends Pattern {
  ref: string
}
export const laws: Record<string, Law> = {
  // The substitution workbench still uses this pattern.
  dn: {
    ...discovery('common', 'dn'),
    pattern: ['X', '↔', 'X~~'],
    ref: 'DN',
  },
  t1: {
    ...discovery('0.14'),
    pattern: [theoremShape('t1')],
    ref: 'T1',
  },
}

export const examples: Record<string, string[][]> = {
  '0.01': [['A']],
  '0.02': [['A', '→', 'A']],
  '0.03': [['A', '+', 'B', '→', 'AB&']],
  '0.04': [['AB&', '→', 'B']],
  '0.05': [['B', '+', 'A', '→', 'BA&']],
  '0.06': [['AB>']],
  '0.07': [['AB>', '+', 'A', '→', 'B']],
  '0.08': [
    ['AC&', '→', 'A'],
    ['AB>', '+', 'A', '→', 'B'],
  ],
  '0.09': [['A', '+', 'B', '→', 'AB&'], ['BAB&>']],
  '0.10': [
    ['AB>', '+', 'A', '→', 'B'],
    ['BC>', '+', 'B', '→', 'C'],
    ['AC>'],
  ],
  '0.11': [
    ['A', '+', 'B', '→', 'AB&'],
    ['BAB&>C>', '+', 'BAB&>', '→', 'C'],
  ],
  '0.12': [
    ['A', '+', 'B', '→', 'AB&'],
    ['AB&C>', '+', 'AB&', '→', 'C'],
    ['ABC>>'],
  ],
  '0.13': [['AA>']],
  '0.14': [['AB&AB&>']],
  '0.B1': [['BB>C>', '+', 'BB>', '→', 'C']],
  '0.B2': [
    ['AB>', '+', 'A', '→', 'B'],
    ['AC>', '+', 'A', '→', 'C'],
    ['B', '+', 'C', '→', 'BC&'],
    ['ABC&>'],
  ],
  '0.B3': [
    ['AB&', '→', 'A'],
    ['AB&', '→', 'B'],
    ['ABC>>', '+', 'A', '→', 'BC>'],
    ['BC>', '+', 'B', '→', 'C'],
    ['AB&C>'],
  ],
}

if (preview?.id === 'symmetry') {
  examples['7.01'] = [reactions['7.01'].pattern, reactions['0.07'].pattern]
  examples['7.03'] = [reactions['7.03'].pattern]
}
if (preview?.id === 'complex') {
  for (const { id, previewTitle, goal, givens } of preview.chapter.required) {
    const pattern = givens ? [parse(givens[0]), '→', parse(goal)] : [parse(goal)]
    examples[id] = [pattern]
    reactions[id] = { name: previewTitle!, pattern, discovery: '', use: '' }
  }
}
