import { collisionShortcuts } from './collision-shortcuts'
import type { ProofNode } from './inference'
import { soloShortcuts } from './solo-shortcuts'

export const shortcuts = [
  'reverseBond',
  'exportation',
  'importation',
  'association',
  'absorption',
  'contraposition',
  'bondSub',
  'conditionalSub',
  'reverseSuperposition',
  'deMorgan1Out',
  'deMorgan1In',
  'deMorgan2In',
  'deMorgan2Out',
  'transfer',
  'resolution',
  'contraction',
  'distribution',
  'materialOut',
  'materialIn',
  'permutation',
  'peirce',
] as const
export type Shortcut = (typeof shortcuts)[number]
const rules = new Set<string>(shortcuts)

export function isShortcut(rule: string): rule is Shortcut {
  return rules.has(rule)
}

/** Enumerate derivations for one input order, both in BOOM and during verification. */
export function shortcutProofs(
  inputs: ProofNode[],
  enabled: (rule: Shortcut) => boolean,
  offer: (rule: Shortcut, proof: ProofNode) => void,
) {
  if (inputs.length === 1) soloShortcuts(inputs[0], enabled, offer)
  if (inputs.length === 2) collisionShortcuts(inputs[0], inputs[1], enabled, offer)
}
