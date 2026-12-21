import { parts, opposite } from '@logic/formula'
import { verify } from '@logic/verification'
import { isFormula } from '@logic/formula'
import { identity, makeLab, type Particle, type ReactionResult } from '@game/reactions'

import { levels } from './puzzles'

export type BranchKind = 'cd' | 'id' | 'show'
function isBranchKind(value: unknown): value is BranchKind {
  return value === 'cd' || value === 'id' || value === 'show'
}
type ProofParticle = Particle
export interface DerivationFrame {
  id: number
  parent: number | null
  kind: 'normal' | BranchKind
  target: string
  goal: string | null
  assumption: ProofParticle | null
  start: number
  end: number | null
  depth: number
  at: number
}
interface EventPosition {
  t: number
  frame: number
  inputs: string[]
  at: number
}
export type DerivationEvent = EventPosition &
  (
    | { kind: 'open'; node: ProofParticle | null }
    | { kind: 'close'; node: ProofParticle; child: number }
    | { kind: 'result'; node: ProofParticle; annihilated: boolean }
  )
export type DerivationStep = ['open', BranchKind, string] | ['extract', string[], number]
export type Derivation = ReturnType<typeof timeline>
export interface RunResult extends ReactionResult {
  mode: 'solo' | 'collision'
  inputs: string[]
}

// Closed branches keep their events. Only the result enters the parent inventory.
export function timeline(index = 0, saved: unknown = []) {
  const level = levels[index] || levels[0]
  const lab = makeLab(level, new Set())
  const frames: DerivationFrame[] = [],
    active: DerivationFrame[] = [],
    events: DerivationEvent[] = [],
    steps: DerivationStep[] = [],
    inventory = new Map<string, ProofParticle>()
  const snapshots: Map<string, ProofParticle>[] = []
  const current = () => active[active.length - 1]
  const game = {
    level,
    frames,
    active,
    events,
    steps,
    inventory,
    runs: 0,
    solved: false,
    get time() {
      return events.length
    },
    current,
    react,
    extract,
    canOpen,
    open,
    undo,
    abandon,
    rewind,
  }

  function reset() {
    frames.length = active.length = events.length = steps.length = snapshots.length = 0
    inventory.clear()
    game.runs = 0
    game.solved = false
    for (const p of lab.starting) inventory.set(identity(p), p)
    const root: DerivationFrame = {
      id: 0,
      parent: null,
      kind: 'normal',
      target: level.goal,
      goal: level.goal,
      assumption: null,
      start: 0,
      end: null,
      depth: 0,
      at: 0,
    }
    frames.push(root)
    active.push(root)
  }

  function canOpen(kind: BranchKind, f: string | null = current().goal) {
    if (game.solved || !isBranchKind(kind) || !f || !isFormula(f) || !lab.fits(f)) return false
    if (kind === 'cd' && !f.endsWith('>')) return false
    if (kind === 'id' && !lab.fits(opposite(f))) return false
    // A method may target an already available sample.
    if (f === current().goal) return kind !== 'show'
    if (active.some((fr) => fr.target === f || fr.goal === f)) return false
    for (const p of inventory.values()) if (p.f === f) return false
    return true
  }

  function open(kind: BranchKind, target: string | null = current().goal) {
    if (!target || !canOpen(kind, target)) return false
    const prev = current()
    const [input, goal] =
      kind === 'cd' ? parts(target) : kind === 'id' ? [opposite(target), null] : [null, target]
    const assumption = input ? lab.assume(input) : null
    if (input && !assumption) return false
    // Reuse a Show frame until its first step.
    const reuse = prev.kind === 'show' && target === prev.goal && prev.start === events.length
    if (reuse) {
      Object.assign(prev, { kind, goal, assumption })
      const opening = events[events.length - 1]
      if (opening.kind === 'open') opening.node = assumption
    } else {
      const frame = {
        id: frames.length,
        parent: prev.id,
        kind,
        target,
        goal,
        assumption,
        start: events.length + 1,
        end: null,
        depth: active.length,
        at: steps.length,
      }
      frames.push(frame)
      active.push(frame)
      snapshots.push(new Map(inventory))
      events.push({
        t: frame.start,
        kind: 'open',
        frame: frame.id,
        node: assumption,
        inputs: [],
        at: steps.length,
      })
    }
    if (assumption) inventory.set(identity(assumption), assumption)
    steps.push(['open', kind, target])
    return true
  }

  function react(ids: string[]): RunResult {
    const mode: 'solo' | 'collision' = ids?.length === 1 ? 'solo' : 'collision'
    if (
      !Array.isArray(ids) ||
      game.solved ||
      ids.length < 1 ||
      ids.length > 2 ||
      ids.some((id) => !inventory.has(id))
    ) {
      return {
        mode,
        inputs: [],
        rule: '',
        products: [],
        annihilated: false,
        reason: 'Choose one or two available particles.',
      }
    }
    return {
      ...lab.react(inventory.get(ids[0])!, inventory.get(ids[1]), mode, current()),
      mode,
      inputs: [...ids],
    }
  }

  function extract(ids: string[], productIndex: number) {
    const row = react(ids)
    const product = Number.isInteger(productIndex) ? row.products[productIndex] : null
    if (!product) return false
    // Validate the full cascade before changing any inventory or event.
    const returns = []
    let node = product,
      annihilated = row.annihilated
    for (let i = active.length - 1; i > 0; i--) {
      const frame = active[i]
      if (frame.kind === 'id') {
        if (
          !annihilated ||
          node.rule !== 'id' ||
          node.assume !== frame.assumption?.f ||
          node.f !== frame.target
        )
          break
      } else if (node.f !== frame.goal) break
      const input = identity(node)
      if (frame.kind === 'cd') {
        if (!frame.assumption) return false
        const closed = lab.close(frame.assumption, node)
        if (!closed) return false
        node = closed
      }
      if (!node || node.f !== frame.target) return false
      returns.push({ frame, node, input })
      annihilated = false
    }
    const depth = active.length - returns.length
    for (const f of node.deps) {
      if (!active.some((fr, i) => i < depth && fr.assumption?.f === f)) return false
    }
    if (!verify(node, level.givens, node.f, { open: node.deps })) return false

    const at = steps.length
    events.push({
      t: events.length + 1,
      kind: 'result',
      frame: current().id,
      node: product,
      inputs: row.inputs,
      annihilated: !!row.annihilated,
      at,
    })
    for (const item of returns) {
      const child = active.pop()!
      child.end = events.length + 1
      const prior = snapshots.pop()!
      inventory.clear()
      for (const [id, p] of prior) inventory.set(id, p)
      events.push({
        t: child.end,
        kind: 'close',
        frame: current().id,
        child: child.id,
        node: item.node,
        inputs: [item.input],
        at,
      })
    }
    if (!inventory.has(identity(node))) inventory.set(identity(node), node)
    steps.push(['extract', row.inputs, productIndex])
    game.runs++
    game.solved = active.length === 1 && inventory.has(level.goal)
    return true
  }

  // Replay choices to reconstruct scopes and junctions.
  function restore(source: unknown) {
    reset()
    if (!Array.isArray(source)) return
    for (const step of source) {
      if (!Array.isArray(step)) break
      const [op, a, b] = step
      if (op === 'open' && isBranchKind(a) && typeof b === 'string') {
        if (!open(a, b)) break
      } else if (
        op === 'extract' &&
        Array.isArray(a) &&
        a.every((id): id is string => typeof id === 'string') &&
        typeof b === 'number'
      ) {
        if (!extract(a, b)) break
      } else break
    }
  }
  function truncate(count: number) {
    if (count < 0 || count >= steps.length) return false
    restore(steps.slice(0, count))
    return true
  }
  function undo() {
    return truncate(steps.length - 1)
  }
  function abandon() {
    return active.length > 1 && truncate(current().at)
  }
  function rewind(t: number) {
    if (!Number.isFinite(t)) return false
    // A result and all its rejoining tracks are a single proof step.
    const next = events[Math.max(0, Math.floor(t))]
    if (!next) return false
    const previous = events[next.t - 2]
    return truncate(next.at + (previous?.at === next.at ? 1 : 0))
  }
  restore(saved)
  return game
}
