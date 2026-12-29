import { parts } from '@logic/formula'

export const forms: Record<string, string> = {
  '>': 'Resonance',
  '&': 'Bond',
  '|': 'Superposition',
  '=': 'Symmetry',
}

// Postfix strings are the only state saved. An address refers to a specific
// occurrence, even when two identical particles are in the same model.
export function formulaAt(f: string, path: string): string {
  for (const slot of path) f = slot === 's' ? f.slice(0, -1) : parts(f)[Number(slot)]
  return f
}
export function replaceAt(f: string, path: string, value: string): string {
  if (!path) return value
  if (path[0] === 's') {
    const body = replaceAt(f.slice(0, -1), path.slice(1), value)
    return body ? body + '~' : ''
  }
  const pair = parts(f),
    slot = Number(path[0])
  pair[slot] = replaceAt(pair[slot], path.slice(1), value)
  return pair[0] && pair[1] ? pair.join('') + f.at(-1) : pair.join('')
}
