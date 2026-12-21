import { parts, top } from '@logic/formula'

// Paths distinguish repeated subformulas.
export interface Component {
  key: string
  path: string
  role: string
}
export function components(f: string) {
  const list: Component[] = []
  function visit(key: string, path: string, role: string) {
    list.push({ key, path, role })
    const op = top(key)
    const roleNames: Record<string, string[]> = {
      '>': ['Nucleus', 'Satellite'],
      '&': ['Bonded', 'Bonded'],
      '|': ['Alternative', 'Alternative'],
      '~': ['Core'],
    }
    const roles = roleNames[op || '']
    for (const [i, p] of parts(key).entries()) visit(p, path + (op === '~' ? 's' : i), roles[i])
  }
  visit(f, '', 'Whole')
  return list
}
