import { lawName, storyText } from '../story'
import { theorems } from '@logic/theorems'
import type { Rule } from '@logic/inference'
import { shortcutRewards } from '@logic/shortcuts'
import { allPreviews, symmetryReactions, preview } from './preview'
import { parse } from '@logic/formula'
import type { Assignment } from './levels'

interface Pattern {
  name: string
  rule?: Rule
  pattern: string[]
  discovery: string
  use: string
}

function discovery(id: string, key = 'discovery') {
  return {
    discovery: storyText(id, key),
    use: storyText(id, key + '-use'),
  }
}

function reaction(id: string, rule: Rule, pattern: string[]): Pattern {
  return { ...discovery(id), rule, name: lawName(rule), pattern }
}

// Use the samples from the experiment in each diagram.
export const reactions: Record<string, Pattern> = {
  '0.02': reaction('0.02', 'r', ['A', '→', 'A']),
  '0.03': reaction('0.03', 'adj', ['A', '+', 'B', '→', 'AB&']),
  '0.04': reaction('0.04', 's', ['AB&', '→', 'A', 'or', 'B']),
  '0.06': {
    ...discovery('0.06'),
    name: storyText('0.06', 'discovery-name'),
    pattern: ['AB>'],
  },
  '0.07': reaction('0.07', 'mp', ['AB>', '+', 'A', '→', 'B']),
  '0.09': reaction('0.09', 'cd', ['BAB&>']),
}

interface Law extends Pattern {
  ref: string
}
export const laws: Record<string, Law> = {
  // The substitution workbench still uses this pattern.
  dn: {
    ...discovery('common', 'dn'),
    name: lawName('dn'),
    pattern: ['X', '↔', 'X~~'],
    ref: 'DN',
  },
}

for (const { id, key } of theorems) {
  const copy =
    id === 't1' && preview?.id !== 'stars'
      ? discovery('0.14')
      : { discovery: '', use: storyText('preview', id === 't1' ? 'first-star-use' : 'star-use') }
  laws[id] = {
    ...copy,
    name: lawName(id),
    pattern: [key],
    ref: id.toUpperCase(),
  }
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

function previewDiagram({ givens = [], goal }: Assignment) {
  const inputs = givens.flatMap((f, i) => (i ? ['+', parse(f)] : [parse(f)]))
  return [inputs.length ? [...inputs, '→', parse(goal)] : [parse(goal)]]
}

for (const preview of allPreviews) {
  if (preview.id === 'stars') {
    const { required, challenges = [] } = preview.chapter
    for (const spec of [...required, ...challenges]) examples[spec.id] = previewDiagram(spec)
  }
  if (preview.id === 'symmetry') {
    Object.assign(reactions, symmetryReactions)
    examples['7.01'] = [reactions['7.01'].pattern, reactions['0.07'].pattern]
    examples['7.03'] = [reactions['7.03'].pattern]
  }
  if (preview.id === 'annihilation') {
    const transfer = reactions['0.07'].pattern
    const clash = ['B', '+', 'B~']
    const bond = [...clash, '→', 'BB~&']
    reactions['6.04'] = {
      name: lawName('id'),
      rule: 'id',
      pattern: clash,
      discovery: '',
      use: '',
    }
    // The assumption determines the return. Keep it separate from the colliding pair.
    examples['6.02'] = [transfer, bond]
    examples['6.03'] = [['AB>'], transfer, bond, ['AB>BB~&>']]
    examples['6.04'] = [['AB>'], transfer, clash, ['AB>~']]
    examples['6.05'] = [['A'], transfer, ['AB~>', '+', 'A', '→', 'B~'], clash, ['A~']]
    examples['6.06'] = [
      ['A~'],
      ['A~B>', '+', 'A~', '→', 'B'],
      ['A~B~>', '+', 'A~', '→', 'B~'],
      clash,
      ['A~~', '→', 'A'],
    ]
  }
  if (preview.id === 'complex' || preview.id === 'shortcuts') {
    // Show the individual steps when the earning puzzle has a compound target.
    examples['5.R1'] = [['AB&C&', '↔', 'ABC&&']]
    examples['8.R1'] = [['ABC|&', '↔', 'AB&AC&|']]
    if (preview.id === 'shortcuts') {
      examples['M.01'] = [['D'], ['AB&AC>>', '→', 'AAB&C>>'], ['DAAB&C>>>']]
      examples['M.05'] = [['AA&', '+', 'AC=', '→', 'CA&', 'or', 'AC&']]
      examples['M.04'] = [
        ['AB&C&AB&D&|', '→', 'AB&CD|&'],
        ['AB&CD|&', '→', 'ABCD|&&'],
      ]
      examples['5.09'] = [
        ['BC&', '→', 'CB&'],
        ['CB&', '+', 'CB&A>', '→', 'A'],
      ]
      examples['5.R2'] = [
        ['AB>', '→', 'AAB&>', 'or', 'ABA&>'],
        ['AAB&>', '+', 'ABA&>', '→', 'AAB&>ABA&>&'],
      ]
      examples['7.06'] = [
        ['AB&', '+', 'AC=', '→', 'CB&'],
        ['AB&', '+', 'BC=', '→', 'AC&'],
      ]
      examples['7.R1'] = [
        ['AC=', '+', 'AB>', '→', 'CB>'],
        ['AC=', '+', 'BA>', '→', 'BC>'],
        ['CB>', '+', 'BC>', '→', 'CB='],
      ]
      const resolve = ['AB|', '+', 'A~C|', '→', 'CB|']
      examples['8.12'] = [[...resolve, 'or', 'BC|']]
      examples['8.13'] = [resolve, ['CB|', '+', 'CB|BC&>', '→', 'BC&']]
      examples['8.B2'] = [resolve, ['CB|', '+', 'B~C|', '→', 'CC|'], ['CC|', '→', 'C']]
    }
    for (const spec of preview.chapter.required) {
      const { id } = spec
      examples[id] ??= previewDiagram(spec)
      // Practice targets can use a star without awarding a new reaction.
      const reward = shortcutRewards.get(id)
      if (!reward) continue
      reactions[id] = {
        name: lawName(reward),
        pattern: examples[id][0],
        discovery: '',
        use: '',
      }
    }
  }
}
