import { parse, type Formula } from '@logic/formula'
import introduction from './chapter-0.txt?raw'
import experiments from './chapter-1.txt?raw'

export interface Level {
  chapter: number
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
  references: Formula[]
  seeds: Formula[]
  seed?: Formula
  intro: boolean
  virtuals: boolean
  show: boolean
  annihilation: boolean
}

// Each row is an exercise. A workshop can have several successive references.
// A later chapter can reuse a control after its introductory exercise.
export const levels: Level[] = []
const controls = new Set<string>()
for (const [chapter, source] of [introduction, experiments].entries()) {
  let section = '',
    number = 0
  for (const line of source.split(/\r?\n/).map((s) => s.trim())) {
    if (!line || line.startsWith('# Reference')) continue
    if (line.startsWith('#')) {
      section = line.slice(1).trim()
      continue
    }
    const [ref, title, inputs, target, unlock, requires, control = '', initial] = line
      .split(';')
      .map((s) => s.trim())
    const givens = inputs ? inputs.split(',').map(parse) : []
    const references = target.split('/').map(parse),
      goal = references[0]
    const seeds = initial ? initial.split('/').map(parse) : []
    const atoms = /[A-E]/.test(goal + givens.join('')) ? 'ABCDE' : 'PQRST'
    if (control) controls.add(control)
    const workshop = !!seeds.length || control === 'hypothesis'
    levels.push({
      chapter,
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
      workshop,
      references,
      seeds,
      intro: chapter === 0,
      virtuals: controls.has('virtual'),
      show: chapter === 1,
      annihilation: controls.has('annihilation'),
    })
  }
}
const bonus = levels.findIndex((l) => l.section === 'Optional challenges')
export const mainCount = bonus < 0 ? levels.length : bonus
