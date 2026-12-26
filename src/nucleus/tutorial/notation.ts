// Inline particle notation rendered from logic formulas (via fitch-js) so
// quests, hints, walkthroughs, dialogue and UI all display particles the same way.
//   ⚭  Bond (conjunction)        — interlocking rings
//   ○  Superposition (disjunction) — open ring
//   ≡  Equivalence (IFF)         — triple bar
// Shells (inversion) use nested <u> tags styled as stacked gold underlines in base.css.
// Resonances (conditional) use <sup> tags: Rho<sup>Delta</sup>.

import { OPERATORS, parseFormula, type Formula as FitchFormula } from 'fitch-js'
import { particleName } from '@game/particle-names'
import { isFormula, toFitchFormula } from '@logic/formula'

const SVG_NS = 'http://www.w3.org/2000/svg'

interface GlyphSpec {
  cls: string
  label: string
  viewBox: string
  render(svg: SVGSVGElement): void
}

function svgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string>,
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag)
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v)
  return el
}

const GLYPHS: Record<string, GlyphSpec> = {
  '⚭': {
    cls: 'p-sym p-bond',
    label: 'Bond',
    viewBox: '0 0 22 14',
    render(svg) {
      svg.append(
        svgEl('circle', { cx: '7.5', cy: '7', r: '5' }),
        svgEl('circle', { cx: '14.5', cy: '7', r: '5' }),
      )
    },
  },
  '○': {
    cls: 'p-sym p-super',
    label: 'Superposition',
    viewBox: '0 0 14 14',
    render(svg) {
      svg.append(svgEl('circle', { cx: '7', cy: '7', r: '5' }))
    },
  },
  '≡': {
    cls: 'p-sym p-iff',
    label: 'Equivalence',
    viewBox: '0 0 15 14',
    render(svg) {
      svg.append(
        svgEl('path', { d: 'M1.5 3.5h12M1.5 7h12M1.5 10.5h12' }),
      )
    },
  },
}

const SYMBOL_RE = /([⚭○≡])/g

const ASCII_OPS: Record<string, string> = {
  '~': OPERATORS.NOT,
  '&': OPERATORS.AND,
  '|': OPERATORS.OR,
  '>': OPERATORS.IMPLIES,
}

const BINARY_GLYPHS: Partial<Record<string, keyof typeof GLYPHS>> = {
  [OPERATORS.AND]: '⚭',
  [OPERATORS.OR]: '○',
  [OPERATORS.IFF]: '≡',
}

export function makeGlyph(symbol: keyof typeof GLYPHS): SVGSVGElement {
  const spec = GLYPHS[symbol]
  const svg = svgEl('svg', {
    class: spec.cls,
    viewBox: spec.viewBox,
    role: 'img',
    'aria-label': spec.label,
  })
  spec.render(svg)
  return svg
}

function validateAst(node: FitchFormula): boolean {
  if (node.type === 'atomic')
    return !!(node.predicate && /^[A-EP-T]$/.test(node.predicate) && !node.terms?.length)
  if (node.type === 'compound' && node.operator && node.right) {
    if (node.operator === OPERATORS.NOT) return validateAst(node.right)
    if (node.left && (node.operator === OPERATORS.IMPLIES || node.operator in BINARY_GLYPHS))
      return validateAst(node.left) && validateAst(node.right)
  }
  return false
}

/** Parse either an infix logic expression (`A & B`, `B -> (A & B)`, `A <-> B`, `~~A`)
 *  or an internal postfix Formula key (`AB&`, `BAB&>`, `A~~`) via fitch-js. */
function parseParticleAst(source: string): FitchFormula | null {
  const trimmed = source.trim()
  if (!trimmed) return null
  if (isFormula(trimmed)) return toFitchFormula(trimmed)
  try {
    const normalized = String(trimmed)
      .replace(/\s+/g, '')
      .replace(/<->|<>/g, OPERATORS.IFF)
      .replace(/->/g, OPERATORS.IMPLIES)
      .replace(/[&|>~]/g, (op: string) => ASCII_OPS[op])
    const ast = parseFormula(normalized)
    return validateAst(ast) ? ast : null
  } catch {
    return null
  }
}

function buildAst(node: FitchFormula, parentOp?: string, isLeft = false): DocumentFragment {
  const frag = document.createDocumentFragment()
  if (node.type === 'atomic' && node.predicate) {
    frag.append(document.createTextNode(particleName(node.predicate)))
    return frag
  }
  if (node.type === 'compound' && node.operator && node.right) {
    if (node.operator === OPERATORS.NOT) {
      const u = document.createElement('u')
      u.append(buildAst(node.right, OPERATORS.NOT))
      frag.append(u)
      return frag
    }
    const op = node.operator
    const left = node.left!
    if (op === OPERATORS.IMPLIES) {
      const wrapNucleus = left.type === 'compound' && left.operator !== OPERATORS.NOT
      if (wrapNucleus) frag.append(document.createTextNode('('))
      frag.append(buildAst(left, op, true))
      if (wrapNucleus) frag.append(document.createTextNode(')'))
      const sup = document.createElement('sup')
      sup.append(buildAst(node.right, op, false))
      frag.append(sup)
      return frag
    }
    const glyph = BINARY_GLYPHS[op]
    if (glyph) {
      const wrapSelf =
        parentOp != null &&
        parentOp !== OPERATORS.NOT &&
        parentOp !== OPERATORS.IMPLIES &&
        (parentOp !== op || !isLeft)
      if (wrapSelf) frag.append(document.createTextNode('('))
      frag.append(
        buildAst(left, op, true),
        document.createTextNode(' '),
        makeGlyph(glyph),
        document.createTextNode(' '),
        buildAst(node.right, op, false),
      )
      if (wrapSelf) frag.append(document.createTextNode(')'))
      return frag
    }
  }
  return frag
}

/** Render a logic formula (infix like `B -> (A & B)` or postfix like `BAB&>`)
 *  into consistent inline particle notation wrapped in `<span class="p-expr">`. */
export function renderParticle(source: string): HTMLSpanElement | null {
  const ast = parseParticleAst(source)
  if (!ast) return null
  const el = document.createElement('span')
  el.className = 'p-expr'
  el.append(buildAst(ast))
  return el
}

/** Extract accessible text from a rendered tutorial/dialogue container,
 *  preserving inline SVG operator labels instead of dropping them. */
export function notationText(root: Node): string {
  let out = ''
  for (const child of root.childNodes) {
    if (child.nodeType === Node.TEXT_NODE) out += child.nodeValue ?? ''
    else if (child instanceof SVGSVGElement && child.classList.contains('p-sym'))
      out += child.getAttribute('aria-label') ?? ''
    else if (child instanceof Element) {
      if (child.tagName === 'P' && out) out += ' '
      out += notationText(child)
    }
  }
  return out.replace(/\s+/g, ' ').trim()
}

/** Replace `<code>formula</code>` spans and raw operator glyphs inside a sanitized
 *  DOM fragment with consistent inline particle notation and SVG glyphs. */
export function hydrateNotation(root: DocumentFragment): DocumentFragment {
  for (const code of [...root.querySelectorAll('code')]) {
    const rendered = renderParticle(code.textContent ?? '')
    if (rendered) code.replaceWith(rendered)
    else if (import.meta.env.DEV)
      throw new Error('Invalid particle formula in tutorial markup: `' + code.textContent + '`')
  }
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const targets: Text[] = []
  let node: Node | null
  while ((node = walker.nextNode())) {
    if (node.nodeValue && /[⚭○≡]/.test(node.nodeValue)) targets.push(node as Text)
  }
  for (const text of targets) {
    const parts = text.nodeValue!.split(SYMBOL_RE)
    const frag = document.createDocumentFragment()
    for (const part of parts) {
      if (!part) continue
      if (part in GLYPHS) frag.append(makeGlyph(part as keyof typeof GLYPHS))
      else frag.append(document.createTextNode(part))
    }
    text.replaceWith(frag)
  }
  return root
}
