// Inline SVG glyphs for particle operators in tutorial prose so symbols render
// identically across platforms regardless of font coverage.
//   ⚭  Bond (conjunction)        — interlocking rings
//   ○  Superposition (disjunction) — open ring
//   ≡  Equivalence (IFF)         — triple bar
// Shells (inversion) use nested <u> tags styled as stacked gold underlines in base.css.
// Resonances (conditional) use <sup> tags: Rho<sup>Delta</sup>.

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

/** Replace operator glyphs inside text nodes of a sanitized DOM fragment with inline SVGs. */
export function hydrateNotation(root: DocumentFragment): DocumentFragment {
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
