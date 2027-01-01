import * as T from 'three'
import type { Lab } from '@game/reactions'
import type { ParticleRegion } from '@render/nucleus'
import type { DetectorHit, makeDetector } from '@render/detector'
import type { staticDepth } from '@render/depth'
import type { focusPass } from '@render/focus'
import type { shot } from '@render/orbits'
import type { installVessel } from '@render/vessel'
import type { zeroPoint } from '@render/zero-point'
import { Wheel } from '@ui/wheel'
import { zoomPlot } from '@ui/zoom-plot'

import type { EventRow, Material, Outcome } from './boom/boom'
import type { lawView } from './boom/law-view'
import type { Progress } from './campaign/progress'
import type { Entry, Level } from './campaign/levels'
import { isExperiment, usesTrack } from './campaign/tour'
import type { Placement, makeGuides } from './chamber/guides'
import { setChamberCamera, type Actor, type Inspection, type Point } from './chamber/inspection'
import type { makeTracks } from './chamber/tracks'
import type { makeVictory } from './chamber/victory'
import type { Collection, Experiment, Frame, Run, RunMode, Step, Change } from './scopes'
import type { SynthItem } from './synth/construction'
import type { Builder } from './synth/synth-panel'
import type { transfers } from './synth/transfers'
import { consoleLayout, type WorkbenchTextures } from './synth/workbench'
import type { ActiveCinematic } from './cinematic'
import { clock } from './ui/dial'
import { $ } from './ui/dom'
import { createPanels } from './ui/panels'
import type { makePalette } from './ui/palette'

export type GameView = 'chamber' | 'quarters' | 'synth' | 'experiments' | 'discoveries'

export interface Reading {
  det: ReturnType<typeof makeDetector>
  laws: ReturnType<typeof lawView> | null
  row: EventRow
  outcomes: Outcome[]
  selection?: { index: number; outcome: Outcome; hasDraft: boolean }
  returning?: { outcome: Outcome; progress: number; burn?: number; hold?: number }
  t: number
  running: boolean
  yaw: number
  pitch: number
  orbit: T.Quaternion
  hit: DetectorHit | null
  origin: Point | null
  first: boolean
}

export interface BeamFlight {
  row: Run
  started: number
  pan: number
  from: number
  motion: RunMode
  inputs: Placement[]
  impact: number
  trail?: ReturnType<typeof shot>
  flashed?: boolean
}

export type Flight = BeamFlight | { motion: 'empty'; started: number }

export type DragSource =
  | { type: 'drawer' }
  | { type: 'move'; obj: Actor; key: string }
  | { type: 'tile'; key: string; target: boolean }
  | { type: 'rotate'; hit?: DetectorHit | null; awaitEvent?: boolean }
  | { type: 'look'; inside: boolean; cloud: boolean; part?: ParticleRegion | null }
  | { type: 'build'; part: SynthItem }

export type Drag = DragSource &
  Point & {
    id: number
    moved: boolean
    holdTimer?: number
    holding?: boolean
    insideDrop?: boolean
    preview?: Map<{ key: string }, Placement>
  }

export interface SuspendedCloud {
  event: Reading
  index: number
  outcome: Outcome
  preview?: Outcome
  hasDraft: boolean
  inspection: Inspection
  material: Material
}

export interface BenchSlide {
  instrument: Builder
  opening: boolean
  progress: number
  keyProgress: number
  last: number
}

export const FLIGHT_DURATION = 1.5
export const DETECTOR_MARGIN = 46

export interface SessionHooks {
  invalidate(): void
  request(): void
  measure(): void
  controls(): void
  drawProof(change?: Change): void
  record(step: Step, origin?: Point): boolean
  finish(change?: Change): void
  selectLevel(i: number, restart?: boolean): void
  visitQuarters(): void
  mainMenu(): void
  openLetter(done: () => void): void
  bindTile(b: HTMLButtonElement, key: string, target: boolean): void
}

export function createSession(hooks: SessionHooks) {
  const canvas = $('chamber')
  const stage = $('stage')
  const extract = $('resultActions')
  const creator = $('creator')
  const panel = $('phasePanel')
  const rack = $('rack')
  const strip = $('palette')
  const benchUI = $('builder')

  const session = {
    canvas,
    stage,
    extract,
    creator,
    panel,
    panels: createPanels(),
    rack,
    strip,
    benchUI,
    plot: zoomPlot(panel),
    wheel: new Wheel(),
    time: clock(),

    view: 'chamber' as GameView,
    // Only assignments in the Lab have a prepared level. A visit home has neither.
    assignment: undefined as Entry | undefined,
    level: undefined as Level | undefined,
    lab: undefined as unknown as Lab,
    state: undefined as unknown as Progress,
    get index() {
      return session.assignment?.index ?? 0
    },
    proof: undefined as unknown as Experiment,
    inventory: new Map() as Collection,

    scene: undefined as unknown as T.Scene,
    camera: undefined as unknown as T.PerspectiveCamera,
    renderer: undefined as unknown as T.WebGLRenderer,
    vessel: undefined as unknown as Awaited<ReturnType<typeof installVessel>>,
    ignition: undefined as ReturnType<typeof zeroPoint> | undefined,
    cache: undefined as unknown as ReturnType<typeof staticDepth>,
    focus: undefined as unknown as ReturnType<typeof focusPass>,
    fx: undefined as unknown as WorkbenchTextures,
    lights: [] as T.PointLight[],
    fill: undefined as unknown as T.PointLight,
    cinematic: undefined as ActiveCinematic | undefined,
    tracks: undefined as unknown as ReturnType<typeof makeTracks>,
    victory: undefined as unknown as ReturnType<typeof makeVictory>,
    palette: undefined as unknown as ReturnType<typeof makePalette>,
    cues: undefined as unknown as ReturnType<typeof makeGuides>,
    transfer: undefined as unknown as ReturnType<typeof transfers>,

    w: 1,
    h: 1,
    az: 0,
    anchor: 0,
    layout: consoleLayout(1, 1),
    stageOrigin: { x: 0, y: 0 },
    mouse: { x: -1000, y: -1000 },

    ready: false,
    readyAfter: 0,
    softNow: false,
    dirty: true,
    needPick: false,
    last: 0,
    delivering: false,
    actors: [] as Actor[],
    settling: new Set<Actor>(),
    hover: null as Actor | null,
    hoveredTrack: undefined as Frame | undefined,
    drag: null as Drag | null,
    look: null as Inspection | null,
    play: null as Flight | null,
    reading: null as Reading | null,
    turn: null as { from: number; by: number; start: number } | null,
    build: null as Builder | null,
    slide: null as BenchSlide | null,
    suspended: null as SuspendedCloud | null,

    hooks,
    placeCamera() {
      setChamberCamera(session.camera, session.fill, session.az, session.look)
    },
    busy() {
      return (
        !!session.play ||
        !!session.reading?.running ||
        !!session.reading?.returning ||
        session.delivering ||
        !!session.victory?.active
      )
    },
    get panning(): boolean {
      return !!session.look?.pan
    },
    resolved() {
      return !!(session.look && !session.panning && session.look.goal > 0 && session.look.z > 0.6)
    },
    capacity() {
      return session.level?.capacity ?? 2
    },
    canAdd() {
      return (
        usesTrack(session.level) &&
        !session.state.solved &&
        session.actors.length < session.capacity()
      )
    },
    // Both Run and Space must wait for delivery before starting another flight.
    runMode(): Flight['motion'] | null {
      if (
        !session.ready ||
        session.view !== 'chamber' ||
        session.busy() ||
        session.build ||
        session.look ||
        session.reading ||
        session.drag ||
        session.state.solved ||
        !isExperiment(session.level)
      )
        return null
      if (session.actors.length === 0) return session.proof.canRunEmpty() ? 'empty' : null
      if (session.actors.length === 1) return 'solo'
      return session.actors.length === 2 ? 'collision' : null
    },
    objectivesMet() {
      if (!session.level) return false
      return session.level.lesson ? session.state.solved : session.proof.complete()
    },
    inLesson() {
      return !!session.level?.workshop && !!session.build
    },
  }

  return session
}

export type Session = ReturnType<typeof createSession>
