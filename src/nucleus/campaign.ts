import { levels } from './levels'
import type { Step } from './scopes'
import type { Formula } from '@logic/formula'

const saveName = 'spacetime.training.1'
export interface Progress {
  runs: number
  steps: Step[]
  solved: boolean
  stage?: number
  model?: Formula
}
export const fresh = (): Progress => ({ runs: 0, steps: [], solved: false })

interface Campaign {
  version: number
  index: number
  states: Record<number, Progress>
  best: Record<number, number>
  seen?: Record<string, boolean>
  chamberLit?: boolean
  models?: Formula[]
}

// The first campaign had five lab exercises. Its sixth, Resonance,
// is the same experiment as Resonant transfer in the new sequence.
function migrate(saved: Campaign): Campaign {
  if (saved.version === 2) return saved
  const position = (i: number) => [0, 4, 1, 2, 3, 9][i] ?? i + 6
  const move = <T>(rows?: Record<string, T>): Record<string, T> =>
    Object.fromEntries(
      Object.entries(rows || {}).map(([k, v]) => [
        k.replace(/^\d+/, (digits) => String(position(Number(digits)))),
        v,
      ]),
    )
  return {
    ...saved,
    version: 2,
    index: position(saved.index),
    states: move(saved.states),
    best: move(saved.best),
    seen: move(saved.seen),
  }
}

function load(): Campaign {
  try {
    const raw = localStorage.getItem(saveName)
    const saved: Campaign | null = raw && JSON.parse(raw)
    if (saved?.states && saved.best && levels[saved.index]) return migrate(saved)
  } catch {
    // Storage may be unavailable, or an older save may be incomplete.
  }
  return { version: 2, index: 0, states: {}, best: {} }
}

export const campaign = load()
export const unlocks = new Set<string>()
export function gate(i: number) {
  const requirement = levels[i].requires
  return requirement && !unlocks.has(requirement)
    ? levels.findIndex((l) => l.unlock === requirement)
    : null
}

let retiredSave = false
export function persist() {
  try {
    localStorage.setItem(saveName, JSON.stringify(campaign))
    if (!retiredSave) {
      localStorage.removeItem('spacetime.chapter1.2')
      retiredSave = true
    }
  } catch {
    // The current campaign remains playable in memory.
  }
}
