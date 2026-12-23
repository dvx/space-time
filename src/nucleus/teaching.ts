import type { Formula } from '@logic/formula'
import type { Progress } from './campaign'
import type { Level } from './levels'
import { explainBranch, explainReading } from './experiment-lessons'
import type { Outcome, EventRow } from './boom'
import type { Collection, Experiment } from './scopes'

export type LessonEvent =
  'enter' | 'resume' | 'inspect' | 'result' | 'stage' | 'boom' | 'move' | 'focus'
export type Tip = (
  id: string,
  side: string,
  title: string,
  body: string | string[],
  again?: boolean,
) => boolean
export interface Guidance {
  level: Level
  state: Progress
  tip: Tip
  inventory: Collection
  actors: { key: string }[]
  reading: {
    row: EventRow
    outcomes: Outcome[]
    selection?: { outcome: Outcome }
    laws?: { active: boolean } | null
  } | null
  look: { item: { key: string }; source: string } | null
  proof: Experiment
}

export function explainWorkshop({ level, tip }: Guidance, f: Formula) {
  const text =
    f === level.goal
      ? 'Rho is the nucleus. Delta is the satellite in orbit around it.'
      : f === level.seed
        ? 'Drag Delta onto Rho. Choose **Resonance**.'
        : 'Choose **Undo** to try the last step again, or **Reset** to start with Rho.'
  tip('bench', 'editor', level.title, text, true)
}

export function explainExperiment(context: Guidance, event: LessonEvent, again = false) {
  const { level, state, actors, reading, look, tip } = context
  if (reading) return explainReading(context, event)
  if (look) return
  if (level.virtuals) return explainBranch(context, event)
  const loaded = actors.map((a) => a.key)
  const cue = (id: string, body: string, side = 'palette') =>
    tip(id, side, level.title, body, again || event === 'move')

  switch (level.control) {
    case 'beam':
      if (state.recovered && !state.drafted)
        return cue('synth', 'Rho is back. Open **Synth**.', 'modes')
      if (loaded.length)
        return loaded[0] === 'A'
          ? cue('run', 'Press **Run**.', 'modes')
          : cue('unload', 'Drag this particle off the track.')
      if (!state.drafted) return cue('synth', 'Open **Synth**.', 'modes')
      return cue('load', 'Drag **Rho** onto the dotted track.')
    case 'combine':
      if (!loaded.length) return
      if (loaded.some((f) => f !== 'A' && f !== 'B') || loaded[0] === loaded[1])
        return cue('pair', 'Load one Rho and one Delta. Drag any extra sample off the track.')
      if (loaded.length === 1) return cue('second', 'Drag the other sample onto the same track.')
      return cue('collide', 'Press **Run** to collide them.', 'modes')
    case 'separation':
      if (!loaded.length) return cue('separate', 'Run the Bond alone.')
      if (loaded.length === 1 && loaded[0] === 'AB&') return cue('run', 'Press **Run**.', 'modes')
      return cue('separate', 'Leave only the Rho–Delta Bond on the track.')
  }
}
