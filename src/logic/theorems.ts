import type { Formula } from './formula'
import { assume, conditionalProof, modusPonens, type ProofNode } from './inference'

export function selfImplication(formula: Formula): ProofNode {
  return conditionalProof(formula, assume(formula))
}

/** A → (B → A) */
export function spectatorEffect(first: Formula, second: Formula): ProofNode {
  return conditionalProof(first, conditionalProof(second, assume(first)))
}

/** A → ((A → B) → B) */
export function application(antecedent: Formula, consequent: Formula): ProofNode {
  const conditional = assume(antecedent + consequent + '>')
  const result = modusPonens(conditional, assume(antecedent))
  return conditionalProof(antecedent, conditionalProof(conditional.f, result))
}

/** (A → B) → ((B → C) → (A → C)) */
export function composition(first: Formula, middle: Formula, last: Formula): ProofNode {
  const left = assume(first + middle + '>')
  const right = assume(middle + last + '>')
  const result = modusPonens(right, modusPonens(left, assume(first)))
  return conditionalProof(left.f, conditionalProof(right.f, conditionalProof(first, result)))
}

const builders = [
  { id: 't1', build: selfImplication },
  { id: 't2', build: spectatorEffect },
  { id: 't3', build: application },
  { id: 't4', build: composition },
] as const
export type TheoremId = (typeof builders)[number]['id']

// Generate the display pattern from the same proof that extraction will rebuild.
// Slots follow the builder's argument order, with one entry per distinct variable.
export const theorems = builders.map(({ id, build }) => {
  const key = build('X', 'Y', 'Z').f
  const slots = ['X', 'Y', 'Z'].filter((variable) => key.includes(variable))
  return { id, key, slots, build }
})

export function theoremShape(id: TheoremId, models: readonly Formula[] = []): Formula {
  const { key, slots } = theorems.find((entry) => entry.id === id)!
  if (!models.length) return key
  return key.replace(/[XYZ]/g, (variable) => models[slots.indexOf(variable)] || variable)
}
