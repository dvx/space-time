// The saved steps rebuild the whole tree. Only the selected path drives the lab.
import { parts, opposite, isFormula, type Formula } from '@logic/formula'
import { theorems, type TheoremId } from '@logic/theorems'
import { identity as tag, type Lab, type Particle, type ReactionFrame } from '@game/reactions'
import type { Level } from './campaign/levels'

export type Collection = Map<string, Particle>
export type RunMode = 'solo' | 'collision'
type Method = 'id' | 'cd'
export interface Suggestion {
  kind: Method
  f: Formula
  target: Formula
}

export type Step =
  | ['focus', number]
  | ['reopen']
  | ['mode', Method]
  | ['assume', Formula]
  | ['return', string]
  | [RunMode, string, string | null, string]
  | ['add', string, Formula, 0 | 1]
  | ['theorem', TheoremId, readonly Formula[]]

interface FrameInfo {
  id: number
  code: string
  parent: number | null
  children: Branch[]
  depth: number
  target: Formula
  result?: Particle
  returns: { node: Particle; end: number }[]
  samples: Collection
  archived: boolean
  // Unwrapped degrees along the orbit.
  start: number
  head: number
  end: number | null
}
type Condition =
  | { kind: 'id'; goal: null; assumption: Particle }
  | { kind: 'cd'; goal: Formula; assumption: Particle; openEnded?: boolean }
type Branch = FrameInfo & { at: number; parent: number } & Condition
type Root = FrameInfo & { kind: 'normal'; goal: Formula; assumption: null; at?: never }
export type Frame = Root | Branch

export function nextExperimentId(parent: Frame) {
  const index = parent.children.length + 1
  return parent.parent === null ? 'EXP-' + index : parent.code + '-' + index
}

export interface Change {
  opened?: Branch
  focused?: boolean
  closed?: Branch
  node: Particle | null
  duplicate?: boolean
}

export const bend = 4

function subtree(top: Frame) {
  const pending = [top]
  for (const frame of pending) {
    for (const child of frame.children) if (!child.archived) pending.push(child)
  }
  return pending
}

export function experiment(level: Level, lab: Lab, inventory: Collection) {
  const root: Root = {
    kind: 'normal',
    goal: level.goal,
    target: level.goal,
    assumption: null,
    id: 0,
    code: 'EXP-0',
    parent: null,
    children: [],
    returns: [],
    depth: 0,
    start: 0,
    head: 0,
    end: null,
    archived: false,
    samples: new Map(lab.starting.map((p) => [tag(p), p])),
  }
  const tracks: Frame[] = [root]
  const frames: Frame[] = [root]
  const current = () => frames[frames.length - 1]
  const complete = () => !!root.result

  // Keep the collection object shared with the palette and discoveries panel.
  function restore() {
    inventory.clear()
    for (const [id, sample] of current().samples) inventory.set(id, sample)
  }
  restore()

  function focus(id: number): Change | null {
    if (!Number.isInteger(id)) return null
    const selected = tracks[id]
    if (!selected || selected.archived) return null
    frames.length = 0
    let frame = selected
    while (frame.parent !== null) {
      frames.push(frame)
      frame = tracks[frame.parent]
    }
    frames.push(root)
    frames.reverse()
    restore()
    return { focused: true, node: null }
  }

  function empty(): Suggestion[] {
    return []
  }

  function canOpenCloud() {
    return !complete() && level.cloud && (current() === root || level.nested)
  }

  function canAssume(f: Formula) {
    // Reserve space for at least a single-particle satellite.
    return canOpenCloud() && isFormula(f) && lab.fits(f, true)
  }

  function fork(mode: Condition, target: Formula, at: number): Change {
    const parent = current()
    const frame: Branch = {
      ...mode,
      id: tracks.length,
      code: nextExperimentId(parent),
      parent: parent.id,
      children: [],
      returns: [],
      depth: frames.length,
      target,
      at,
      start: parent.head,
      head: parent.head + bend + 1,
      end: null,
      archived: false,
      samples: new Map(inventory),
    }
    parent.head = frame.head
    parent.children.push(frame)
    tracks.push(frame)
    frames.push(frame)
    const { assumption } = frame
    frame.samples.set(tag(assumption), assumption)
    restore()
    return { opened: frame, node: assumption }
  }

  function open(kind: Method, at: number) {
    const suggestion = empty().find((entry) => entry.kind === kind)
    if (!suggestion || !canAssume(suggestion.f)) return null
    const { f, target } = suggestion
    const assumption = lab.assume(f, tracks.length)
    if (!assumption) return null
    return kind === 'cd'
      ? fork({ kind, goal: parts(target)[1], assumption }, target, at)
      : fork({ kind, goal: null, assumption }, target, at)
  }

  // A visit leaves the old join intact until work resumes on that path.
  function reopen() {
    let changed = false
    for (const frame of frames) {
      if (frame.end === null) continue
      frame.head = frame.end + 1
      frame.end = null
      changed = true
    }
    return changed ? { node: null } : null
  }

  function resonance(id: string) {
    const frame = current()
    const sample = inventory.get(id)
    if (complete() || !frame.assumption || !sample) return null
    return lab.close(frame.assumption, sample)
  }

  function canSuperpose(base: Particle) {
    return (
      !complete() &&
      level.superposition &&
      inventory.get(tag(base)) === base &&
      lab.fits(base.f, true)
    )
  }

  function superpose(base: Particle, model: Formula, side: 0 | 1) {
    return canSuperpose(base) ? lab.superpose(base, model, side) : null
  }

  function availableTheorems() {
    if (complete() || current() !== root) return []
    return theorems.filter(({ id }) => lab.available(id))
  }

  function theorem(id: TheoremId, models: readonly Formula[]) {
    return complete() || current() !== root ? null : lab.theorem(id, models)
  }

  function canRunEmpty() {
    return canOpenCloud() || availableTheorems().length > 0
  }

  function react(method: RunMode, a: string, b?: string | null) {
    const frame = current()
    let reaction: ReactionFrame | undefined
    if (frame.kind === 'id') reaction = frame
    else if (level.annihilation && frame.kind === 'cd') {
      const target = opposite(frame.assumption.f)
      if (lab.fits(target)) reaction = { kind: 'id', assumption: frame.assumption, target }
    }
    const result = lab.react(inventory.get(a), b ? inventory.get(b) : undefined, method, reaction)
    return { ...result, mode: method, inputs: b ? [a, b] : [a] }
  }

  // Reactions stay on the track where they are run. Singularity laws publish
  // to EXP-0 so every universe inherits them.
  function publish(node: Particle, recipient: Frame) {
    const id = tag(node)
    if (recipient === root && node.f === level.goal) root.result = node
    for (const frame of subtree(recipient)) frame.samples.set(id, node)
    restore()
  }

  function accept(node: Particle | null | undefined, recipient: Frame = current()): Change | null {
    if (!node) return null
    const prior = recipient.samples.get(tag(node))
    if (prior && (recipient !== root || node.f !== level.goal))
      return { node: prior, duplicate: true }
    if (recipient === current()) reopen()
    recipient.head += 2
    publish(node, recipient)
    return { node }
  }

  // A single discharge crosses exactly one fork, even if it meets another goal.
  function discharge(node: Particle | null): Change | null {
    const frame = current()
    if (!node || !frame.assumption || node.track !== frame.id) return null
    if (
      !node.deps.every((dep) =>
        frames.some((f) => f !== frame && f.id === dep.track && f.assumption?.f === dep.f),
      )
    )
      return null

    reopen()
    frames.pop()
    const parent = current()
    frame.head += 2
    frame.end = Math.max(frame.head, parent.head) + bend
    parent.head = frame.end + 1
    frame.result = node
    frame.returns.push({ node, end: frame.end })
    if (node.rule === 'id') {
      for (const branch of subtree(frame)) branch.archived = true
    } else if (frame.kind === 'cd' && frame.target === node.f) {
      // The suggested experiment is finished. Further work is unrestricted.
      frame.openEnded = true
      frame.target = frame.goal = frame.assumption.f
    }
    publish(node, parent)
    return { closed: frame, node }
  }

  function loaded(method: RunMode, a: string, b: string | null) {
    return (
      inventory.has(a) &&
      (method === 'solo' ? b === null : method === 'collision' && !!b && inventory.has(b))
    )
  }

  function apply(step: Step, at: number): Change | null {
    if (!Array.isArray(step) || complete()) return null
    if (step[0] === 'reopen') return reopen()
    if (step[0] === 'theorem') return accept(theorem(step[1], step[2]), root)
    if (step[0] === 'add') {
      const [, id, model, side] = step
      const base = inventory.get(id)
      return base ? accept(superpose(base, model, side)) : null
    }
    const [op, a, b, id] = step
    if (op === 'focus') return focus(a)
    if (op === 'mode') return open(a, at)
    if (op === 'assume') {
      const assumption = canAssume(a) && lab.assume(a, tracks.length)
      return assumption ? fork({ kind: 'cd', goal: a, assumption, openEnded: true }, a, at) : null
    }
    if (op === 'return') return discharge(resonance(a))
    if (op === 'solo' || op === 'collision') {
      if (!loaded(op, a, b)) return null
      const row = react(op, a, b)
      const product = row.products.find((p) => tag(p) === id)
      return row.annihilated ? discharge(product ?? null) : accept(product)
    }
    return null
  }
  return {
    frames,
    tracks,
    current,
    children: () => current().children.filter((track) => !track.archived),
    complete,
    get cloud() {
      return canOpenCloud()
    },
    canRunEmpty,
    empty,
    theorems: availableTheorems,
    theorem,
    canSuperpose,
    canAssume,
    resonance,
    superpose,
    react,
    apply,
  }
}

export type Experiment = ReturnType<typeof experiment>
export type Run = ReturnType<Experiment['react']>

// An inherited premise stays under the experiment where it was introduced.
// A new derivation of the same formula can have a different set of assumptions.
export function localSamples(proof: Experiment, frame: Frame) {
  if (!frame.assumption) return frame.samples
  const parent = proof.tracks[frame.parent].samples
  // The assumption owns the first slot even when a child publishes back into this branch.
  const local: Collection = new Map([[tag(frame.assumption), frame.assumption]])
  for (const [id, sample] of frame.samples) {
    if (sample !== frame.assumption && parent.get(id) !== sample) local.set(id, sample)
  }
  return local
}
