import { storyText } from '../story'
import type { Formula } from '@logic/formula'
import type { DetectorHit } from '@render/detector'
import type { Beat } from './dialogue'
import type { Level } from '../campaign/levels'
import { experimentId } from '../chamber/tracks'
import type { Outcome, EventRow, Material } from '../boom/boom'
import { nextExperimentId, type Frame, type Collection, type Experiment } from '../scopes'

export type LessonEvent =
  'enter' | 'resume' | 'inspect' | 'result' | 'stage' | 'boom' | 'move' | 'focus'
type Tip = (id: string, body: string | string[], again?: boolean) => boolean
interface Guidance {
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
  const cue = (key: string) => tip(key, storyText(level.id, key), again || event === 'move')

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

export function isNestedDelta(frame: Frame, tracks: Frame[]) {
  if (frame.kind !== 'cd' || frame.depth !== 2 || frame.assumption.f !== 'B') return false
  const outer = tracks[frame.parent]
  return outer.kind === 'cd' && outer.assumption.f === 'A'
}

export function materialHint(
  { id, control }: Level,
  { model }: Material,
  shape = false,
): string | null {
  if (!shape && (control === 'empty-chamber' || control === 'bring-home'))
    return storyText(id, !model ? 'cloud-empty' : model === 'B' ? 'cloud-filled' : 'cloud-mismatch')
  if (shape && control === 'singularity') {
    if (!model) return storyText(id, 'shape-empty')
    if (model === 'AB&') return storyText(id, 'shape-bond')
    return storyText(id, 'shape-mismatch')
  }
  return null
}

function explainReading({ proof, reading, level, tip, dialogue }: Guidance, event: LessonEvent) {
  if (!reading || (event !== 'boom' && event !== 'result')) return
  const { row, selection, outcomes } = reading
  const result = selection?.outcome
  const say = (key: string, values?: Record<string, string>) =>
    tip('reading', storyText(level.id, key, values), true)
  const frame = proof.current()

  switch (level.control) {
    case 'beam': {
      if (!outcomes.some((o) => o.key === 'A')) return say('boom-no-rho')
      if (result) {
        if (result.key === 'A') return say('boom-rho-selected')
        return say(result.key === 'A~~' ? 'boom-rho-two-selected' : 'boom-other-selected')
      }
      const intro = storyText(level.id, 'boom-intro')
      const inspect = storyText(level.id, 'boom-inspect')
      if (!tip('boom', [intro, inspect])) return say('boom-inspect')
      return
    }
    case 'combine': {
      if (!outcomes.some((o) => o.key === level.goal)) return say('boom-no-bond')
      if (result)
        return say(result.key === level.goal ? 'boom-bond-selected' : 'boom-other-selected')
      const index = reading.hit?.product
      const onTarget = index != null && outcomes[index].key === level.goal
      return dialogue(onTarget ? 'target_hovered' : 'bonds_ready')
    }
    case 'separation':
      if (!outcomes.some((o) => o.key === level.goal)) return say('boom-no-delta')
      if (!result) return say('boom-find-delta')
      return say(result.key === level.goal ? 'boom-delta-selected' : 'boom-other-selected')
    case 'transfer':
      if (row.mode === 'solo' && frame.samples.get(row.inputs[0])?.f === 'AB>')
        return say('boom-pion-alone')
      return
    case 'echo':
      if (frame.kind === 'cd' && result?.key === 'A' && outcomes.some((o) => o.key === level.goal))
        return say('boom-recirculation-selected')
      return
    case 'singularity':
      if (frame.kind !== 'normal' || row.mode !== 'empty') return
      if (!reading.laws?.active) return say('boom-find-singularity')
      if (!result) return say('singularity-open')
      if (!result.step) return say('singularity-star-selected')
      if (result.key === level.goal) return say('singularity-bond-ready')
      return say('singularity-mismatch')
    case 'empty-chamber':
      if (reading.laws?.active) return
      break
    default:
      return
  }

  if (frame.kind === 'normal') {
    if (row.mode !== 'empty') return say('boom-loaded-run')
    if (!result) return say('boom-find-cloud')
    if (!result.edit) return say('boom-other-selected')
    if (!result.key) return say('boom-cloud-selected')
    if (result.key === 'B') {
      dialogue('virtual_delta')
      return say('boom-delta-selected', { track: nextExperimentId(frame) })
    }
    return say('boom-wrong-draft')
  }
  if (frame.parent !== 0 || frame.assumption.f !== 'B') return
  const orbit = outcomes.find((o) => o.step?.[0] === 'return' && o.key === level.goal)
  if (orbit) {
    const destination = orbit.destination ?? ''
    if (!result) dialogue('wormhole_ready')
    if (result === orbit) dialogue('wormhole_selected')
    if (result === orbit) return say('return-selected', { destination })
    if (result) return say('return-other-selected', { destination })
    return say('return-available')
  }
  if (outcomes.some((o) => o.key === 'AB&')) {
    if (result?.key === 'AB&') return say('boom-bond-selected')
    return say('boom-find-bond')
  }
  return say('boom-no-bond')
}

function explainBranch(
  { level, actors, proof, inventory, tip, dialogue }: Guidance,
  event: LessonEvent,
) {
  const frame = proof.current()
  const rootCode = experimentId(proof.tracks[0])
  const say = (body: string) => tip('track-' + frame.id, body, true)
  const originalTrack = () =>
    say(storyText(level.id, 'return-to-original-track', { track: rootCode }))
  const loaded = actors.map((a) => a.key)

  if (level.control === 'singularity') {
    if (frame.kind === 'normal' && !loaded.length) return say(storyText(level.id, 'track-empty'))
    return
  }

  if (level.control === 'nested') {
    if (frame.kind === 'normal') {
      const first = frame.children.find((child) => !child.archived && child.assumption.f === 'A')
      if (first) return
      if (!loaded.length)
        return say(storyText(level.id, 'track-empty', { outer: nextExperimentId(frame) }))
    }
    if (frame.kind === 'cd' && frame.parent === 0 && frame.assumption.f === 'A') {
      const outer = experimentId(frame)
      const hasReturn = [...inventory.values()].some((p) => p.f === 'BC>')
      if (hasReturn) return say(storyText(level.id, 'track-return-outer', { outer }))
      const inner = frame.children.find((child) => !child.archived && child.assumption.f === 'B')
      if (!inner && !loaded.length)
        return say(
          storyText(level.id, 'track-open-inner', { outer, inner: nextExperimentId(frame) }),
        )
    }
    return
  }

  if (level.control !== 'empty-chamber') return

  if (frame.kind === 'normal') {
    const track = frame.children.find((child) => !child.archived && child.assumption.f === 'B')
    if (track) return say(storyText(level.id, 'track-resume-delta', { track: experimentId(track) }))
    if (loaded.length) return say(storyText(level.id, 'track-unload'))
    return say(storyText(level.id, 'track-empty'))
  }

  if (frame.parent !== 0 || frame.assumption.f !== 'B') return originalTrack()
  if ([...inventory.values()].some((p) => p.f === 'AB&')) {
    dialogue('bond_ready')
    if (loaded.length === 1 && loaded[0] === 'AB&')
      return say(storyText(level.id, 'track-bond-loaded'))
    return say(storyText(level.id, 'track-bond-available'))
  }
  if (loaded.includes('A') && loaded.includes('B'))
    return say(storyText(level.id, 'track-pair-loaded'))
  if (event === 'move' && !loaded.length) return say(storyText(level.id, 'track-enter'))
  return say(storyText(level.id, 'track-load-pair'))
}
