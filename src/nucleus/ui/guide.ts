import { particleName } from '@game/particle-names'
import type { Formula } from '@logic/formula'
import { levels, type Level } from '../campaign/levels'
import { theorems } from '@logic/theorems'
import type { Rule } from '@logic/inference'
import type { Shortcut } from '@logic/shortcuts'
import { $, element } from './dom'
import { lawName, storyMarkup, storyText } from '../story'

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

function reaction(rule: Rule, pattern: string[], passage?: string): Pattern {
  const copy = passage ? discovery(passage) : { discovery: '', use: '' }
  return { ...copy, rule, name: lawName(rule), pattern }
}

const clash = ['B', '+', 'B~']
const transfer = ['AB>', '+', 'A', '→', 'B']
const bond = [...clash, '→', 'BB~&']
export const reactions: Record<string, Pattern> = {
  '0.02': reaction('r', ['A', '→', 'A'], '0.02'),
  '0.03': reaction('adj', ['A', '+', 'B', '→', 'AB&'], '0.03'),
  '1.01': reaction('s', ['AB&', '→', 'A', 'or', 'B'], '1.01'),
  '1.02': reaction('mp', transfer, '1.02'),
  '1.03': reaction('mt', ['AB>', '+', 'B~', '→', 'A~']),
  '1.04': { ...reaction('dn', ['A~~', '↔', 'A']), ...discovery('common', 'dn') },
  '3.01a': reaction('add', ['A', '→', 'AB|', 'or', 'BA|']),
  '3.03a': reaction('mtp', ['AB|', '+', 'A~', '→', 'B']),
  '5.01': reaction('cd', ['AC>'], '5.02'),
  '6.04': reaction('id', clash),
  '7.01': reaction('be', ['AB=', '→', 'AB>', 'or', 'BA>']),
  '7.03': reaction('cb', ['AB>', '+', 'BA>', '→', 'AB=', 'or', 'BA=']),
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
  laws[id] = {
    discovery: id === 't1' ? storyText('5.05', 'discovery') : '',
    use: storyText('preview', id === 't1' ? 'first-star-use' : 'star-use'),
    name: lawName(id),
    pattern: [key],
    ref: id.toUpperCase(),
  }
}

// Most shortcuts take the experiment's starting samples straight to its goal.
// Give intermediate reactions and multi-output rewards their own diagrams.
const resolve = ['AB|', '+', 'A~C|', '→', 'CB|']
const reverseBond = ['BC&', '→', 'CB&']
const absorption = ['AB>', '→', 'AAB&>', 'or', 'ABA&>']
const conditionalSub = ['AC=', '+', 'AB>', '→', 'CB>']
const shortcutPatterns: Partial<Record<Shortcut, string[]>> = {
  reverseBond,
  absorption,
  conditionalSub,
  association: ['AB&C&', '↔', 'ABC&&'],
  resolution: [...resolve, 'or', 'BC|'],
  distribution: ['ABC|&', '↔', 'AB&AC&|'],
}

type Diagram = (string | { rule: Rule })[]
type Walkthrough = Diagram[] | ((rules: Level['rules']) => Diagram[])

const examples: Record<string, Walkthrough> = {
  '0.01': [['A']],
  '0.02': [['A', '→', 'A']],
  '0.03': [['A', '+', 'B', '→', 'AB&']],
  '1.01': [['AB&', '→', 'B']],
  '2.02': [['B', '+', 'A', '→', 'BA&']],
  '1.02': [['AB>', '+', 'A', '→', 'B']],
  '2.01': [
    ['AC&', '→', 'A'],
    ['AB>', '+', 'A', '→', 'B'],
  ],
  '5.02': [['A', '+', 'B', '→', 'AB&'], ['BAB&>']],
  '5.01': [['AB>', '+', 'A', '→', 'B'], ['BC>', '+', 'B', '→', 'C'], ['AC>']],
  '5.03': [
    ['A', '+', 'B', '→', 'AB&'],
    ['BAB&>C>', '+', 'BAB&>', '→', 'C'],
  ],
  '5.04': [['AA>']],
  '5.05': [['AB&AB&>']],
  '5.09': [reverseBond, ['CB&', '+', 'CB&A>', '→', 'A']],
  '5.10': [['A', '+', 'B', '→', 'AB&'], ['AB&C>', '+', 'AB&', '→', 'C'], ['ABC>>']],
  '5.R2': [absorption, ['AAB&>', '+', 'ABA&>', '→', 'AAB&>ABA&>&']],
  '5.B6': [['BB>C>', '+', 'BB>', '→', 'C']],
  '5.B3': [
    ['AB>', '+', 'A', '→', 'B'],
    ['AC>', '+', 'A', '→', 'C'],
    ['B', '+', 'C', '→', 'BC&'],
    ['ABC&>'],
  ],
  '5.B2': [
    ['AB&', '→', 'A'],
    ['AB&', '→', 'B'],
    ['ABC>>', '+', 'A', '→', 'BC>'],
    ['BC>', '+', 'B', '→', 'C'],
    ['AB&C>'],
  ],
  '6.02': [transfer, bond],
  '6.03': [['AB>'], transfer, bond, ['AB>BB~&>']],
  '6.04': [['AB>'], transfer, clash, ['AB>~']],
  '6.05': [['A'], transfer, ['AB~>', '+', 'A', '→', 'B~'], clash, ['A~']],
  '6.06': [
    ['A~'],
    ['A~B>', '+', 'A~', '→', 'B'],
    ['A~B~>', '+', 'A~', '→', 'B~'],
    clash,
    ['A~~', '→', 'A'],
  ],
  '7.01': [reactions['7.01'].pattern, transfer],
  '7.03': [reactions['7.03'].pattern],
  '7.06': [
    ['AB&', '+', 'AC=', '→', 'CB&'],
    ['AB&', '+', 'BC=', '→', 'AC&'],
  ],
  '7.R1': [conditionalSub, ['AC=', '+', 'BA>', '→', 'BC>'], ['CB>', '+', 'BC>', '→', 'CB=']],
  '8.13': [resolve, ['CB|', '+', 'CB|BC&>', '→', 'BC&']],
  '8.B2': (rules) => {
    const steps: Diagram[] = [resolve, ['CB|', '+', 'B~C|', '→', 'CC|']]
    if (rules.has('contraction')) return [...steps, [{ rule: 'contraction' }, 'CC|', '→', 'C']]
    return [
      ...steps,
      [{ rule: 'ass' }, 'C~'],
      ['CC|', '+', 'C~', '→', 'C'],
      [{ rule: 'id' }, 'C', '+', 'C~', '→', 'C~~'],
      ['C~~', '→', 'C'],
    ]
  },
  'M.01': [['D'], ['AB&AC>>', '→', 'AAB&C>>'], ['DAAB&C>>>']],
  'M.04': [
    ['AB&C&AB&D&|', '→', 'AB&CD|&'],
    ['AB&CD|&', '→', 'ABCD|&&'],
  ],
  'M.05': [['AA&', '+', 'AC=', '→', 'CA&', 'or', 'AC&']],
}

// A walkthrough can illustrate a reward. Its steps never define that reward.
for (const { id, givens, goal, shortcut } of levels) {
  const inputs = givens.flatMap((f, i) => (i ? ['+', f] : [f]))
  const task = inputs.length ? [...inputs, '→', goal] : [goal]
  const pattern = (shortcut && shortcutPatterns[shortcut]) ?? task
  if (shortcut) reactions[id] = { name: lawName(shortcut), pattern, discovery: '', use: '' }
  examples[id] ??= [pattern]
}

export function illustrations(icon: (f: Formula) => HTMLCanvasElement) {
  function diagram(body: HTMLElement, keys: Diagram, named = false) {
    const row = element('div', null, 'example')
    for (const k of keys) {
      if (typeof k !== 'string') row.append(element('span', lawName(k.rule), 'relation'))
      else if (k === '+' || k === '↔' || k === '→' || k === 'or')
        row.append(element('span', k, 'relation'))
      else {
        const particle = icon(k)
        if (named && !/[XYZ]/.test(k)) {
          const sample = element('div', null, 'sample')
          sample.append(particle, element('span', particleName(k)))
          row.append(sample)
        } else row.append(particle)
      }
    }
    body.append(row)
  }
  return { diagram }
}

interface Guide extends ReturnType<typeof illustrations> {
  body: HTMLElement
  level: Level
  capacity: number
  build: boolean
  solved: boolean
}

export function renderGuide({ body, level, capacity, build, solved, diagram }: Guide) {
  if (level.lesson?.firstPart) {
    const key = solved ? 'lesson-complete' : build ? 'place-rho' : 'open-synth'
    body.append(storyMarkup(storyText(level.id, key)))
    return
  }
  const section = (key: string, text = storyText('guide', key)) => {
    const node = element('details')
    const title = storyText('guide', key + '-title')
    node.append(element('summary', title), storyMarkup(text))
    body.append(node)
    return node
  }
  function synthSections() {
    section('synth')
    section('change-draft')
    if (!level.workshop) section('save-draft')
  }
  if (level.control === 'synth') {
    synthSections()
    body.querySelector('details')!.open = true
    body.append($('musicCredit').content.cloneNode(true))
    return
  }

  if (level.restriction) body.append(element('p', level.restriction, 'restriction'))
  let task = body
  if (level.quest) {
    body.append(storyMarkup(level.quest))
    section('hint', storyText(level.id, 'hint'))
    task = section('walkthrough', storyText(level.id, 'walkthrough'))
  }
  const example = examples[level.id]
  const steps = typeof example === 'function' ? example(level.rules) : example
  for (const keys of steps ?? []) diagram(task, keys, true)
  if (build || level.workshop) synthSections()
  if (level.workshop) return

  section('accelerator', storyText('guide', capacity === 1 ? 'accelerator-solo' : 'accelerator'))
  section('inspection')
  section('boom')
  if (level.cloud) {
    section('virtual-tracks')
    section('return')
  }
  if (level.laws.size) section('singularity')
  if (!build) synthSections()
}
