import type { Rule } from '@logic/inference'
import type { TheoremId } from '@logic/theorems'
import { lawName, storyText } from '../story'

// These are limits on the available instruments, never requirements on the
// solution. Use the same lists for the objective and for saved attempts.
interface Limit {
  only?: boolean
  rules: Rule[]
  stars: TheoremId[] | 'all'
}

const limits: ReadonlyMap<string, Limit> = new Map<string, Limit>([
  ['6.B1', { rules: [], stars: ['t36'] }],
  ['8.B5', { rules: ['cd', 'id'], stars: 'all' }],
  ['9.10', { only: true, rules: ['mp'], stars: ['t2', 't4', 't23'] }],
  ['9.B3', { rules: ['materialOut', 'materialIn', 'peirce'], stars: ['t46', 't23'] }],
])

export function restrictionText(id: string) {
  const limit = limits.get(id)
  if (!limit) return
  const values: Record<string, string> = {}
  limit.rules.forEach((rule, i) => (values['rule' + i] = lawName(rule)))
  if (limit.stars !== 'all')
    limit.stars.forEach((star, i) => (values['star' + i] = lawName(star)))
  return storyText('restrictions', id, values)
}

export function restrictTools(id: string, rules: Set<Rule>, stars: Set<TheoremId>) {
  const limit = limits.get(id)
  if (!limit) return
  const keep = !!limit.only
  for (const rule of rules) {
    if (limit.rules.includes(rule) !== keep) rules.delete(rule)
  }
  for (const star of stars) {
    if ((limit.stars === 'all' || limit.stars.includes(star)) !== keep) stars.delete(star)
  }
}
