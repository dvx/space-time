import { parse } from '@logic/formula'
import { shortcuts } from '@logic/shortcuts'
import { lawName, storyText } from '../story'
import mockData from './mocks.txt?raw'
import type { Assignment, Chapter, Entry, Tool } from '../campaign/levels'
import type { Progress } from '../campaign/progress'

const params = import.meta.env.DEV ? new URLSearchParams(location.search) : null
export const unlockAll = params?.get('unlock') === 'all'
export const previewExperiment = params?.get('experiment')

// Busy solo opens on a branch. Replay its assumption through the proof
// engine before staging the samples, including when the player restarts.
export function preloadMock(entry: Entry, state: Progress) {
  if (!entry.id.startsWith('M.')) return
  const branch = entry.id === 'M.01'
  if (branch) state.steps.push(['assume', 'D'])
  state.staged = { [branch ? 1 : 0]: entry.givens }
}

interface Preview {
  id: string
  open: boolean
  chapter: Chapter
  tools: Tool[]
  drafts: string[]
  initial: string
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
  function pick(key: string, keepRequirements = false): Assignment {
    const spec = assignments.get(key)
    if (!spec) throw new Error('Unknown preview experiment ' + key)
    const { id, givens, goal, unlock, teaches, shortcut } = spec
    return {
      id,
      givens,
      goal,
      unlock,
      teaches,
      shortcut,
      control: 'preview',
      requires: keepRequirements ? spec.requires : undefined,
    }
  }

  if (id === 'symmetry') {
    const chapter: Chapter = {
      title: storyText('preview', id),
      required: [pick('7.01'), pick('7.03')],
    }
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
    const chapter: Chapter = {
      title: lawName('id'),
      required: [pick('6.04'), pick('6.05'), pick('6.06')],
      practice: [pick('6.02'), pick('6.03')],
    }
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
    const chapter: Chapter = {
      title: storyText('preview', id),
      required: [
        pick('5.R1'),
        pick('8.R1'),
        pick('8.02'),
        pick('7.B2'),
        pick('8.07'),
        pick('6.B1'),
        pick('9.09'),
        pick('7.08'),
      ],
    }
    const drafts = chapter.required.map(({ givens, goal }) => parse(givens?.[0] ?? goal))
    const index = chapter.required.findIndex((spec) => spec.id === params?.get('particle'))
    return {
      id,
      open: true,
      chapter,
      tools: basicTools,
      drafts,
      initial: drafts[index] ?? drafts[0],
    }
  }

  if (id === 'shortcuts') {
    const title = storyText('preview', id)
    const mocks = unlockAll ? readChapter('M', title, mockData).required : []
    const chapter: Chapter = {
      title,
      required: [
        pick('5.B2'),
        ...mocks,
        ...[...assignments.values()]
          .filter((a) => a.shortcut && a.id !== '5.B2')
          .map((a) => pick(a.id)),
        pick('8.13'),
        pick('8.B2'),
      ],
    }
    const drafts = [chapter.required[0], ...mocks].flatMap(({ givens = [] }) => givens.map(parse))
    return { id, open: true, chapter, tools: basicTools, drafts, initial: drafts[0] }
  }

  if (id === 'stars') {
    const chapter: Chapter = {
      title: storyText('preview', id),
      required: [
        pick('5.04'),
        pick('5.05'),
        pick('5.06'),
        pick('5.08'),
        pick('6.11'),
        pick('7.07'),
        pick('8.02'),
        pick('8.07'),
        pick('9.03'),
        pick('9.09'),
      ],
      challenges: [
        pick('5.12'),
        pick('5.B4'),
        pick('6.07b'),
        pick('6.09'),
        pick('6.13'),
        pick('8.10'),
        pick('6.B1'),
        pick('8.B5'),
        pick('9.10', true),
        pick('9.B3'),
      ],
    }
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
