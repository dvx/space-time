import type { Formula } from '@logic/formula'
import type { Entry, Level } from './levels'
import type { Progress } from './progress'

// Each lesson ends with one player action. Only ordinary experiments run the beam.
export const lessons = ['map', 'place', 'unload', 'save'] as const
export type Lesson = (typeof lessons)[number]

export function isExperiment(entry: Entry | undefined) {
  return !!entry && !entry.lesson
}

export function workshop(lesson?: Lesson) {
  return lesson === 'place' || lesson === 'save' ? lesson : undefined
}

export function usesTrack(level: Level | undefined) {
  return !!level && !level.workshop
}

export function completesLesson(
  level: Level | undefined,
  action: Exclude<Lesson, 'map'>,
  sample: Formula,
) {
  return level?.lesson === action && level.goal === sample
}

// Entering the next required assignment finishes a map lesson. Link the two
// once so the picker and progression always agree on the one open destination.
export function mapLessons(route: Entry[]) {
  const links = route.flatMap((from, index) => {
    if (from.lesson !== 'map') return []
    const to = route[index + 1]
    if (!to) throw new Error('Missing destination for ' + from.id)
    return [{ from, to }]
  })
  return {
    destination: (entry?: Entry) => links.find(({ from }) => from === entry)?.to,
    pending(entry: Entry, states: Record<string, Progress>) {
      const origin = links.find(({ to }) => to === entry)?.from
      if (origin && states[origin.id]?.solved === false) return origin
    },
  }
}
