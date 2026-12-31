import { parse, type Formula } from '@logic/formula'
import type { Rule } from '@logic/inference'
import { isShortcut, type Shortcut } from '@logic/shortcuts'
import { dsvFormat } from 'd3-dsv'
import { theorems, type TheoremId } from '@logic/theorems'
import { hasStoryText, lawName, storyText } from '../story'
import { selectPreview } from '../dev/preview'
import { readLimit, restrictionText, type Limit } from './restrictions'
import { lessons, mapLessons, type Lesson } from './tour'

export type Kind = 'required' | 'practice' | 'challenge'
export type Tool = Rule | 'nested' | 'singularity'

export interface Assignment {
  id: string
  after?: string
  givens?: string[]
  goal: string
  lesson?: Lesson
  capacity?: 1 | 2
  limit?: Limit
  requires?: string[]
  teaches?: Tool
  shortcut?: Shortcut
  unlock?: TheoremId
}

export function experimentLaw({
  unlock,
  shortcut,
  teaches,
}: Pick<Assignment, 'unlock' | 'shortcut' | 'teaches'>) {
  const rule = teaches === 'nested' || teaches === 'singularity' ? undefined : teaches
  return unlock ?? shortcut ?? rule
}

export interface Chapter {
  title: string
  required: Assignment[]
  practice?: Assignment[]
  challenges?: Assignment[]
}

export interface Entry extends Omit<Assignment, 'goal'> {
  index: number
  location: 'quarters' | 'lab'
  kind: Kind
  chapter: number
  chapterTitle: string
  restriction?: string
  title: string
  quest: string
  requires: string[]
  givens: Formula[]
  goal?: Formula
}

// An assignment is static. The chamber receives a snapshot of what the
// player actually knows on this visit, including discoveries made on detours.
export interface Level extends Entry {
  goal: Formula
  replay: boolean
  workshop?: 'place' | 'save'
  rules: ReadonlySet<Rule>
  laws: ReadonlySet<TheoremId>
  superposition: boolean
  virtuals: boolean
  cloud: boolean
  nested: boolean
}

const files = import.meta.glob<string>('./chapter-*.txt', {
  query: '?raw',
  import: 'default',
  eager: true,
})
const rows = dsvFormat(';')
const list = (s: string) => s.split(',').map((item) => item.trim())
export const basicRules: Rule[] = [
  'r',
  'dn',
  'adj',
  's',
  'add',
  'mtp',
  'mp',
  'mt',
  'cd',
  'id',
  'be',
  'cb',
]
export const basicTools: Tool[] = [...basicRules, 'nested']
const tools: Tool[] = [...basicTools, 'singularity']

// Preserve IDs as strings and the author's row order within each section.
function readChapter(prefix: string, title: string, text: string): Chapter {
  const chapter: Required<Chapter> = { title, required: [], practice: [], challenges: [] }
  let section: 'required' | 'practice' | 'challenges' | undefined
  for (const row of rows.parseRows(text)) {
    const [id, inputs, goal, ...options] = row.map((cell) => cell.trim())
    if (!id) continue
    if (id.startsWith('#')) {
      if (id === '# Required') section = 'required'
      else if (id === '# Practice') section = 'practice'
      else if (id === '# Challenges') section = 'challenges'
      else if (section) throw new Error('Unknown section in chapter ' + prefix + ' · ' + id)
      continue
    }
    if (!section || goal === undefined || !id.startsWith(prefix + '.'))
      throw new Error('Invalid experiment in chapter ' + prefix + ' at ' + id)
    const spec: Assignment = { id, givens: inputs ? list(inputs) : [], goal }
    const seen = new Set<string>()
    for (const option of options) {
      const [key, value, extra] = option.split('=').map((s) => s.trim())
      const invalid = () => new Error('Invalid setting for ' + id + ' · ' + option)
      if (!value || extra !== undefined || seen.has(key)) throw invalid()
      seen.add(key)
      switch (key) {
        case 'after':
          if (section !== 'practice') throw invalid()
          spec.after = value
          break
        case 'requires':
          spec.requires = list(value)
          break
        case 'teaches': {
          const tool = tools.find((tool) => tool === value)
          if (!tool) throw invalid()
          spec.teaches = tool
          break
        }
        case 'star':
          spec.unlock = theorems.find((star) => star.id === value)?.id
          if (!spec.unlock) throw invalid()
          break
        case 'shortcut':
          if (!isShortcut(value)) throw invalid()
          spec.shortcut = value
          break
        case 'lesson':
          spec.lesson = lessons.find((lesson) => lesson === value)
          if (!spec.lesson || (value === 'map' && section !== 'required')) throw invalid()
          break
        case 'capacity':
          if (value !== '1' && value !== '2') throw invalid()
          spec.capacity = value === '1' ? 1 : 2
          break
        case 'only':
        case 'exclude':
          if (section !== 'challenges' || spec.limit) throw invalid()
          spec.limit = readLimit(key, list(value), basicRules)
          break
        default:
          throw invalid()
      }
    }
    if (spec.lesson === 'map' ? goal || inputs : !goal)
      throw new Error('Invalid samples or target for ' + id)
    chapter[section].push(spec)
  }
  if (!chapter.required.length) throw new Error('Missing required experiments in chapter ' + prefix)
  return chapter
}

const chapters = Object.keys(files)
  .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
  .map((path) => {
    const prefix = path.match(/chapter-(\d+)\.txt$/)?.[1]
    if (!prefix) throw new Error('Invalid chapter filename ' + path)
    return readChapter(prefix, storyText('chapter-' + prefix, 'title'), files[path])
  })

export const preview = import.meta.env.DEV ? selectPreview(chapters, basicTools, readChapter) : null
export const levels: Entry[] = []
export const byId = new Map<string, Entry>()
export const route: Entry[] = []
export const activeChapters = preview ? [preview.chapter] : chapters

function experimentTitle(spec: Assignment) {
  if (hasStoryText(spec.id, 'title')) return storyText(spec.id, 'title')
  const rule = experimentLaw(spec)
  // Capitalize words in the title without changing the reaction label in BOOM.
  if (rule) return lawName(rule).replace(/(^|\s)\p{Ll}/gu, (letter) => letter.toUpperCase())
  throw new Error('Missing experiment title for ' + spec.id)
}

for (const [chapter, group] of activeChapters.entries()) {
  const add = (spec: Assignment, kind: Kind, after?: string) => {
    if (byId.has(spec.id)) throw new Error('Duplicate experiment ' + spec.id)
    if (kind === 'required' && spec.requires?.length)
      throw new Error('Only side experiments can have extra prerequisites: ' + spec.id)
    const formula = (source: string) => {
      try {
        return parse(source)
      } catch (cause) {
        throw new Error('Invalid formula in ' + spec.id + ' · ' + source, { cause })
      }
    }
    const givens = (spec.givens ?? []).map(formula)
    const goal = spec.goal ? formula(spec.goal) : undefined
    const requires = new Set(spec.requires)
    if (after) requires.add(after)
    const entry: Entry = {
      ...spec,
      kind,
      index: levels.length,
      location: spec.lesson === 'map' ? 'quarters' : 'lab',
      chapter,
      chapterTitle: group.title,
      restriction: restrictionText(spec.id, spec.limit),
      requires: [...requires],
      title: experimentTitle(spec),
      quest: !preview && hasStoryText(spec.id, 'quest') ? storyText(spec.id, 'quest') : '',
      givens,
      goal,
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

export const orientation = mapLessons(route)
