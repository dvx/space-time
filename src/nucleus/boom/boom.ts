import { identity, type Particle } from '@game/reactions'
import { particleName as name } from '@game/particle-names'
import type { TheoremId } from '@logic/theorems'
import { laws, reactionNames } from '../campaign/chapter'
import { experimentId, trackColor } from '../chamber/tracks'
import { parts, type Formula } from '@logic/formula'
import type { Experiment, Run, Step } from '../scopes'

type Empty = {
  mode: 'empty'
  inputs: string[]
  rule: ''
  products: Particle[]
  limit?: false
  reason?: string
}
export type EventRow = Run | Empty
export const emptyRun = (): Empty => ({ mode: 'empty', inputs: [], products: [], rule: '' })

export type Material = {
  model: Formula
  fork?: { base: Particle; side: 0 | 1 }
}
export interface Outcome {
  key: Formula
  virtual?: boolean
  destination?: string
  destinationColor?: string
  /** Non-wormhole target label shown on Extract (e.g. Singularity laws to EXP-0). */
  extractTo?: string
  parts?: Formula[]
  node?: Particle
  step?: Step
  edit?: Material
  method?: 'cd' | 'id' | 'dn' | 'ass' | 'add'
  theorem?: TheoremId
}

// Readings are drafts. Only Extract sends a replayable step to the proof.
export function readings(row: EventRow, proof: Experiment): Outcome[] {
  if (row.mode === 'empty') {
    if (!proof.cloud) return []
    const suggested = proof.empty().map(({ kind, f }): Outcome => ({
      key: f,
      parts: [f],
      step: ['mode', kind],
      method: kind,
      virtual: true,
    }))
    return [...suggested, { key: '', method: 'ass', edit: { model: '' } }]
  }
  const [a, b] = row.inputs
  const frame = proof.current()
  const parent = proof.frames.at(-2)
  const destination = parent && {
    destination: experimentId(parent),
    destinationColor: trackColor(parent),
  }
  const results: Outcome[] = row.products.map((node) => ({
    key: node.f,
    node,
    virtual: node.deps.length > 0,
    step: [row.mode, a, b ?? null, identity(node)],
    ...(node.rule === 'id' && destination),
  }))
  if (row.mode !== 'solo' || row.inputs.length !== 1) return results
  const base = frame.samples.get(a)
  if (!base) return results
  if (row.preview) results.unshift({ key: row.preview, method: 'dn' })

  // Only the loaded sample can become a satellite in this run.
  const resonance = proof.resonance(a)
  if (resonance && destination) {
    results.push({
      key: resonance.f,
      node: resonance,
      virtual: resonance.deps.length > 0,
      step: ['return', a],
      ...destination,
    })
  }
  if (!proof.canSuperpose(base)) return results
  for (const side of [1, 0] as const)
    results.push({
      key: '',
      method: 'add',
      parts: side ? [base.f, ''] : ['', base.f],
      edit: { model: '', fork: { base, side } },
    })
  return results
}

export function materialize(
  proof: Experiment,
  row: EventRow,
  edit: Material,
  model: Formula,
): Outcome | null {
  const { fork } = edit
  if (!fork)
    return row.mode === 'empty' && proof.canAssume(model)
      ? {
          key: model,
          method: 'ass',
          virtual: true,
          parts: [model],
          step: ['assume', model],
          edit: { model },
        }
      : null
  if (row.mode !== 'solo' || row.inputs.length !== 1 || row.inputs[0] !== identity(fork.base))
    return null
  const node = proof.superpose(fork.base, model, fork.side)
  if (!node) return null
  return {
    key: node.f,
    node,
    virtual: node.deps.length > 0,
    parts: parts(node.f),
    edit: { model, fork },
    step: ['add', row.inputs[0], model, fork.side],
  }
}

export function resultLabel(law: string, key: Formula, arms?: Formula[]) {
  const output = key ? name(key) : (arms ?? ['']).map((f) => (f ? name(f) : '未確定')).join(' + ')
  return `${law}: ${output}`
}

export function outcomeLaw({ theorem, node, method }: Outcome) {
  if (theorem) return laws[theorem].name
  const rule = node?.rule ?? method
  return (rule && reactionNames.get(rule)) ?? 'Reaction'
}

export function outcomeLabel(outcome: Outcome) {
  return resultLabel(outcomeLaw(outcome), outcome.key, outcome.parts)
}

// The placeholder only enters the particle layout, never the inference engine.
export function previewShape(o: Outcome) {
  if (o.key) return { key: o.key }
  return materialShape(o.edit?.fork)
}

export function materialShape(fork?: Material['fork']) {
  if (!fork) return { key: 'U', wildcardPath: '' }
  const key = (fork.side ? fork.base.f + 'U' : 'U' + fork.base.f) + '|'
  return { key, wildcardPath: String(fork.side) }
}
