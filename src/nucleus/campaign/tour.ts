import type { Formula } from '@logic/formula'
import type { Entry, Level } from './levels'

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
