import { parse, type Formula } from '@logic/formula'
import introduction from './chapter-0.txt?raw'
import { tutorialText } from '../tutorial'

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
  const [id, inputs, target, unlock, requires, control, initial] = line
    .split(';')
    .map((s) => s.trim())
  const givens = inputs ? inputs.split(',').map(parse) : []
  // The navigation lesson ends on the original track without producing a particle.
  const goal = control === 'orientation' ? '' : parse(target)
  const atoms = /[A-E]/.test(goal + givens.join('')) ? 'ABCDE' : 'PQRST'
  if (control) controls.add(control)
  const forms =
    (controls.has('build-resonance') ? '>' : '') +
    (controls.has('combine') ? '&' : '') +
    (controls.has('addition') ? '|' : '')
  levels.push({
    id,
    quest: tutorialText(id, 'quest'),
    chapter: Number(id.split('.')[0]),
    chapterTitle,
    superposition: controls.has('addition'),
    number: ++number,
    section,
    title: tutorialText(id, 'title'),
    givens,
    goal,
    unlock,
    requires,
    atoms,
    control,
    workshop: control.startsWith('build-'),
    seed: initial ? parse(initial) : undefined,
    virtuals: controls.has('orientation'),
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
