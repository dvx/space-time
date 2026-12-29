import { byId, levels, route, type Entry, type Level, type Tool } from './levels'
import { allPreviews, preview, previewTools, unlockAll } from './preview'
import type { Step } from '../scopes'
import type { Formula } from '@logic/formula'
import type { Rule } from '@logic/inference'
import { shortcutRewards } from '@logic/shortcuts'
import { theorems, type TheoremId } from '@logic/theorems'
import { restrictTools } from './restrictions'

// Unrestricted runs can include steps that a normal save cannot replay.
const profile = preview ? 'spacetime.preview.' + preview.id : 'spacetime.campaign.v1'
const saveName = unlockAll ? profile + '.unlocked' : profile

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
  // The mock runs open ready to launch. Replay the branch through the same
  // proof engine as an assumption made in the chamber.
  if (entry?.control === 'preview' && entry.id.startsWith('M.')) {
    const branch = entry.id === 'M.01'
    if (branch) state.steps.push(['assume', 'D'])
    state.staged = { [branch ? 1 : 0]: entry.givens }
  }
  return state
}

interface Campaign {
  selected?: string
  pendingChapter?: string
  states: Record<string, Progress>
  best: Record<string, number>
  reactions?: Record<string, boolean>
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
  if (allPreviews.length)
    return { states: {}, best: {}, models: allPreviews.flatMap(({ drafts }) => drafts) }
  return { states: {}, best: {} }
}

export const campaign = load()
export const completed = (id: string) => campaign.best[id] != null

// In the unrestricted picker, stay in the chosen chapter until the player
// finishes it. Otherwise a jump to a preview would send them back to 0.01.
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
  if (selected && campaign.states[selected.id]?.solved === false && !missing(selected).length)
    return selected
  return currentMain()
}

export function nextLabel(index: number) {
  const next = currentMain()
  if (!next) return 'Experiments'
  const entry = levels[index]
  if (entry.kind !== 'required' || route.indexOf(entry) + 1 !== route.indexOf(next))
    return 'Return to campaign'
  if (campaign.pendingChapter === next.id) return 'Begin ' + next.chapterTitle
  return entry.workshop ? 'Next' : 'Next experiment'
}

// Rebuild availability on each visit. An extracted reaction can precede
// completion. Stars and shortcuts always require a completed assignment.
export function prepareLevel(entry: Entry): Level {
  const rules = new Set<Rule>()
  const laws = new Set<TheoremId>()
  let nested = false
  let singularity = false
  const enable = (tool: Tool) => {
    if (tool === 'nested') nested = true
    else if (tool === 'singularity') singularity = true
    else rules.add(tool)
  }
  for (const source of levels) {
    const done = unlockAll || completed(source.id)
    for (const tool of source.teaches ?? []) {
      if (done || source.id === entry.id || campaign.reactions?.[tool]) enable(tool)
    }
    if (!done) continue
    source.awards?.forEach(enable)
    if (source.unlock) laws.add(source.unlock)
  }
  if (unlockAll) {
    // A single preview chapter may omit lessons for otherwise playable tools.
    previewTools.forEach(enable)
    for (const rule of shortcutRewards.values()) enable(rule)
    singularity = true
    for (const { id } of theorems) laws.add(id)
  }
  if (!singularity || entry.workshop) laws.clear()
  // Challenge limits apply even on replay and with the development unlock.
  restrictTools(entry.id, rules, laws)
  const cloud = !entry.workshop && rules.has('cd')
  const lesson = entry.lesson && { ...entry.lesson }
  if (lesson && (unlockAll || completed(entry.id))) {
    delete lesson.assumption
    delete lesson.shape
    delete lesson.capacity
  }
  return {
    ...entry,
    lesson,
    rules,
    laws,
    cloud,
    nested: cloud && nested,
    virtuals: cloud || laws.size > 0,
    superposition: rules.has('add'),
    previewDoubleNegation: !!lesson?.previewDoubleNegation && !rules.has('dn'),
    forms: '>&|=',
    invert: true,
  }
}

export function beginLevel(entry: Entry, state: Progress, restart: boolean) {
  campaign.selected = entry.id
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
