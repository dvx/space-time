import { clash, isFormula, parts, top, weight, type Formula } from '../logic/formula'
import {
  assume as assumption,
  binaryConclusions,
  conditionalProof,
  derive,
  modusPonens,
  symmetryDirections,
  type BinaryRule,
  type ProofNode,
  type Rule,
} from '../logic/inference'
import { composition, theorems, theoremShape, type TheoremId } from '../logic/theorems'
import { verify } from '../logic/verification'

export interface Particle extends ProofNode {
  key: Formula
  law?: string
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
  annihilated?: boolean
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

function particle(node: ProofNode, law?: string): Particle {
  const sample = { ...node, key: node.f }
  return law ? { ...sample, law } : sample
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
  return choices
}

function collisionProducts(
  device: Particle,
  shot: Particle,
  enabled: RuleEnabled,
  allowComposition: boolean,
): Particle[] {
  const choices: Particle[] = []
  const inputs = [device, shot]
  const rules: BinaryRule[] = ['mtp', 'mp', 'mt', 'cb', 'adj']
  for (const rule of rules) {
    if (!enabled(rule)) continue
    for (const f of binaryConclusions(rule, device.f, shot.f)) {
      choices.push(particle(derive(f, rule, inputs)))
    }
  }
  if (allowComposition && top(device.f) === '>' && top(shot.f) === '>') {
    const [first, middle] = parts(device.f)
    const [from, last] = parts(shot.f)
    if (middle === from) {
      const theorem = composition(first, middle, last)
      choices.push(particle(modusPonens(modusPonens(theorem, device), shot), 't4'))
    }
  }
  return choices
}

type Sample = Particle | null | undefined

export function makeLab(level: LabLevel) {
  const { givens } = level
  const enabled: RuleEnabled = (rule) => level.rules.has(rule)
  const starting = givens.map((f) => particle(derive(f, 'pr')))

  function valid(sample: Sample): sample is Particle {
    return !!sample && fits(sample.f) && verify(sample, givens, sample.f, { open: sample.deps })
  }

  function finish(products: Particle[]): ReactionResult {
    if (!products.length) return miss('Inspect the particles to compare their inversions.')
    const choices = products.filter(valid)
    if (!choices.length)
      return { ...miss('This particle is too large. Try a smaller one.'), limit: true }
    const unique = new Map(choices.map((sample) => [identity(sample), sample]))
    return { rule: choices[0].rule, products: [...unique.values()] }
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
    // A theorem must stand without any premises.
    const proof = template.build(models[0], models[1], models[2])
    return verify(proof, [], goal) ? particle(proof, id) : null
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
    if (enabled('id') && activeAssumption?.rule === 'ass' && clash(first.f, second.f)) {
      // A clash negates the entire assumption. Double negation is a separate solo run.
      const { f, track } = activeAssumption
      const target = f + '~'
      if (fits(target)) {
        const result = derive(target, 'id', [first, second], f, track)
        return { ...finish([particle(result)]), annihilated: true }
      }
    }
    const compose = enabled('mp') && available('t4')
    const products = [
      ...collisionProducts(first, second, enabled, compose),
      ...collisionProducts(second, first, enabled, compose),
    ]
    // Both input orders give independent steps. List unlocked laws last.
    const rank = (p: Particle) => (p.law ? 2 : p.rule === 'adj' ? 1 : 0)
    return finish(products.sort((a, b) => rank(a) - rank(b)))
  }

  return { starting, assume, close, superpose, theorem, available, react, fits }
}
