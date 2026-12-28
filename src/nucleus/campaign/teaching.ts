import { storyText } from '../story'
import type { Formula } from '@logic/formula'
import type { DetectorHit } from '@render/detector'
import type { Beat } from '../ui/dialogue'
import type { Level } from './levels'
import { explainBranch, explainReading } from './experiment-lessons'
import type { Outcome, EventRow } from '../boom/boom'
import type { Collection, Experiment } from '../scopes'

export type LessonEvent =
  'enter' | 'resume' | 'inspect' | 'result' | 'stage' | 'boom' | 'move' | 'focus'
export type Tip = (id: string, body: string | string[], again?: boolean) => boolean
export interface Guidance {
  level: Level
  tip: Tip
  dialogue: (beat: Beat) => void
  inventory: Collection
  actors: { key: string }[]
  reading: {
    row: EventRow
    outcomes: Outcome[]
    hit: DetectorHit | null
    selection?: { outcome: Outcome }
    laws?: { active: boolean } | null
  } | null
  look: { item: { key: string }; source: string } | null
  proof: Experiment
}

export function explainWorkshop({ level, tip }: Guidance, f: Formula) {
  const key = f === level.goal ? 'bench-done' : f === level.seed ? 'bench-start' : 'bench-reset'
  tip('bench', storyText(level.id, key), true)
}

export function explainExperiment(context: Guidance, event: LessonEvent, again = false) {
  const { level, actors, reading, look, tip, dialogue } = context
  if (reading) return explainReading(context, event)
  if (look) return
  if (context.proof.current().kind !== 'normal') return explainBranch(context, event)
  const loaded = actors.map((a) => a.key)
  const cue = (key: string) =>
    tip(key, storyText(level.id, key), again || event === 'move')

  switch (level.control) {
    case 'beam':
      if (!loaded.length) return dialogue('sample_ready')
      return dialogue(loaded[0] === 'A' ? 'sample_loaded' : 'wrong_sample')
    case 'combine':
      if (!loaded.length) return dialogue('sample_ready')
      if (loaded.some((f) => f !== 'A' && f !== 'B') || loaded[0] === loaded[1])
        return dialogue('wrong_sample')
      return dialogue(loaded.length === 1 ? 'sample_loaded' : 'pair_loaded')
    case 'separation':
      if (!loaded.length || (loaded.length === 1 && loaded[0] === 'AB&')) return cue('separate')
      return cue('unload')
    default:
      if (level.virtuals) return explainBranch(context, event)
  }
}
