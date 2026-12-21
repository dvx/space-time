// A frame owns its temporary collection. Only the proof of its target can
// cross the boundary back into the previous experiment.
import { parts, opposite, isFormula, type Formula } from '@logic/formula'
import { identity as tag, type Lab, type Particle } from '@game/reactions'
import type { Level } from './levels'

export type Collection = Map<string, Particle>
export type RunMode = 'solo' | 'collision'
export type Step =
  | ['mode', 'id' | 'cd']
  | ['show', Formula]
  | [RunMode, string, string | null, string]
  | ['t1' | 't2' | 't3', string | null, Formula]

interface FrameInfo {
  target: Formula
  at: number
  prior: Collection
}
type Branch = FrameInfo &
  (
    | { kind: 'show'; goal: Formula; assumption: null }
    | { kind: 'id'; goal: null; assumption: Particle }
    | { kind: 'cd'; goal: Formula; assumption: Particle }
  )
type Root = { kind: 'normal'; goal: Formula; target: Formula; assumption: null; at?: never }
export type Frame = Root | Branch

export interface Change {
  opened?: Branch
  closed: Branch[]
  node: Particle | null
  product?: Particle
  duplicate?: boolean
}

export function experiment(level: Level, lab: Lab, inventory: Collection) {
  const frames: Frame[] = [
    { kind: 'normal', goal: level.goal, target: level.goal, assumption: null },
  ]
  const current = () => frames[frames.length - 1]
  const complete = () => frames.length === 1 && inventory.has(level.goal)
  function restore(source: Iterable<[string, Particle]>) {
    inventory.clear()
    for (const [id, p] of source) inventory.set(id, p)
  }
  restore(lab.starting.map((p) => [tag(p), p]))
  function canShow(f: Formula) {
    return (
      level.show &&
      isFormula(f) &&
      lab.fits(f) &&
      !frames.some((fr) => fr.goal === f) &&
      ![...inventory.values()].some((p) => p.f === f)
    )
  }
  function open(kind: Branch['kind'], shape: Formula | null, at: number): Change | null {
    const target = kind === 'show' ? shape : current().goal
    if (!target) return null
    const scope = { target, at, prior: new Map(inventory) }
    let frame: Branch
    if (kind === 'cd' && level.virtuals && target.endsWith('>')) {
      const [x, goal] = parts(target)
      const assumption = lab.assume(x)
      if (!assumption) return null
      frame = { ...scope, kind, goal, assumption }
    } else if (kind === 'id' && level.annihilation) {
      const assumption = lab.assume(opposite(target))
      if (!assumption) return null
      frame = { ...scope, kind, goal: null, assumption }
    } else if (kind === 'show' && canShow(target)) {
      frame = { ...scope, kind, goal: target, assumption: null }
    } else return null
    frames.push(frame)
    const { assumption } = frame
    if (assumption) inventory.set(tag(assumption), assumption)
    return { opened: frame, closed: [], node: assumption }
  }
  function react(method: RunMode, a: string, b?: string | null) {
    // The detector sees every distinct product, even on a repeated run.
    const result = lab.react(inventory.get(a), b ? inventory.get(b) : undefined, method, current())
    return { ...result, mode: method, inputs: b ? [a, b] : [a] }
  }
  // Validate the entire return path before mutating the active collection.
  function accept(
    product: Particle | null | undefined,
    annihilated = false,
    extracted = false,
  ): Change | null {
    if (!product) return null
    let node = product
    const closed: Branch[] = []
    for (let i = frames.length - 1; i > 0; i--) {
      const fr = frames[i]
      if (fr.kind === 'normal') break
      if (fr.kind === 'id') {
        if (
          !annihilated ||
          node.rule !== 'id' ||
          node.f !== fr.target ||
          node.assume !== fr.assumption.f
        )
          break
      } else if (fr.goal !== node.f) break
      annihilated = false
      if (fr.kind === 'cd') {
        const result = lab.close(fr.assumption, node)
        if (!result) return null
        node = result
      }
      closed.push(fr)
    }
    // Extracting a known result spends the run without replacing its proof.
    // Check this last so repetition can still close a Virtual experiment.
    const prior = inventory.get(tag(node))
    if (!closed.length && prior) {
      return extracted ? { node: prior, product, closed, duplicate: true } : null
    }
    if (closed.length) {
      frames.splice(-closed.length)
      restore(closed[closed.length - 1].prior)
    }
    inventory.set(tag(node), node)
    return { node, product, closed }
  }
  function apply(step: Step, at: number): Change | null {
    if (complete()) return null
    const [op, a, b, id] = step
    if (op === 'mode') return open(a, null, at)
    if (op === 'show') return open('show', a, at)
    if (op === 'solo' || op === 'collision') {
      const row = react(op, a, b)
      return accept(
        row.products.find((p) => tag(p) === id),
        row.annihilated,
        true,
      )
    }
    if (!b) return null
    return accept(lab.apply(op, a ? inventory.get(a) : null, b), false)
  }
  return { frames, current, complete, canShow, react, apply }
}

export type Experiment = ReturnType<typeof experiment>
export type Run = ReturnType<Experiment['react']>
