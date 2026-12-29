import { parse, type Formula } from '@logic/formula'
import type { Rule } from '@logic/inference'
import { shortcutRewards } from '@logic/shortcuts'
import type { TheoremId } from '@logic/theorems'
import { storyText } from '../story'
import { chapters } from './chapters'
import { restrictionText } from './restrictions'

export type Kind = 'required' | 'practice' | 'challenge'
export type Tool = Rule | 'nested' | 'singularity'

interface Lesson {
  capacity?: 1 | 2
  previewDoubleNegation?: boolean
  firstPart?: Formula
  assumption?: Formula
  shape?: Formula
  completion?: 'place' | 'save'
  shelf?: string
  forms?: string
  invert?: boolean
}

export interface Assignment {
  id: string
  previewTitle?: string
  givens?: string[]
  goal: string
  control: string
  seed?: string
  lesson?: Lesson
  requires?: string[]
  teaches?: Tool[]
  awards?: Tool[]
  unlock?: TheoremId
}

export interface Chapter {
  title: string
  required: [Assignment, ...Assignment[]]
  practice?: (Assignment & { after?: string })[]
  challenges?: Assignment[]
}

export interface Entry extends Assignment {
  index: number
  kind: Kind
  chapter: number
  chapterTitle: string
  restriction?: string
  title: string
  quest: string
  requires: string[]
  givens: Formula[]
  goal: Formula
  workshop: boolean
  atoms: string
}

// An assignment is static. The chamber receives a snapshot of what the
// player actually knows on this visit, including discoveries made on detours.
export interface Level extends Entry {
  rules: ReadonlySet<Rule>
  laws: ReadonlySet<TheoremId>
  previewDoubleNegation: boolean
  superposition: boolean
  virtuals: boolean
  cloud: boolean
  nested: boolean
  forms: string
  invert: boolean
}

export function isExperiment(level: Entry) {
  return !level.workshop
}

export const levels: Entry[] = []
export const byId = new Map<string, Entry>()
export const route: Entry[] = []

for (const [chapter, group] of chapters.entries()) {
  const add = (spec: Assignment, kind: Kind, after?: string) => {
    if (byId.has(spec.id)) throw new Error('Duplicate experiment ' + spec.id)
    if (kind === 'required' && spec.requires?.length)
      throw new Error('Only side experiments can have extra prerequisites: ' + spec.id)
    const givens = (spec.givens ?? []).map(parse)
    const goal = parse(spec.goal)
    const requires = new Set(spec.requires)
    if (after) requires.add(after)
    const reward = shortcutRewards.get(spec.id)
    const entry: Entry = {
      ...spec,
      awards: reward ? [...(spec.awards ?? []), reward] : spec.awards,
      kind,
      index: levels.length,
      chapter,
      chapterTitle: group.title,
      restriction: restrictionText(spec.id),
      requires: [...requires],
      title: spec.previewTitle ?? storyText(spec.id, 'title'),
      quest: spec.previewTitle ? '' : storyText(spec.id, 'quest'),
      seed: spec.seed && parse(spec.seed),
      givens,
      goal,
      atoms: /[A-E]/.test(goal + givens.join('')) ? 'ABCDE' : 'PQRST',
      workshop: !!spec.lesson?.completion,
    }
    levels.push(entry)
    byId.set(entry.id, entry)
    return entry
  }
  for (const spec of group.required) route.push(add(spec, 'required', route.at(-1)?.id))
  const end = group.required.at(-1)!.id
  for (const spec of group.practice ?? []) {
    if (spec.after && !group.required.some((entry) => entry.id === spec.after))
      throw new Error('Practice must open after a required experiment in its chapter: ' + spec.id)
    add(spec, 'practice', spec.after ?? end)
  }
  for (const spec of group.challenges ?? []) add(spec, 'challenge', end)
}

for (const level of levels)
  for (const id of level.requires)
    if (!byId.has(id)) throw new Error('Unknown prerequisite ' + id + ' for ' + level.id)
