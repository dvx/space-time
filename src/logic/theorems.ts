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
