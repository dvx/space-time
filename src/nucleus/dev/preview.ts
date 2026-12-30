import { parse } from '@logic/formula'
import { shortcuts } from '@logic/shortcuts'
import { lawName, storyText } from '../story'
import mockData from './mocks.txt?raw'
import type { Assignment, Chapter, Entry, Tool } from '../campaign/levels'
import type { Progress } from '../campaign/progress'

const params = import.meta.env.DEV ? new URLSearchParams(location.search) : null
export const unlockAll = params?.get('unlock') === 'all'

// Start mock runs by replaying any assumptions through the normal proof engine.
const mockBranches: Record<string, string[]> = { 'M.01': ['D'] }
export function preloadMock(entry: Entry, state: Progress) {
  if (!entry.id.startsWith('M.')) return
  const assumptions = mockBranches[entry.id] ?? []
  for (const key of assumptions) state.steps.push(['assume', key])
  state.staged = { [assumptions.length]: entry.givens }
}

interface Preview {
  id: string
  open: boolean
  chapter: Chapter
  tools: Tool[]
  drafts: string[]
  initial: string
  revealInitial?: boolean
}

// A preview selects experiments from the campaign, with its own route and
// starting equipment. Only the five preloaded mock runs live outside it.
export function selectPreview(
  chapters: Chapter[],
  basicTools: Tool[],
  readChapter: (prefix: string, title: string, text: string) => Chapter,
): Preview | null {
  const id = params?.get('preview')
  if (!id) return null
  const assignments = new Map(
    chapters
      .flatMap((c) => [...c.required, ...(c.practice ?? []), ...(c.challenges ?? [])])
      .map((spec) => [spec.id, spec]),
  )
  // The preview defines its own main route. Side experiments keep prerequisites
  // that the player can actually complete in this selection.
  function route(
    title: string,
    required: string[],
    practice: string[] = [],
    challenges: string[] = [],
  ): Chapter {
    const selected = new Set([...required, ...practice, ...challenges])
    function pick(key: string): Assignment {
      const spec = assignments.get(key)
      if (!spec) throw new Error('Unknown preview experiment ' + key)
      const requires = required.includes(key)
        ? undefined
        : spec.requires?.filter((id) => selected.has(id))
      return { ...spec, after: undefined, requires }
    }
    return {
      title,
      required: required.map(pick),
      practice: practice.map(pick),
      challenges: challenges.map(pick),
    }
  }

  if (id === 'symmetry') {
    const chapter = route(storyText('preview', id), ['7.01', '7.03'])
    const drafts = [
      'A <-> B',
      '~(A <-> B)',
      '(A & B) <-> (B & A)',
      '(A -> ~(B | C)) <-> (~A & (C -> B))',
    ].map(parse)
    return {
      id,
      open: false,
      chapter,
      tools: ['r', 'dn', 'adj', 's', 'mp'],
      drafts,
      initial: drafts[0],
    }
  }

  if (id === 'annihilation') {
    const chapter = route(lawName('id'), ['6.04', '6.05', '6.06'], ['6.02', '6.03'])
    const drafts = ['A -> B', '~A'].map(parse)
    return {
      id,
      open: true,
      chapter,
      tools: basicTools.filter((tool) => tool !== 'be' && tool !== 'cb'),
      drafts,
      initial: drafts[0],
    }
  }

  if (id === 'complex') {
    const chapter = route(storyText('preview', id), [
      '8.R1',
      '8.02',
      '5.12',
      '9.B3',
      '8.07',
      '8.10',
      '9.09',
      '7.08',
    ])
    const drafts = chapter.required.map(({ givens, goal }) => parse(givens?.[0] ?? goal))
    const index = chapter.required.findIndex((spec) => spec.id === params?.get('particle'))
    return {
      id,
      open: true,
      chapter,
      tools: basicTools,
      drafts,
      revealInitial: true,
      initial: drafts[index] ?? drafts[0],
    }
  }

  if (id === 'shortcuts') {
    const title = storyText('preview', id)
    const mocks = unlockAll ? readChapter('M', title, mockData).required : []
    for (const mock of mocks) assignments.set(mock.id, mock)
    const lineup = new Set(['5.B2', ...mocks.map((mock) => mock.id)])
    for (const spec of assignments.values()) if (spec.shortcut) lineup.add(spec.id)
    const chapter = route(title, [...lineup, '8.13', '8.B2'])
    const drafts = [chapter.required[0], ...mocks].flatMap(({ givens = [] }) => givens.map(parse))
    return { id, open: true, chapter, tools: basicTools, drafts, initial: drafts[0] }
  }

  if (id === 'stars') {
    const stars = (rows: Assignment[]) =>
      rows
        .filter((row) => row.unlock || row.teaches === 'singularity' || row.limit)
        .map((row) => row.id)
    const chapter = route(
      storyText('preview', id),
      stars(chapters.flatMap((c) => c.required)),
      stars(chapters.flatMap((c) => c.practice ?? [])),
      stars(chapters.flatMap((c) => c.challenges ?? [])),
    )
    const drafts = ['A & B', 'A -> B', '(A -> B) -> A', 'A | B', 'C & A'].map(parse)
    return {
      id,
      open: false,
      chapter,
      tools: [...basicTools, ...shortcuts],
      drafts,
      initial: drafts[0],
    }
  }
  return null
}
