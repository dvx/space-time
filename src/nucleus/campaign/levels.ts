import { parse, type Formula } from '@logic/formula'
import introduction from './chapter-0.txt?raw'
import { storyText } from '../story'

export interface Level {
  id: string
  quest: string
  chapter: number
  chapterTitle: string
  superposition: boolean
  number: number
  section: string
  title: string
  givens: Formula[]
  goal: Formula
  unlock?: string
  requires?: string
  atoms: string
  control: string
  workshop: boolean
  seed?: Formula
  virtuals: boolean
  cloud: boolean
  annihilation: boolean
  /** Synth binary forms unlocked by this point in the campaign (subset of '&>|'). */
  forms: string
  /** Whether the Invert ring (~) is unlocked in the Synth drawer. */
  invert: boolean
}

export function isExperiment(level: Level) {
  return !level.workshop
}

// Later exercises inherit the controls introduced in earlier chapters.
export const levels: Level[] = []
const controls = new Set<string>()
let chapterTitle = '',
  section = '',
  number = 0
for (const line of introduction.split(/\r?\n/).map((s) => s.trim())) {
  if (!line || line.startsWith('# ID')) continue
  if (line.startsWith('## ')) {
    chapterTitle = line.slice(3)
    section = ''
    number = 0
    continue
  }
  if (line.startsWith('#')) {
    section = line.slice(1).trim()
    continue
  }
  const [id, inputs, target, unlock, requires, control, initial, overrides = ''] = line
    .split(';')
    .map((s) => s.trim())
  const givens = inputs ? inputs.split(',').map(parse) : []
  const goal = parse(target)
  const atoms = /[A-E]/.test(goal + givens.join('')) ? 'ABCDE' : 'PQRST'
  if (control) controls.add(control)
  // Overrides apply to this experiment only. The next one inherits campaign controls.
  const features = overrides.split(',').map((s) => s.trim())
  const enabled = (name: string, inherited: boolean) =>
    features.includes('+' + name) || (inherited && !features.includes('-' + name))
  const virtuals = enabled('empty-chamber', controls.has('empty-chamber'))
  const forms =
    (controls.has('build-resonance') ? '>' : '') +
    (controls.has('combine') ? '&' : '') +
    (controls.has('addition') ? '|' : '')
  levels.push({
    id,
    quest: storyText(id, 'quest'),
    chapter: Number(id.split('.')[0]),
    chapterTitle,
    superposition: controls.has('addition'),
    number: ++number,
    section,
    title: storyText(id, 'title'),
    givens,
    goal,
    unlock,
    requires,
    atoms,
    control,
    workshop: control.startsWith('build-'),
    seed: initial ? parse(initial) : undefined,
    virtuals,
    cloud: virtuals && enabled('cloud', true),
    annihilation: controls.has('annihilation'),
    forms,
    invert: controls.has('inversion') || controls.has('annihilation'),
  })
}
const bonus = levels.findIndex((l) => l.section === 'Optional challenges')
export const mainCount = bonus < 0 ? levels.length : bonus

export function nextLabel(index: number) {
  if (index >= mainCount - 1) return 'Experiments'
  const level = levels[index]
  const next = levels[index + 1]
  if (next.chapter !== level.chapter) return 'Begin Chapter ' + next.chapter
  return isExperiment(level) ? 'Next experiment' : 'Next'
}
