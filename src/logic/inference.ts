import { parts, top, type Formula } from './formula'

/** Rule identifiers are stored in saved derivations. */
export type Rule =
  'pr' | 'ass' | 'dn' | 's' | 'add' | 'adj' | 'mp' | 'mt' | 'mtp' | 'dm' | 'cp' | 'cd' | 'id'

export interface ProofNode {
  f: Formula
  rule: Rule
  args: ProofNode[]
  assume?: Formula
  deps: Formula[]
}

export function derive(
  f: Formula,
  rule: Rule,
  args: ProofNode[] = [],
  assume?: Formula,
): ProofNode {
  const dependencies = new Set(rule === 'ass' ? [f] : args.flatMap((node) => node.deps))
  if (assume !== undefined) dependencies.delete(assume)
  return { f, rule, args, assume, deps: [...dependencies].sort() }
}

export function assume(formula: Formula): ProofNode {
  return derive(formula, 'ass')
}

export function conditionalProof(assumption: Formula, result: ProofNode): ProofNode {
  return derive(assumption + result.f + '>', 'cd', [result], assumption)
}

export function modusPonens(conditional: ProofNode, antecedent: ProofNode): ProofNode {
  return derive(parts(conditional.f)[1], 'mp', [conditional, antecedent])
}

export type BinaryRule = 'mp' | 'mt' | 'mtp'

/** These rules require one compound premise and one matching operand. */
export function binaryConclusions(
  rule: BinaryRule,
  compound: Formula,
  operand: Formula,
): Formula[] {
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
  if (rule === 'mp') return antecedent === operand ? [consequent] : []
  return operand === consequent + '~' ? [antecedent + '~'] : []
}
