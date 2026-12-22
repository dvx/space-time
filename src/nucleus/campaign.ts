import { levels } from './levels'
import type { Step } from './scopes'
import type { Formula } from '@logic/formula'
import type { SpinProgress } from './spin/lessons'

// Lesson indices and the meaning of branch extractions changed.
const saveName = 'spacetime.matter.4'
export interface Progress {
  runs: number
  steps: Step[]
  solved: boolean
  model?: Formula
  spin?: SpinProgress
}
export const fresh = (): Progress => ({ runs: 0, steps: [], solved: false })

interface Campaign {
  index: number
  states: Record<number, Progress>
  best: Record<number, number>
  seen?: Record<string, boolean>
  chamberLit?: boolean
  models?: Formula[]
}

function load(): Campaign {
  try {
    const raw = localStorage.getItem(saveName)
    const saved: Campaign | null = raw && JSON.parse(raw)
    if (saved?.states && saved.best && levels[saved.index]) return saved
  } catch {
    // Storage may be unavailable.
  }
  return { index: 0, states: {}, best: {} }
}

export const campaign = load()
export const unlocks = new Set<string>()
levels.forEach((level, index) => {
  if (level.unlock && campaign.best[index] != null) unlocks.add(level.unlock)
})

export function completeLevel(index: number) {
  const progress = campaign.states[index]
  const { unlock } = levels[index]
  progress.solved = true
  campaign.best[index] = Math.min(campaign.best[index] ?? Infinity, progress.runs)
  if (unlock) unlocks.add(unlock)
  persist()
}

export function gate(i: number) {
  const requirement = levels[i].requires
  return requirement && !unlocks.has(requirement)
    ? levels.findIndex((l) => l.unlock === requirement)
    : null
}

export function persist() {
  try {
    localStorage.setItem(saveName, JSON.stringify(campaign))
  } catch {
    // The current campaign remains playable in memory.
  }
}
