import type { Formula } from './formula'
import {
  assume,
  binaryConclusions,
  byCases,
  conditionalProof,
  derive,
  indirect,
  join,
  modusPonens,
  split,
  type ProofNode,
} from './inference'
import { contraposition, materialIn, materialOut, peirce } from './solo-shortcuts'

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

function symmetry(forward: ProofNode, reverse: ProofNode): ProofNode {
  const [goal] = binaryConclusions('cb', forward.f, reverse.f)
  return derive(goal, 'cb', [forward, reverse])
}

/** (A ∧ B) → (B ∧ A) */
function exchange(a: Formula, b: Formula): ProofNode {
  const bond = assume(a + b + '&')
  const [first, second] = split(bond)
  return conditionalProof(bond.f, join(second, first))
}

/** ¬(A ∧ ¬A) */
function noncontradiction(a: Formula): ProofNode {
  const bond = assume(a + a + '~&')
  return indirect(bond.f, ...split(bond))
}

/** (A ∧ B) ↔ (B ∧ A) */
function mutualExchange(a: Formula, b: Formula): ProofNode {
  return symmetry(exchange(a, b), exchange(b, a))
}

/** ((A → C) ∧ (B → C)) → ((A ∨ B) → C) */
function commonReturn(a: Formula, b: Formula, c: Formula): ProofNode {
  const pair = assume(a + c + '>' + b + c + '>&')
  const fork = assume(a + b + '|')
  const result = byCases(fork, ...split(pair))
  return conditionalProof(pair.f, conditionalProof(fork.f, result))
}

function deMorgan(outer: Formula, inner: Formula): ProofNode {
  return symmetry(
    conditionalProof(outer, derive(inner, 'dm', [assume(outer)])),
    conditionalProof(inner, derive(outer, 'dm', [assume(inner)])),
  )
}

/** ¬(A ∨ B) ↔ (¬A ∧ ¬B) */
function firstSymmetry(a: Formula, b: Formula): ProofNode {
  return deMorgan(a + b + '|~', a + '~' + b + '~&')
}

/** (A → B) ↔ (¬A ∨ B) */
function orbitalEquilibrium(a: Formula, b: Formula): ProofNode {
  const arrow = assume(a + b + '>')
  const fork = assume(a + '~' + b + '|')
  return symmetry(
    conditionalProof(arrow.f, materialOut(arrow, a, b)),
    conditionalProof(fork.f, materialIn(fork, a, b)),
  )
}

/** ((A → B) → A) → A */
function recurrence(a: Formula, b: Formula): ProofNode {
  const premise = assume(a + b + '>' + a + '>')
  return conditionalProof(premise.f, peirce(premise, a, b))
}

/** (¬A → A) → A */
function clavius(a: Formula): ProofNode {
  const premise = assume(a + '~' + a + '>')
  const notA = assume(a + '~')
  const twiceA = indirect(notA.f, modusPonens(premise, notA), notA)
  return conditionalProof(premise.f, derive(a, 'dn', [twiceA]))
}

/** (A → B) → (¬B → ¬A) */
function reverseTransfer(a: Formula, b: Formula): ProofNode {
  const premise = assume(a + b + '>')
  return conditionalProof(premise.f, contraposition(premise, a, b))
}

/** A ∨ ¬A */
function excludedMiddle(a: Formula): ProofNode {
  const goal = a + a + '~|'
  const denial = assume(goal + '~')
  const notA = indirect(a, derive(goal, 'add', [assume(a)]), denial)
  const twice = indirect(denial.f, derive(goal, 'add', [notA]), denial)
  return derive(goal, 'dn', [twice])
}

/** ¬(A ∧ B) ↔ (¬A ∨ ¬B) */
function secondSymmetry(a: Formula, b: Formula): ProofNode {
  return deMorgan(a + b + '&~', a + '~' + b + '~|')
}

const builders = [
  { id: 't1', build: selfImplication },
  { id: 't2', build: spectatorEffect },
  { id: 't3', build: application },
  { id: 't4', build: composition },
  { id: 'exchange', build: exchange },
  { id: 't36', build: noncontradiction },
  { id: 't24', build: mutualExchange },
  { id: 'commonReturn', build: commonReturn },
  { id: 't66', build: firstSymmetry },
  { id: 't46', build: orbitalEquilibrium },
  { id: 't23', build: recurrence },
  { id: 't19', build: clavius },
  { id: 't13', build: reverseTransfer },
  { id: 't59', build: excludedMiddle },
  { id: 't65', build: secondSymmetry },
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
