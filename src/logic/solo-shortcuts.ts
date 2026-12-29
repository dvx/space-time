import { parts, top, type Formula } from './formula'
import {
  assume,
  byCases,
  conditionalProof,
  derive,
  indirect,
  join,
  modusPonens,
  split,
  type ProofNode,
} from './inference'
import type { Shortcut } from './shortcuts'

/** Close each case separately, even if the two arms coincide. */
function bothCases(disjunction: ProofNode, prove: (arm: ProofNode) => ProofNode): ProofNode {
  const [left, right] = parts(disjunction.f)
  const branch = (arm: Formula) => conditionalProof(arm, prove(assume(arm)))
  return byCases(disjunction, branch(left), branch(right))
}

function distribute(common: ProofNode, disjunction: ProofNode): ProofNode {
  const [left, right] = parts(disjunction.f)
  const goal = common.f + left + '&' + common.f + right + '&|'
  return bothCases(disjunction, (arm) => derive(goal, 'add', [join(common, arm)]))
}

function factor(disjunction: ProofNode, left: Formula, right: Formula): ProofNode {
  return bothCases(disjunction, (arm) => {
    const [common, other] = split(arm)
    return join(common, derive(left + right + '|', 'add', [other]))
  })
}

// These derivations also supply the bodies of the corresponding Singularity laws.
export function contraposition(sample: ProofNode, a: Formula, b: Formula): ProofNode {
  const notB = assume(b + '~')
  const notA = derive(a + '~', 'mt', [sample, notB])
  return conditionalProof(notB.f, notA)
}

/** Assume ¬(¬A ∨ B). De Morgan gives ¬¬A and ¬B, contradicting A → B. */
export function materialOut(sample: ProofNode, a: Formula, b: Formula): ProofNode {
  const goal = a + '~' + b + '|'
  const denial = assume(goal + '~')
  const [twiceA, notB] = split(derive(a + '~~' + b + '~&', 'dm', [denial]))
  const result = modusPonens(sample, derive(a, 'dn', [twiceA]))
  return derive(goal, 'dn', [indirect(denial.f, result, notB)])
}

export function materialIn(disjunction: ProofNode, a: Formula, b: Formula): ProofNode {
  const twiceA = derive(a + '~~', 'dn', [assume(a)])
  return conditionalProof(a, derive(b, 'mtp', [disjunction, twiceA]))
}

/** Under ¬A, build A → B to trigger the supplied (A → B) → A. */
export function peirce(sample: ProofNode, a: Formula, b: Formula): ProofNode {
  const notA = assume(a + '~')
  const disjunction = derive(notA.f + b + '|', 'add', [notA])
  const result = modusPonens(sample, materialIn(disjunction, a, b))
  return derive(a, 'dn', [indirect(notA.f, result, notA)])
}

/** Each offer matches the whole input and has its own derivation from that input. */
export function soloShortcuts(
  sample: ProofNode,
  enabled: (rule: Shortcut) => boolean,
  offer: (rule: Shortcut, proof: ProofNode) => void,
): void {
  const [left, right] = parts(sample.f)
  switch (top(sample.f)) {
    case '&': {
      const [first, second] = split(sample)
      if (enabled('reverseBond')) offer('reverseBond', join(second, first))
      if (enabled('association')) {
        if (top(left) === '&') {
          const [a, b] = split(first)
          offer('association', join(a, join(b, second)))
        }
        if (top(right) === '&') {
          const [b, c] = split(second)
          offer('association', join(join(first, b), c))
        }
      }
      if (enabled('deMorgan1In') && top(left) === '~' && top(right) === '~') {
        const goal = left.slice(0, -1) + right.slice(0, -1) + '|~'
        offer('deMorgan1In', derive(goal, 'dm', [sample]))
      }
      if (enabled('distribution') && top(right) === '|')
        offer('distribution', distribute(first, second))
      break
    }
    case '>': {
      if (enabled('exportation') && top(left) === '&') {
        const [a, b] = parts(left)
        const result = modusPonens(sample, join(assume(a), assume(b)))
        offer('exportation', conditionalProof(a, conditionalProof(b, result)))
      }
      if (enabled('importation') && top(right) === '>') {
        const bond = assume(left + parts(right)[0] + '&')
        const [a, b] = split(bond)
        const result = modusPonens(modusPonens(sample, a), b)
        offer('importation', conditionalProof(bond.f, result))
      }
      if (enabled('absorption')) {
        const a = assume(left)
        const b = modusPonens(sample, a)
        offer('absorption', conditionalProof(left, join(a, b)))
        offer('absorption', conditionalProof(left, join(b, a)))
      }
      if (enabled('contraposition')) offer('contraposition', contraposition(sample, left, right))
      if (enabled('materialOut')) offer('materialOut', materialOut(sample, left, right))
      if (enabled('permutation') && top(right) === '>') {
        const [b] = parts(right)
        const result = modusPonens(modusPonens(sample, assume(left)), assume(b))
        offer('permutation', conditionalProof(b, conditionalProof(left, result)))
      }
      if (enabled('peirce') && top(left) === '>') {
        const [a, b] = parts(left)
        if (right === a) offer('peirce', peirce(sample, a, b))
      }
      break
    }
    case '|': {
      if (enabled('reverseSuperposition')) {
        const goal = right + left + '|'
        offer('reverseSuperposition', bothCases(sample, (arm) => derive(goal, 'add', [arm])))
      }
      if (enabled('deMorgan2In') && top(left) === '~' && top(right) === '~') {
        const goal = left.slice(0, -1) + right.slice(0, -1) + '&~'
        offer('deMorgan2In', derive(goal, 'dm', [sample]))
      }
      if (enabled('contraction') && left === right)
        offer(
          'contraction',
          bothCases(sample, (arm) => arm),
        )
      if (enabled('distribution') && top(left) === '&' && top(right) === '&') {
        const [a, b] = parts(left)
        const [common, c] = parts(right)
        if (a === common) offer('distribution', factor(sample, b, c))
      }
      if (enabled('materialIn') && top(left) === '~')
        offer('materialIn', materialIn(sample, left.slice(0, -1), right))
      break
    }
    case '~': {
      if (enabled('deMorgan1Out') && top(left) === '|') {
        const [a, b] = parts(left)
        offer('deMorgan1Out', derive(a + '~' + b + '~&', 'dm', [sample]))
      }
      if (enabled('deMorgan2Out') && top(left) === '&') {
        const [a, b] = parts(left)
        offer('deMorgan2Out', derive(a + '~' + b + '~|', 'dm', [sample]))
      }
    }
  }
}
