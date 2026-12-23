import { levels, mainCount } from './levels'
import type { Step } from './scopes'
import type { Formula } from '@logic/formula'

// Level IDs remain stable when an assignment moves. The previous campaign used array offsets.
const saveName = 'spacetime.chapter.0.v1'
export interface Progress {
  runs: number
  steps: Step[]
  solved: boolean
  model?: Formula
  drafted?: boolean
  recovered?: boolean
  inspectedBonds?: string[]
  dialogue?: string[]
  tipsOff?: boolean
}
export const fresh = (): Progress => ({ runs: 0, steps: [], solved: false })

interface Campaign {
  index: number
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
      const { selected, ...data } = JSON.parse(raw)
      const index = levels.findIndex((level) => level.id === selected)
      if (data.states && data.best) return { ...data, index: Math.max(index, 0) }
    }
    // Drafts are independent of assignments. Leave the old campaign intact.
    const old = JSON.parse(localStorage.getItem('spacetime.matter.5') || '{}')
    if (Array.isArray(old.models)) return { index: 0, states: {}, best: {}, models: old.models }
  } catch {
    // Storage may be unavailable.
  }
  return { index: 0, states: {}, best: {} }
}

export const campaign = load()

export const unlocks = new Set<string>()
levels.forEach((level) => {
  if (level.unlock && campaign.best[level.id] != null) unlocks.add(level.unlock)
})

export function completeLevel(index: number) {
  const { id, unlock } = levels[index]
  const progress = campaign.states[id]
  progress.solved = true
  campaign.best[id] = Math.min(campaign.best[id] ?? Infinity, progress.runs)
  if (unlock) unlocks.add(unlock)
  persist()
}

export function gate(i: number) {
  if (i >= mainCount) {
    const pending = levels.findIndex((level, j) => j < mainCount && campaign.best[level.id] == null)
    if (pending >= 0) return pending
  }
  const requirement = levels[i].requires
  return requirement && !unlocks.has(requirement)
    ? levels.findIndex((l) => l.unlock === requirement)
    : null
}

export function persist() {
  try {
    const { index, ...progress } = campaign
    localStorage.setItem(saveName, JSON.stringify({ ...progress, selected: levels[index].id }))
    return true
  } catch {
    // The current campaign remains playable in memory.
    return false
  }
}
