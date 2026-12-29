import { storyText } from '../story'
import { theoremShape } from '@logic/theorems'
import type { Rule } from '@logic/inference'
import { shortcutRewards } from '@logic/shortcuts'
import { allPreviews, reactionLessons, symmetryReactions, unlockAll } from './preview'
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

if (unlockAll) {
  const names = [
    ['t2', 'Simplification'],
    ['t3', 'Resonant capture'],
    ['t4', 'Hypothetical syllogism'],
  ] as const
  for (const [id, name] of names) {
    laws[id] = {
      name,
      pattern: [theoremShape(id)],
      ref: id.toUpperCase(),
      discovery: '',
      use: '',
    }
  }
}

// Detector labels follow the rule that produced a sample, including shortcuts
// that yield the same particle shape as an ordinary reaction.
export const reactionNames = new Map<Rule, string>([
  ['r', reactions['0.02'].name],
  ['adj', reactions['0.03'].name],
  ['s', reactions['0.04'].name],
  ['cd', reactions['0.06'].name],
  ['mp', reactions['0.07'].name],
  ['dn', laws.dn.name],
  ['be', symmetryReactions['7.01'].name],
  ['cb', symmetryReactions['7.03'].name],
  ['mt', 'Modus tollens'],
  ['mtp', 'Disjunctive syllogism'],
  ['ass', 'New track'],
  ['id', 'Annihilation'],
  ['add', 'Addition'],
])
for (const { id, previewTitle } of reactionLessons) {
  const rule = shortcutRewards.get(id)
  if (rule && previewTitle) reactionNames.set(rule, previewTitle)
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

for (const preview of allPreviews) {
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
      name: preview.chapter.title,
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
    for (const { id, previewTitle, goal, givens } of preview.chapter.required) {
      if (!examples[id]) {
        const inputs = (givens ?? []).flatMap((f, i) => (i ? ['+', parse(f)] : [parse(f)]))
        examples[id] = [inputs.length ? [...inputs, '→', parse(goal)] : [parse(goal)]]
      }
      // The mock runs and follow-up applications have no associated reward.
      if (preview.id === 'shortcuts' && !shortcutRewards.has(id)) continue
      reactions[id] = { name: previewTitle!, pattern: examples[id][0], discovery: '', use: '' }
    }
  }
}
