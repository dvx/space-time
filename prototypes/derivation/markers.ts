import type { DerivationFrame, DerivationEvent } from './timeline'

interface Marker {
  key: string
  title: string
  f?: string | null
  id?: string | null
  color?: string
  cap?: string
  text?: string
}
export type TrackMarker = Marker &
  (
    | { type: 'command'; act: () => void }
    | { type: 'goal'; fr: DerivationFrame }
    | { type: 'slot'; id: string; slot: number }
    | { type: 'event'; fr: DerivationFrame; e: DerivationEvent }
    | { type: 'sample' }
  )
export type ProjectedMarker = TrackMarker & { x: number; y: number; size: number; width?: number }
export interface Drag {
  pid: number
  x: number
  y: number
  start: number
  kind: 'carry' | 'press' | 'pan' | 'split'
  it?: ProjectedMarker
  over?: number
  cx?: number
  cy?: number
}
