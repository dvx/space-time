import { OPERATORS, parseFormula, type Formula as FitchFormula } from 'fitch-js'

/** Stable postfix keys identify particles in inventories and saved derivations. */
export type Formula = string

export const playableAtoms = 'ABCDE'
// Detector clouds (U) and unfilled theorem slots (XYZ) only exist in previews.
// Layout and size calculations count them as atoms. Proofs cannot contain them.
const shapeAtoms = playableAtoms + 'UXYZ'
export const particleLimits = { length: 180, atoms: 48, inversions: 12 } as const
const excessInversions = '~'.repeat(particleLimits.inversions + 1)

const operators: Record<string, string> = {
  '~': OPERATORS.NOT,
  '&': OPERATORS.AND,
  '|': OPERATORS.OR,
  '>': OPERATORS.IMPLIES,
  '=': OPERATORS.IFF,
}

function encode(node: FitchFormula): Formula {
  if (
    node.type === 'atomic' &&
    node.predicate?.length === 1 &&
    playableAtoms.includes(node.predicate) &&
    !node.terms?.length
  ) {
    return node.predicate
  }
  if (node.type === 'compound' && node.operator && node.right) {
    const token = Object.keys(operators).find((key) => operators[key] === node.operator)
    if (token === '~') return encode(node.right) + token
    if (token && node.left) return encode(node.left) + encode(node.right) + token
  }
  throw new Error('Expected a propositional formula using atoms ' + playableAtoms + '.')
}

export function parse(source: string): Formula {
  const notation = source
    .replace(/\s+/g, '')
    .replace(/<->|<>/g, OPERATORS.IFF)
    .replace(/->/g, '>')
    .replace(/[&|>~=]/g, (op) => operators[op])
  return encode(parseFormula(notation))
}

/** Decode the game's postfix keys into the proof checker's formula representation. */
export function toFitchFormula(key: Formula): FitchFormula {
  const stack: FitchFormula[] = []
  for (const token of key) {
    if (playableAtoms.includes(token)) {
      stack.push({ type: 'atomic', predicate: token, terms: [] })
      continue
    }
    const right = stack.pop()
    const operator = operators[token]
    if (!right || !operator) throw new Error('Malformed formula')
    if (token === '~') {
      stack.push({ type: 'compound', operator, right })
    } else {
      const left = stack.pop()
      if (!left) throw new Error('Malformed formula')
      stack.push({ type: 'compound', operator, left, right })
    }
  }
  if (stack.length !== 1) throw new Error('Malformed formula')
  return stack[0]
}

export function isFormula(value: unknown): value is Formula {
  if (typeof value !== 'string') return false
  try {
    toFitchFormula(value)
    return true
  } catch {
    return false
  }
}

export function top(value: Formula): string | undefined {
  return value.at(-1)
}

/** Split only the outermost connective. */
export function parts(value: Formula): Formula[] {
  const operator = top(value)
  if (operator === '~') return [value.slice(0, -1)]
  if (operator && shapeAtoms.includes(operator)) return []

  // Walk backward over the right operand until all its inputs are accounted for.
  let cursor = value.length - 1
  let inputs = 1
  while (inputs > 0 && cursor > 0) {
    const token = value.charAt(--cursor)
    if (shapeAtoms.includes(token)) inputs--
    else if (token !== '~') inputs++
  }
  if (cursor <= 0 || inputs !== 0) throw new Error('Malformed particle')
  return [value.slice(0, cursor), value.slice(cursor, -1)]
}

export function constituents(value: Formula): Formula[] {
  return [value, ...parts(value).flatMap(constituents)]
}

export function clash(left: Formula, right: Formula): boolean {
  return left + '~' === right || right + '~' === left
}

/** Reserve one atom and its connector when the second half is still blank. */
export function particleLimit(value: Formula, reservePair = false) {
  if (value.length + (reservePair ? 2 : 0) > particleLimits.length) return 'size'
  let atoms = reservePair ? 1 : 0
  for (const token of value) {
    if (shapeAtoms.includes(token) && ++atoms > particleLimits.atoms) return 'size'
  }
  if (value.includes(excessInversions)) return 'inversions'
}

export function fitsParticle(value: Formula, reservePair = false) {
  return !particleLimit(value, reservePair)
}
