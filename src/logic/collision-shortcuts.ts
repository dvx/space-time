import { clash, parts, top, type Formula } from './formula'
import {
  assume,
  conditionalProof,
  derive,
  indirect,
  join,
  modusPonens,
  split,
  symmetryDirections,
  type ProofNode,
} from './inference'
import type { Shortcut } from './shortcuts'

// Both 8.11 and 8.12 deny the proposed Superposition, then contradict that denial.
function proveDisjunction(
  left: Formula,
  right: Formula,
  contradiction: (denied: [ProofNode, ProofNode]) => [ProofNode, ProofNode],
): ProofNode {
  const goal = left + right + '|'
  const denial = assume(goal + '~')
  const neither = derive(left + '~' + right + '~&', 'dm', [denial])
  const pair = contradiction(split(neither))
  return derive(goal, 'dn', [indirect(denial.f, ...pair)])
}

/** One load order. Reversing the samples also reverses the surviving arms in Resolution. */
export function collisionShortcuts(
  first: ProofNode,
  second: ProofNode,
  enabled: (rule: Shortcut) => boolean,
  offer: (rule: Shortcut, proof: ProofNode) => void,
): void {
  if (top(second.f) === '=') {
    const bond = top(first.f) === '&' && enabled('bondSub')
    const conditional = top(first.f) === '>' && enabled('conditionalSub')
    if (!bond && !conditional) return
    const [left, right] = parts(first.f)
    for (const direction of symmetryDirections(second.f)) {
      const [from, to] = parts(direction)
      const step = derive(direction, 'be', [second])
      if (bond && (left === from || right === from)) {
        const [a, b] = split(first)
        if (left === from) offer('bondSub', join(modusPonens(step, a), b))
        if (right === from) offer('bondSub', join(a, modusPonens(step, b)))
      }
      // A new input must lead to the old input. A new output follows the old output.
      if (conditional && left === to) {
        const result = modusPonens(first, modusPonens(step, assume(from)))
        offer('conditionalSub', conditionalProof(from, result))
      }
      if (conditional && right === from) {
        const result = modusPonens(step, modusPonens(first, assume(left)))
        offer('conditionalSub', conditionalProof(left, result))
      }
    }
    return
  }

  if (top(first.f) !== '|') return
  const arms = parts(first.f)
  if (top(second.f) === '>' && enabled('transfer')) {
    const [from, to] = parts(second.f)
    for (const [i, arm] of arms.entries()) {
      if (arm !== from) continue
      const other = arms[1 - i]
      const proof = proveDisjunction(i === 0 ? to : other, i === 0 ? other : to, (denied) => {
        const excluded = derive(from + '~', 'mt', [second, denied[i]])
        return [derive(other, 'mtp', [first, excluded]), denied[1 - i]]
      })
      offer('transfer', proof)
    }
  }
  if (top(second.f) === '|' && enabled('resolution')) {
    const other = parts(second.f)
    for (const [i, a] of arms.entries()) {
      for (const [j, b] of other.entries()) {
        if (!clash(a, b)) continue
        const proof = proveDisjunction(arms[1 - i], other[1 - j], ([left, right]) => [
          derive(a, 'mtp', [first, left]),
          derive(b, 'mtp', [second, right]),
        ])
        offer('resolution', proof)
      }
    }
  }
}
