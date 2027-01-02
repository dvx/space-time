import {
  basicTools,
  byId,
  experimentLaw,
  levels,
  preview,
  route,
  type Entry,
  type Level,
  type Tool,
} from './levels'
import { preloadMock, unlockAll } from '../dev/preview'
import type { Step } from '../scopes'
import type { Formula } from '@logic/formula'
import type { Rule } from '@logic/inference'
import { shortcuts } from '@logic/shortcuts'
import { theorems, type TheoremId } from '@logic/theorems'
import { restrictTools } from './restrictions'
import { isExperiment, workshop } from './tour'

// Revised experiments reuse IDs with different premises and targets.
const profile = preview ? 'spacetime.preview.' + preview.id : 'spacetime.campaign'
const saveName = profile + '.v5' + (unlockAll ? '.unlocked' : '')

export interface Progress {
  runs: number
  steps: Step[]
  solved: boolean
  staged?: Record<number, string[]>
  draft?: Formula
  model?: Formula
  dialogue?: string[]
  tipsOff?: boolean
}

export function fresh(entry?: Entry): Progress {
  const state: Progress = { runs: 0, steps: [], solved: false }
  if (preview && entry) preloadMock(entry, state)
  return state
}

interface Campaign {
  selected?: string
  location?: Entry['location']
  pendingChapter?: string
  states: Record<string, Progress>
  best: Record<string, number>
  reactions?: Partial<Record<Tool, boolean>>
  seen?: Record<string, boolean>
  chamberLit?: boolean
  models?: Formula[]
}

function load(): Campaign {
  try {
    const raw = localStorage.getItem(saveName)
    if (raw) {
      const data = JSON.parse(raw)
      if (data?.states && data.best) return data
    }
  } catch {
    // Storage may be unavailable.
  }
  if (preview) return { states: {}, best: {}, models: [...preview.drafts] }
  return { states: {}, best: {} }
}

export const campaign = load()
export const completed = (id: string) => campaign.best[id] != null

export function hasUnfinishedWork(id: string) {
  const attempt = campaign.states[id]
  if (!attempt || attempt.solved || attempt.runs === 0) return false
  // Starting particles and duplicates add no steps. The first saved step grows the inventory.
  if (!preview) return attempt.steps.length > 0

  // A preview can start with a track already open, so ignore setup and navigation.
  const initialSteps = fresh(byId.get(id)).steps.length
  return attempt.steps.some(
    ([kind], index) => index >= initialSteps && kind !== 'focus' && kind !== 'reopen',
  )
}

// Only taught tools can be learned early. Shortcuts and stars are completion rewards.
export function rememberTool(tool: Tool) {
  if (campaign.reactions?.[tool]) return
  if (!levels.some((level) => level.teaches === tool && !completed(level.id))) return
  campaign.reactions ??= {}
  campaign.reactions[tool] = true
  persist()
}

export function rememberEmptyRun(level: Level) {
  if (level.teaches === 'singularity') rememberTool(level.teaches)
}

export const discoveryEntries = levels
  .flatMap((level) => {
    const reward = experimentLaw(level)
    return reward ? [{ level, reward }] : []
  })
  .sort((a, b) => Number(!!a.level.unlock) - Number(!!b.level.unlock))
export type Discovery = (typeof discoveryEntries)[number]

export function discovered({ level, reward }: Discovery) {
  return completed(level.id) || (level.teaches === reward && !!campaign.reactions?.[reward])
}

export function pendingDiscovery(index: number) {
  const entry = discoveryEntries.find(({ level }) => level.index === index)
  if (entry && !discovered(entry)) return entry.level.id
}

// In the unrestricted picker, stay in the chosen chapter during a playthrough.
export function currentMain() {
  const chapter = unlockAll && campaign.selected ? byId.get(campaign.selected)?.chapter : undefined
  return route.find(
    (entry) => (chapter === undefined || entry.chapter === chapter) && !completed(entry.id),
  )
}

export function missing(entry: Entry) {
  if (unlockAll || preview?.open) return []
  return entry.requires.filter((id) => !completed(id))
}

export function resumeEntry() {
  const selected = campaign.selected && byId.get(campaign.selected)
  if (selected && hasUnfinishedWork(selected.id) && !missing(selected).length) return selected
  return currentMain()
}

export function nextAction(level?: Level) {
  const labs = { label: 'Labs', short: 'Labs', target: undefined }
  if (!level || level.replay || level.kind !== 'required') return labs
  const next = route[route.indexOf(levels[level.index]) + 1]
  if (!next || completed(next.id) || missing(next).length) return labs
  if (campaign.pendingChapter === next.id)
    return { label: 'Begin ' + next.chapterTitle, short: 'Next', target: next }
  return { label: level.lesson ? 'Next' : 'Next experiment', short: 'Next', target: next }
}

// Rebuild availability on each visit. An extracted reaction can precede
// completion. Stars and shortcuts always require a completed assignment.
export function prepareLevel(entry: Entry): Level {
  if (!entry.goal) throw new Error('Missing chamber target for ' + entry.id)
  const rules = new Set<Rule>()
  const laws = new Set<TheoremId>()
  let nested = false
  let singularity = false
  const enable = (tool: Tool) => {
    if (tool === 'nested') nested = true
    else if (tool === 'singularity') singularity = true
    else rules.add(tool)
  }
  preview?.tools.forEach(enable)
  for (const source of levels) {
    const done = unlockAll || completed(source.id)
    const tool = source.teaches
    if (tool && (done || source.id === entry.id || campaign.reactions?.[tool])) enable(tool)
    if (!done) continue
    if (source.shortcut) enable(source.shortcut)
    if (source.unlock) laws.add(source.unlock)
  }
  if (unlockAll) {
    // A single preview chapter may omit lessons for otherwise playable tools.
    basicTools.forEach(enable)
    shortcuts.forEach(enable)
    singularity = true
    for (const { id } of theorems) laws.add(id)
  }
  const experiment = isExperiment(entry)
  if (!singularity || !experiment) laws.clear()
  // Challenge limits apply even on replay and with the development unlock.
  restrictTools(entry.limit, rules, laws)
  const cloud = experiment && rules.has('cd')
  const replay = completed(entry.id)
  return {
    ...entry,
    replay,
    goal: entry.goal,
    workshop: workshop(entry.lesson),
    capacity: experiment && (unlockAll || replay) ? undefined : entry.capacity,
    rules,
    laws,
    cloud,
    nested: cloud && nested,
    virtuals: cloud || laws.size > 0,
    superposition: rules.has('add'),
  }
}

export function beginLevel(entry: Entry, state: Progress, restart: boolean) {
  campaign.selected = entry.id
  campaign.location = entry.location
  if (campaign.pendingChapter === entry.id) delete campaign.pendingChapter
  campaign.states[entry.id] = state
  if (restart && campaign.seen) {
    for (const key of Object.keys(campaign.seen))
      if (key.startsWith(entry.id + '-')) delete campaign.seen[key]
  }
  persist()
  return state
}

export function completeLevel(index: number) {
  const entry = levels[index]
  const { id } = entry
  const progress = campaign.states[id]
  const first = !completed(id)
  progress.solved = true
  delete progress.staged
  campaign.best[id] = Math.min(campaign.best[id] ?? Infinity, progress.runs)
  if (first && entry.kind === 'required') {
    const next = currentMain()
    if (next && next.chapter !== entry.chapter) campaign.pendingChapter = next.id
  }
  persist()
}

export function persist() {
  try {
    localStorage.setItem(saveName, JSON.stringify(campaign))
    return true
  } catch {
    // The current campaign remains playable in memory.
    return false
  }
}
