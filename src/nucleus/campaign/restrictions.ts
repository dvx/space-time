import type { Rule } from '@logic/inference'
import { theorems, type TheoremId } from '@logic/theorems'
import { isShortcut } from '@logic/shortcuts'
import { lawName, storyText } from '../story'

// These are limits on the available instruments, never requirements on the
// solution. Use the same lists for the objective and for saved attempts.
export interface Limit {
  only: boolean
  rules: Rule[]
  stars: TheoremId[] | 'all'
}

export function readLimit(mode: 'only' | 'exclude', keys: string[], basic: Rule[]): Limit {
  const rules: Rule[] = []
  const stars: TheoremId[] = []
  for (const key of keys) {
    if (key === 'stars') continue
    const rule = isShortcut(key) ? key : basic.find((rule) => rule === key)
    const star = theorems.find((star) => star.id === key)
    if (rule) rules.push(rule)
    else if (star) stars.push(star.id)
    else throw new Error('Unknown challenge tool ' + key)
  }
  if (stars.length && keys.includes('stars')) throw new Error('Redundant star restriction')
  return { only: mode === 'only', rules, stars: keys.includes('stars') ? 'all' : stars }
}

export function restrictionText(id: string, limit?: Limit) {
  if (!limit) return
  const values: Record<string, string> = {}
  limit.rules.forEach((rule, i) => (values['rule' + i] = lawName(rule)))
  if (limit.stars !== 'all') limit.stars.forEach((star, i) => (values['star' + i] = lawName(star)))
  return storyText('restrictions', id, values)
}

export function restrictTools(limit: Limit | undefined, rules: Set<Rule>, stars: Set<TheoremId>) {
  if (!limit) return
  const keep = limit.only
  for (const rule of rules) {
    if (limit.rules.includes(rule) !== keep) rules.delete(rule)
  }
  for (const star of stars) {
    if ((limit.stars === 'all' || limit.stars.includes(star)) !== keep) stars.delete(star)
  }
}
