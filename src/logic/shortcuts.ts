import { collisionShortcuts } from './collision-shortcuts'
import type { ProofNode } from './inference'
import { soloShortcuts } from './solo-shortcuts'

// A single reward can cover two orders or directions. Independently earned
// directions have separate keys even when Fitch uses one rule for both.
const rewards = {
  '5.09': 'reverseBond',
  '5.10': 'exportation',
  '5.B2': 'importation',
  '5.R1': 'association',
  '5.R2': 'absorption',
  '6.10': 'contraposition',
  '7.06': 'bondSub',
  '7.R1': 'conditionalSub',
  '8.05': 'deMorgan1Out',
  '8.06': 'deMorgan1In',
  '8.08': 'deMorgan2In',
  '8.09': 'deMorgan2Out',
  '8.11': 'transfer',
  '8.12': 'resolution',
  '8.B1': 'contraction',
  '8.R1': 'distribution',
  '9.01': 'materialOut',
  '9.02': 'materialIn',
  '9.06': 'permutation',
  '9.08': 'peirce',
} as const

export type Shortcut = (typeof rewards)[keyof typeof rewards]
export const shortcutRewards: ReadonlyMap<string, Shortcut> = new Map(Object.entries(rewards))
const rules = new Set<string>(shortcutRewards.values())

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
