import { OPERATORS, parseFormula, type Formula as FitchFormula } from 'fitch-js'

/** Stable postfix keys identify particles in inventories and saved derivations. */
export type Formula = string

const atom = /^[A-Z]$/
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
    node.predicate &&
    atom.test(node.predicate) &&
    !node.terms?.length
  ) {
    return node.predicate
  }
  if (node.type === 'compound' && node.operator && node.right) {
    const token = Object.keys(operators).find((key) => operators[key] === node.operator)
    if (token === '~') return encode(node.right) + token
    if (token && node.left) return encode(node.left) + encode(node.right) + token
  }
  throw new Error('Expected a propositional formula with single-letter atoms.')
}

export function parseFitch(source: string): FitchFormula {
  const notation = source
    .replace(/\s+/g, '')
    .replace(/<->|<>/g, OPERATORS.IFF)
    .replace(/->/g, '>')
    .replace(/[&|>~=]/g, (op) => operators[op])
  return parseFormula(notation)
}

export function parse(source: string): Formula {
  return encode(parseFitch(source))
}

/** Decode the game's postfix keys into the proof checker's formula representation. */
export function toFitchFormula(key: Formula): FitchFormula {
  const stack: FitchFormula[] = []
  for (const token of key) {
    if (atom.test(token)) {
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
  if (operator && atom.test(operator)) return []

  // Walk backward over the right operand until all its inputs are accounted for.
  let cursor = value.length - 1
  let inputs = 1
  while (inputs > 0 && cursor > 0) {
    const token = value.charAt(--cursor)
    if (atom.test(token)) inputs--
    else if (token !== '~') inputs++
  }
  if (cursor <= 0 || inputs !== 0) throw new Error('Malformed particle')
  return [value.slice(0, cursor), value.slice(cursor, -1)]
}

export function constituents(value: Formula): Formula[] {
  return [value, ...parts(value).flatMap(constituents)]
}

export function opposite(value: Formula): Formula {
  return top(value) === '~' ? value.slice(0, -1) : value + '~'
}

export function clash(left: Formula, right: Formula): boolean {
  return left + '~' === right || right + '~' === left
}

export function weight(value: Formula): number {
  return value.replace(/[^A-Z]/g, '').length
}
