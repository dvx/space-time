import { experimentId } from '../chamber/tracks'
import { tutorialText } from '../tutorial'
import type { Guidance, LessonEvent } from './teaching'
import type { Material } from '../boom/boom'

export function materialHint(lessonId: string, { model }: Material, shape = false) {
  if (!shape && (lessonId === '0.09' || lessonId === '0.10'))
    return tutorialText('0.09', !model ? 'cloud-empty' : model === 'B' ? 'cloud-filled' : 'cloud-mismatch')
  if (shape && lessonId === '0.15') {
    if (!model) return tutorialText(lessonId, 'shape-empty')
    if (model === 'A') return tutorialText(lessonId, 'shape-rho')
    if (model === 'AB&') return tutorialText(lessonId, 'shape-bond')
    return tutorialText(lessonId, 'shape-mismatch')
  }
  if (shape) return tutorialText('common', model ? 'shape-filled' : 'shape-empty')
  return tutorialText('common', model ? 'cloud-filled' : 'cloud-empty')
}

export function explainReading({ proof, reading, level, tip, dialogue }: Guidance, event: LessonEvent) {
  if (!reading || (event !== 'boom' && event !== 'result')) return
  const { row, selection, outcomes } = reading
  const result = selection?.outcome
  const say = (key: string, values?: Record<string, string>) =>
    tip('reading', tutorialText(level.id, key, values), true)
  const frame = proof.current()

  switch (level.control) {
    case 'beam': {
      if (!outcomes.some((o) => o.key === 'A')) return say('boom-no-rho')
      if (result) {
        if (result.key === 'A') return say('boom-rho-selected')
        return say(result.key === 'A~~' ? 'boom-rho-two-selected' : 'boom-other-selected')
      }
      const intro = tutorialText(level.id, 'boom-intro')
      const inspect = tutorialText(level.id, 'boom-inspect')
      if (!tip('boom', [intro, inspect])) return say('boom-inspect')
      return
    }
    case 'combine': {
      if (!outcomes.some((o) => o.key === level.goal)) return say('boom-no-bond')
      if (result) return say(result.key === level.goal ? 'boom-bond-selected' : 'boom-other-selected')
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
    case 'orientation':
    case 'control': {
      if (reading.laws?.active) return
      if (row.mode === 'empty') {
        const cloud = (key: string) => tip('reading', tutorialText('0.09', key), true)
        if (!result) return cloud('boom-find-cloud')
        if (!result.edit) return cloud('boom-other-selected')
        if (!result.key) return cloud('boom-cloud-selected')
        return cloud(result.key === 'B' ? 'boom-delta-selected' : 'boom-wrong-draft')
      }
      if (level.control === 'orientation') return say('boom-loaded-run')
      const desired = row.mode === 'solo' && !frame.assumption ? 'B' : 'C'
      const name = desired === 'B' ? 'delta' : 'sigma'
      if (!outcomes.some((o) => o.key === desired)) return say('boom-no-' + name)
      if (!result) return say('boom-find-' + name)
      return say(result.key === desired ? 'boom-keep-' + name : 'boom-other-selected')
    }
    case 'echo':
      if (frame.kind === 'cd' && result?.key === 'A' && outcomes.some((o) => o.key === level.goal))
        return say('boom-recirculation-selected')
      return
    case 'same-shape':
      if (frame.kind !== 'normal' || row.mode !== 'empty') return
      if (!reading.laws?.active) {
        if (!result) return say('boom-find-singularity')
        // Opening a second virtual experiment is also a valid solution.
        if (result.key === 'AB&') return say('boom-bond-selected')
        return
      }
      if (!result) return say('singularity-open')
      if (!result.step) return say('singularity-star-selected')
      if (result.key === level.goal) return say('singularity-bond-ready')
      return say('singularity-mismatch')
    case 'virtual':
      if (reading.laws?.active) return
      break
    default:
      return
  }

  if (frame.kind === 'normal') {
    if (row.mode !== 'empty') return say('boom-loaded-run')
    if (!result) return say('boom-find-delta')
    if (result.key === 'B') return say('boom-delta-selected')
    return say('boom-other-selected')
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

export function explainBranch(
  { level, actors, proof, inventory, tip, dialogue }: Guidance,
  event: LessonEvent,
) {
  const frame = proof.current()
  const say = (body: string) => tip('track-' + frame.id, body, true)
  const originalTrack = () =>
    say(tutorialText('common', 'return-to-original-track', { track: experimentId(0) }))
  const loaded = actors.map((a) => a.key)

  if (level.control === 'orientation') {
    const visits = proof.visits()
    if (!visits) return say(tutorialText(level.id, 'track-empty'))
    if (visits === 1) dialogue('track_opened')
    const key = visits === 1 ? 'track-home' : visits === 2 ? 'track-resume-delta' : 'track-finish'
    return say(tutorialText(level.id, key, { track: experimentId(visits === 2 ? 1 : 0) }))
  }
  if (level.control === 'control') {
    const delta = proof.tracks[0].children.find((child) => child.assumption.f === 'B')
    const virtualSigma = delta && [...delta.samples.values()].some(
      (p) => p.f === 'C' && p.deps.some((dep) => dep.track === delta.id),
    )
    const guide = (key: string) => say(tutorialText(level.id, key))
    const pair = loaded.includes('B') && loaded.includes('BC>')
    if (frame.assumption) {
      if (frame !== delta) return originalTrack()
      if (!virtualSigma) return guide(pair ? 'run' : 'track-virtual')
      dialogue('virtual_sigma')
      return say(tutorialText(level.id, 'track-home', { track: experimentId(0) }))
    }
    if (virtualSigma) dialogue('original_resumed')
    if (inventory.has('B')) return guide(pair ? 'run' : 'track-repeat')
    if (virtualSigma || loaded.includes('AB&'))
      return guide(loaded.length === 1 && loaded[0] === 'AB&' ? 'run' : 'track-separate')
    if (delta)
      return say(tutorialText('0.09', 'track-resume-delta', { track: experimentId(delta.id) }))
    return say(tutorialText('0.09', loaded.length ? 'track-unload' : 'track-empty'))
  }

  if (level.control === 'same-shape') {
    if (frame.kind === 'normal' && !loaded.length)
      return say(tutorialText(level.id, 'track-empty'))
    if (frame.kind === 'cd' && frame.parent === 0 && frame.assumption.f === 'AB&')
      return say(tutorialText(level.id, 'track-virtual-bond'))
    if (frame.kind !== 'normal') return originalTrack()
    return
  }
  if (level.control !== 'virtual') return

  if (frame.kind === 'normal') {
    const track = frame.children.find((child) => !child.archived && child.assumption.f === 'B')
    if (track)
      return say(tutorialText(level.id, 'track-resume-delta', { track: experimentId(track.id) }))
    if (loaded.length) return say(tutorialText(level.id, 'track-unload'))
    return say(tutorialText(level.id, 'track-empty'))
  }

  if (frame.parent !== 0 || frame.assumption.f !== 'B') return originalTrack()
  if ([...inventory.values()].some((p) => p.f === 'AB&')) {
    dialogue('bond_ready')
    if (loaded.length === 1 && loaded[0] === 'AB&')
      return say(tutorialText(level.id, 'track-bond-loaded'))
    return say(tutorialText(level.id, 'track-bond-available'))
  }
  if (loaded.includes('A') && loaded.includes('B'))
    return say(tutorialText(level.id, 'track-pair-loaded'))
  if (event === 'move' && !loaded.length) return say(tutorialText(level.id, 'track-enter'))
  return say(tutorialText(level.id, 'track-load-pair'))
}
