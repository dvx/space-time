import { parts, top, type Formula } from './formula'
import type { Shortcut } from './shortcuts'

/** Rule identifiers are stored in saved derivations. */
export type BinaryRule = 'mp' | 'mt' | 'mtp' | 'adj' | 'cb'
export type Rule =
  | BinaryRule
  | Shortcut
  | 'pr'
  | 'star'
  | 'ass'
  | 'r'
  | 'dn'
  | 's'
  | 'add'
  | 'dm'
  | 'cases'
  | 'cd'
  | 'id'
  | 'be'

// Distinct tracks may suppose the same formula. Local theorem proofs use no track.
export interface Dependency {
  f: Formula
  track?: number
}

export function assumptionKey(f: Formula, track?: number) {
  return track === undefined ? f : track + ':' + f
}

export interface ProofNode {
  f: Formula
  rule: Rule
  args: ProofNode[]
  assume?: Formula
  track?: number
  deps: Dependency[]
}

export function derive(
  f: Formula,
  rule: Rule,
  args: ProofNode[] = [],
  assume?: Formula,
  track?: number,
): ProofNode {
  const dependencies = new Map<string, Dependency>()
  for (const arg of args)
    for (const dep of arg.deps) dependencies.set(assumptionKey(dep.f, dep.track), dep)
  if (rule === 'ass') dependencies.set(assumptionKey(f, track), { f, track })
  if (assume !== undefined) dependencies.delete(assumptionKey(assume, track))
  const deps = [...dependencies.values()].sort((a, b) => (a.track ?? 0) - (b.track ?? 0))
  return { f, rule, args, assume, track, deps }
}

export function assume(formula: Formula, track?: number): ProofNode {
  return derive(formula, 'ass', [], undefined, track)
}

export function conditionalProof(
  assumption: Formula,
  result: ProofNode,
  track?: number,
): ProofNode {
  return derive(assumption + result.f + '>', 'cd', [result], assumption, track)
}

export function modusPonens(conditional: ProofNode, antecedent: ProofNode): ProofNode {
  return derive(parts(conditional.f)[1], 'mp', [conditional, antecedent])
}

export function join(left: ProofNode, right: ProofNode): ProofNode {
  return derive(left.f + right.f + '&', 'adj', [left, right])
}

export function split(bond: ProofNode): [ProofNode, ProofNode] {
  const [a, b] = parts(bond.f)
  return [derive(a, 's', [bond]), derive(b, 's', [bond])]
}

export function indirect(
  assumption: Formula,
  a: ProofNode,
  b: ProofNode,
  track?: number,
): ProofNode {
  return derive(assumption + '~', 'id', [a, b], assumption, track)
}

/** Both conditionals must lead from their respective arms to the same conclusion. */
export function byCases(disjunction: ProofNode, left: ProofNode, right: ProofNode): ProofNode {
  return derive(parts(left.f)[1], 'cases', [disjunction, left, right])
}

/** Only the two endpoints of the outer Symmetry participate in extraction. */
export function symmetryDirections(f: Formula): Formula[] {
  if (top(f) !== '=') return []
  const [left, right] = parts(f)
  const forward = left + right + '>'
  return left === right ? [forward] : [forward, right + left + '>']
}

/** Conclusions for one ordering of the two samples. */
export function binaryConclusions(
  rule: BinaryRule,
  compound: Formula,
  operand: Formula,
): Formula[] {
  if (rule === 'adj') return [compound + operand + '&']
  if (rule === 'mtp') {
    if (top(compound) !== '|') return []
    const [left, right] = parts(compound)
    const results: Formula[] = []
    if (operand === left + '~') results.push(right)
    if (operand === right + '~') results.push(left)
    return results
  }
  if (top(compound) !== '>') return []
  const [antecedent, consequent] = parts(compound)
  if (rule === 'cb')
    return operand === consequent + antecedent + '>' ? [antecedent + consequent + '='] : []
  if (rule === 'mp') return antecedent === operand ? [consequent] : []
  return operand === consequent + '~' ? [antecedent + '~'] : []
}
