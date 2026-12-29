import { clash, isFormula, parts, top, weight, type Formula } from '../logic/formula'
import {
  assume as assumption,
  binaryConclusions,
  conditionalProof,
  derive,
  indirect,
  symmetryDirections,
  type BinaryRule,
  type ProofNode,
  type Rule,
} from '../logic/inference'
import { shortcutProofs } from '../logic/shortcuts'
import { theorems, theoremShape, type TheoremId } from '../logic/theorems'
import { verify } from '../logic/verification'

export interface Particle extends ProofNode {
  key: Formula
  law?: TheoremId
  models?: readonly Formula[]
}

export interface LabLevel {
  givens: Formula[]
  virtuals: boolean
  rules: ReadonlySet<Rule>
  laws: ReadonlySet<TheoremId>
  previewDoubleNegation: boolean
}

export interface ReactionResult {
  rule: Rule | ''
  products: Particle[]
  /** A detector reading with no proof and no extractable product. */
  preview?: Formula
  reason?: string
  limit?: boolean
}

export type Lab = ReturnType<typeof makeLab>

export function wrap(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle))
}

/** Inventory keys include every open assumption the particle depends on. */
export function identity({ f, deps }: Pick<ProofNode, 'f' | 'deps'>): string {
  if (!deps.length) return f
  return '?' + f + ':' + deps.map((dep) => dep.track ?? dep.f).join(',')
}

export function formulaOf(id: string): Formula {
  return id.split(':', 1)[0].replace(/^\?/, '')
}

function particle(node: ProofNode): Particle {
  return { ...node, key: node.f }
}

function fits(formula: Formula, reservePair = false): boolean {
  // An unresolved pair still needs room for a connective and one atom.
  const spare = reservePair ? 1 : 0
  return (
    formula.length + 2 * spare <= 180 && weight(formula) + spare <= 48 && !/~{13}/.test(formula)
  )
}

function miss(reason: string): ReactionResult {
  return { rule: '', products: [], reason }
}

type RuleEnabled = (rule: Rule) => boolean

function shortcutProducts(inputs: Particle[], enabled: RuleEnabled): Particle[] {
  const choices: Particle[] = []
  shortcutProofs(inputs, enabled, (rule, proof) => {
    // Keep one step and its actual dependencies in the inventory. Verification
    // expands the step into the full derivation from these same inputs.
    choices.push(particle(derive(proof.f, rule, inputs)))
  })
  return choices
}

function soloProducts(sample: Particle, enabled: RuleEnabled): Particle[] {
  const f = sample.f
  const choices: Particle[] = []
  if (enabled('s') && top(f) === '&') {
    for (const side of parts(f)) choices.push(particle(derive(side, 's', [sample])))
  }
  if (enabled('be')) {
    for (const direction of symmetryDirections(f))
      choices.push(particle(derive(direction, 'be', [sample])))
  }
  if (enabled('dn')) {
    if (f.endsWith('~~')) choices.push(particle(derive(f.slice(0, -2), 'dn', [sample])))
    if (fits(f + '~~')) choices.push(particle(derive(f + '~~', 'dn', [sample])))
  }
  if (enabled('r')) choices.push(particle(derive(f, 'r', [sample])))
  return choices.concat(shortcutProducts([sample], enabled))
}

function collisionProducts(device: Particle, shot: Particle, enabled: RuleEnabled): Particle[] {
  const choices: Particle[] = []
  const inputs = [device, shot]
  const rules: BinaryRule[] = ['mtp', 'mp', 'mt', 'cb', 'adj']
  for (const rule of rules) {
    if (!enabled(rule)) continue
    for (const f of binaryConclusions(rule, device.f, shot.f)) {
      choices.push(particle(derive(f, rule, inputs)))
    }
  }
  return choices.concat(shortcutProducts(inputs, enabled))
}

type Sample = Particle | null | undefined

export function makeLab(level: LabLevel) {
  const { givens } = level
  const enabled: RuleEnabled = (rule) => level.rules.has(rule)
  const starting = givens.map((f) => particle(derive(f, 'pr')))

  function valid(sample: Sample): sample is Particle {
    return (
      !!sample &&
      fits(sample.f) &&
      verify(sample, givens, sample.f, {
        open: sample.deps,
        unlocks: level.rules,
        laws: level.laws,
      })
    )
  }

  function finish(products: Particle[]): ReactionResult {
    if (!products.length) return miss('Inspect the particles to compare their inversions.')
    const unique = new Map<string, Particle>()
    for (const sample of products) {
      const key = identity(sample)
      if (!unique.has(key) && valid(sample)) unique.set(key, sample)
    }
    const choices = [...unique.values()]
    if (!choices.length)
      return { ...miss('This particle is too large. Try a smaller one.'), limit: true }
    return { rule: choices[0].rule, products: choices }
  }

  function assume(f: Formula, track: number): Particle | null {
    return level.virtuals && isFormula(f) && fits(f) ? particle(assumption(f, track)) : null
  }

  function close(input: Sample, output: Sample): Particle | null {
    if (!level.virtuals || input?.rule !== 'ass' || !valid(input) || !valid(output)) return null
    const result = particle(conditionalProof(input.f, output, input.track))
    return valid(result) ? result : null
  }

  // Disjunction introduction cites only the observed sample.
  function superpose(base: Particle, model: Formula, side: 0 | 1): Particle | null {
    if ((side !== 0 && side !== 1) || !isFormula(model)) return null
    const f = side === 0 ? model + base.f + '|' : base.f + model + '|'
    const result = particle(derive(f, 'add', [base]))
    return valid(result) ? result : null
  }

  function available(id: TheoremId): boolean {
    return level.virtuals && level.laws.has(id)
  }

  function theorem(id: TheoremId, models: readonly Formula[]): Particle | null {
    const template = theorems.find((entry) => entry.id === id)
    if (!template || !available(id) || !Array.isArray(models)) return null
    if (models.length !== template.slots.length) return null
    for (const model of models) {
      if (!isFormula(model) || /[UXYZ]/.test(model) || !fits(model)) return null
    }
    const goal = theoremShape(id, models)
    if (!fits(goal)) return null
    // A star is one earned step. Snapshot the slots before the editor can
    // change them again. The verifier expands this step on every reuse.
    const sample = { ...particle(derive(goal, 'star')), law: id, models: models.slice() }
    return verify(sample, [], goal, { laws: level.laws }) ? sample : null
  }

  function react(
    first: Sample,
    second: Sample,
    mode: string,
    activeAssumption: Particle | null,
  ): ReactionResult {
    if (!valid(first)) return miss('Select a particle from your collection.')
    if (mode === 'solo' && !second) {
      const result = finish(soloProducts(first, enabled))
      if (
        level.previewDoubleNegation &&
        first.f === level.givens[0] &&
        !enabled('dn') &&
        fits(first.f + '~~')
      )
        result.preview = first.f + '~~'
      return result
    }
    if (mode !== 'collision' || !valid(second))
      return miss('Use the middle track alone or both outer tracks together.')
    const products = [
      ...collisionProducts(first, second, enabled),
      ...collisionProducts(second, first, enabled),
    ]
    products.sort((a, b) => Number(a.rule === 'adj') - Number(b.rule === 'adj'))
    // Only the central return discharges the assumption. Both Bonds stay local.
    if (enabled('id') && activeAssumption?.rule === 'ass' && clash(first.f, second.f)) {
      const { f, track } = activeAssumption
      products.unshift(particle(indirect(f, first, second, track)))
    }
    return finish(products)
  }

  return { starting, assume, close, superpose, theorem, available, react, fits }
}
