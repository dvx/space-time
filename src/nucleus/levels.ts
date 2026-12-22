import { parse, type Formula } from '@logic/formula'
import introduction from './chapter-0.txt?raw'
import experiments from './chapter-1.txt?raw'

export interface Level {
  chapter: number
  chapterTitle: string
  analysis: boolean
  superposition: boolean
  number: number
  section: string
  ref: string
  title: string
  givens: Formula[]
  goal: Formula
  unlock?: string
  requires?: string
  atoms: string
  control: string
  workshop: boolean
  seed?: Formula
  intro: boolean
  virtuals: boolean
  annihilation: boolean
}

export function isExperiment(level: Level) {
  return !level.workshop && !level.analysis
}

// Later exercises inherit the controls introduced in earlier chapters.
export const levels: Level[] = []
const controls = new Set<string>()
let chapter = 0,
  chapterTitle = '',
  section = '',
  number = 0
for (const source of [introduction, experiments]) {
  for (const line of source.split(/\r?\n/).map((s) => s.trim())) {
    if (!line || line.startsWith('# Reference')) continue
    if (line.startsWith('## ')) {
      chapter++
      chapterTitle = line.slice(3)
      section = ''
      number = 0
      continue
    }
    if (line.startsWith('#')) {
      section = line.slice(1).trim()
      continue
    }
    const [ref, title, inputs, target, unlock, requires, control = '', initial] = line
      .split(';')
      .map((s) => s.trim())
    const givens = inputs ? inputs.split(',').map(parse) : []
    const goal = parse(target)
    const atoms = /[A-E]/.test(goal + givens.join('')) ? 'ABCDE' : 'PQRST'
    if (control) controls.add(control)
    levels.push({
      chapter,
      chapterTitle,
      analysis: control.startsWith('spin-') || control.startsWith('meta-'),
      superposition: controls.has('addition'),
      number: ++number,
      section,
      ref,
      title,
      givens,
      goal,
      unlock,
      requires,
      atoms,
      control,
      workshop: control.startsWith('build-'),
      seed: initial ? parse(initial) : undefined,
      intro: !controls.has('virtual'),
      virtuals: controls.has('virtual'),
      annihilation: controls.has('annihilation'),
    })
  }
}
const bonus = levels.findIndex((l) => l.section === 'Optional challenges')
export const mainCount = bonus < 0 ? levels.length : bonus
