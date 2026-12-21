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
  virtual: boolean
  law?: string
}

export interface LabLevel {
  givens: Formula[]
  virtuals?: boolean
  unlock?: string
}

export interface ReactionFrame {
  kind?: string
  goal?: Formula | null
  target?: Formula
  assumption?: ProofNode | null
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
  if (deps.length === 1 && deps[0] === f) return '?' + f
  return '?' + f + ':' + deps.join(',')
}

function particle(node: ProofNode, law?: string): Particle {
  const sample = { ...node, key: node.f, virtual: node.deps.length > 0 }
  return law ? { ...sample, law } : sample
}

function fits(formula: Formula): boolean {
  return formula.length <= 180 && weight(formula) <= 48 && !/~{13}/.test(formula)
}

function miss(reason: string): ReactionResult {
  return { rule: '', products: [], reason }
}

function soloProducts(sample: Particle, goal?: Formula | null): Particle[] {
  const f = sample.f
  const choices: Particle[] = []
  // Repetition can satisfy the current goal.
  if (goal === f) choices.push(sample)
  if (top(f) === '&') {
    for (const side of parts(f)) choices.push(particle(derive(side, 's', [sample])))
  }
  if (goal?.endsWith('|') && parts(goal).includes(f)) {
    choices.push(particle(derive(goal, 'add', [sample])))
  }
  if (f.endsWith('~~')) choices.push(particle(derive(f.slice(0, -2), 'dn', [sample])))
  if (fits(f + '~~')) choices.push(particle(derive(f + '~~', 'dn', [sample])))
  return choices
}

function collisionProducts(
  device: Particle,
  shot: Particle,
  goal: Formula | null | undefined,
  allowComposition: boolean,
): Particle[] {
  const choices: Particle[] = []
  const inputs = [device, shot]
  if (goal === device.f + shot.f + '&') choices.push(particle(derive(goal, 'adj', inputs)))
  const rules: BinaryRule[] = ['mtp', 'mp', 'mt']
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

function collisionHint(first: Formula, second: Formula, goal?: Formula | null): string {
  const polarity = (f: Formula) => f.replace(/(~~)+$/, '')
  for (const [device, shot] of [
    [first, second],
    [second, first],
  ]) {
    if (device.endsWith('>~~'))
      return 'The entire Resonance carries inversions. Run it alone to remove two at a time.'
    if (top(device) !== '>') continue
    const [input, output] = parts(device)
    if (polarity(input) === polarity(shot) || polarity(output + '~') === polarity(shot)) {
      return 'The polarity matches, but the inversion counts differ. Run a particle alone to add or remove two inversions.'
    }
  }
  const operators = [top(first), top(second)]
  if (operators.includes('|'))
    return 'Neither side of the Superposition was ruled out. Use one side with an extra inversion.'
  if (operators.includes('&')) return 'Run the Bond alone to separate its parts.'
  if (operators.includes('>'))
    return 'Match the entire nucleus or strike the satellite with one extra inversion.'
  if (goal?.endsWith('&')) return 'Use the two parts of the target Bond.'
  return 'Only debris remains. Inspect both particles to check their structure.'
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

  function assume(f: Formula): Particle | null {
    return level.virtuals && isFormula(f) && fits(f) ? particle(assumption(f)) : null
  }

  function close(input: Sample, output: Sample): Particle | null {
    if (!level.virtuals || input?.rule !== 'ass' || !valid(input) || !valid(output)) return null
    const result = particle(conditionalProof(input.f, output))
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
    frame: ReactionFrame = {},
  ): ReactionResult {
    if (!valid(first)) return miss('Select a particle from your collection.')
    if (mode === 'solo' && !second) return finish(soloProducts(first, frame.goal))
    if (mode !== 'collision' || !valid(second))
      return miss('Use the middle track alone or both outer tracks together.')
    if (frame.kind === 'id' && frame.assumption && frame.target && clash(first.f, second.f)) {
      const result = derive(frame.target, 'id', [first, second], frame.assumption.f)
      return { ...finish([particle(result)]), annihilated: true }
    }
    const compose = available('t4')
    const products = [
      ...collisionProducts(first, second, frame.goal, compose),
      ...collisionProducts(second, first, frame.goal, compose),
    ]
    return products.length ? finish(products) : miss(collisionHint(first.f, second.f, frame.goal))
  }

  return { starting, assume, close, apply, available, react, fits }
}
