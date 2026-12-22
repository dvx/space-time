import { clash, isFormula, parts, top, weight, type Formula } from '../logic/formula'
import {
  assume as assumption,
  binaryConclusions,
  conditionalProof,
  derive,
  modusPonens,
  type BinaryRule,
  type ProofNode,
  type Rule,
} from '../logic/inference'
import { application, composition, selfImplication, spectatorEffect } from '../logic/theorems'
import { verify } from '../logic/verification'

export interface Particle extends ProofNode {
  key: Formula
  law?: string
}

export interface LabLevel {
  givens: Formula[]
  virtuals?: boolean
  unlock?: string
}

export interface ReactionFrame {
  kind: 'id'
  target: Formula
  assumption: ProofNode
}

export interface ReactionResult {
  rule: Rule | ''
  products: Particle[]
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

function soloProducts(sample: Particle): Particle[] {
  const f = sample.f
  const choices: Particle[] = []
  if (top(f) === '&') {
    for (const side of parts(f)) choices.push(particle(derive(side, 's', [sample])))
  }
  if (f.endsWith('~~')) choices.push(particle(derive(f.slice(0, -2), 'dn', [sample])))
  if (fits(f + '~~')) choices.push(particle(derive(f + '~~', 'dn', [sample])))
  choices.push(particle(derive(f, 'r', [sample])))
  return choices
}

function collisionProducts(
  device: Particle,
  shot: Particle,
  allowComposition: boolean,
): Particle[] {
  const choices: Particle[] = []
  const inputs = [device, shot]
  const rules: BinaryRule[] = ['mtp', 'mp', 'mt', 'adj']
  for (const rule of rules) {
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

export function makeLab(level: LabLevel, unlocks: ReadonlySet<string>) {
  const { givens } = level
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

  function available(id: string): boolean {
    return !!level.virtuals && unlocks.has(id) && level.unlock !== id
  }

  function apply(id: string, input: Sample, shape: Formula): Particle | null {
    if (!available(id) || !isFormula(shape) || !fits(shape)) return null
    let proof: ProofNode
    if (id === 't1') {
      proof = selfImplication(shape)
    } else if ((id === 't2' || id === 't3') && valid(input)) {
      // Instantiate the closed theorem before applying the open input.
      const theorem = id === 't2' ? spectatorEffect(input.f, shape) : application(input.f, shape)
      proof = modusPonens(theorem, input)
    } else {
      return null
    }
    const result = particle(proof, id)
    return valid(result) ? result : null
  }

  function react(
    first: Sample,
    second: Sample,
    mode: string,
    frame?: ReactionFrame,
  ): ReactionResult {
    if (!valid(first)) return miss('Select a particle from your collection.')
    if (mode === 'solo' && !second) return finish(soloProducts(first))
    if (mode !== 'collision' || !valid(second))
      return miss('Use the middle track alone or both outer tracks together.')
    if (frame?.kind === 'id' && clash(first.f, second.f)) {
      const { f, track } = frame.assumption
      const result = derive(frame.target, 'id', [first, second], f, track)
      return { ...finish([particle(result)]), annihilated: true }
    }
    const compose = available('t4')
    const products = [
      ...collisionProducts(first, second, compose),
      ...collisionProducts(second, first, compose),
    ]
    // Both input orders give independent steps. List unlocked laws last.
    const rank = (p: Particle) => (p.law ? 2 : p.rule === 'adj' ? 1 : 0)
    return finish(products.sort((a, b) => rank(a) - rank(b)))
  }

  return { starting, assume, close, superpose, apply, available, react, fits }
}
