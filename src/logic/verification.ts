import { checkProof, RULES, type Formula as FitchFormula, type ProofLine } from 'fitch-js'
import { isFormula, parts, toFitchFormula, type Formula } from './formula'
import {
  assumptionKey,
  derive,
  symmetryDirections,
  type Dependency,
  type ProofNode,
} from './inference'
import { isShortcut, shortcutProofs, type Shortcut } from './shortcuts'
import { theorems, type TheoremId } from './theorems'

export { isFormula as formula } from './formula'

export interface VerificationOptions {
  open?: Formula | readonly (Dependency | Formula)[] | null
  unlocks?: ReadonlySet<string> | null
  laws?: ReadonlySet<TheoremId>
}

const directRules = new Map([
  ['r', RULES.REIT],
  ['mp', RULES.COND_ELIM],
  ['mt', RULES.MT],
  ['mtp', RULES.DS],
  ['adj', RULES.CONJ_INTRO],
  ['s', RULES.CONJ_ELIM],
  ['add', RULES.DISJ_INTRO],
  ['dm', RULES.DEM],
])
const contradiction: FitchFormula = { type: 'splat' }
type Scope = {
  location: number[]
  assumptions: Map<string, number>
  compiled: Map<object, number>
  inputs?: Map<object, number>
}

function requireProof(condition: unknown): asserts condition {
  if (!condition) throw new Error('Malformed derivation')
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/** Translate the game's proof graph to numbered Fitch lines and subproof citations. */
class FitchDerivation {
  readonly lines: ProofLine[] = []
  readonly root: Scope = { location: [], assumptions: new Map(), compiled: new Map() }
  readonly given = new Map<Formula, number>()
  readonly usedOpen = new Set<number>()
  private visiting = new Set<object>()
  private formulas = new Map<Formula, FitchFormula>()

  constructor(
    private unlocks: ReadonlySet<string> | null,
    private laws?: ReadonlySet<TheoremId>,
  ) {}

  decode(key: Formula): FitchFormula {
    const cached = this.formulas.get(key)
    if (cached) return cached
    const formula = toFitchFormula(key)
    this.formulas.set(key, formula)
    return formula
  }

  line(
    scope: Scope,
    f: Formula | FitchFormula,
    rule: string,
    citations: number[] = [],
    ...ranges: [number, number][]
  ): number {
    const lineNum = this.lines.length + 1
    this.lines.push({
      lineNum,
      formula: typeof f === 'string' ? this.decode(f) : f,
      rule,
      citations,
      subproofs: ranges.map(([start, end]) => ({ start, end })),
      depth: scope.location.length,
      location: scope.location,
      issues: [],
    })
    return lineNum
  }

  private branch(parent: Scope, assumption: Formula, track?: number) {
    const scope: Scope = {
      location: [...parent.location, this.lines.length + 1],
      assumptions: new Map(parent.assumptions),
      compiled: new Map(),
      inputs: parent.inputs,
    }
    const start = this.line(scope, assumption, RULES.HYPOTHESIS)
    // A previous result from this track has its own copy of the assumption.
    scope.assumptions.set(assumptionKey(assumption, track), start)
    return { scope, start }
  }

  private introduceDoubleNegation(parent: Scope, f: Formula, input: number): number {
    const { scope, start } = this.branch(parent, f + '~')
    const end = this.line(scope, contradiction, RULES.CONTRA_INTRO, [input, start])
    return this.line(parent, f + '~~', RULES.NEG_INTRO, [], [start, end])
  }

  // Fitch derives a direction by assuming its input, then using either
  // the Symmetry itself (extraction) or a supplied Resonance (formation).
  private direction(
    parent: Scope,
    conditional: Formula,
    input: number,
    elimination: typeof RULES.BICOND_ELIM | typeof RULES.COND_ELIM,
  ): [number, number] {
    requireProof(conditional.endsWith('>'))
    const [from, to] = parts(conditional)
    const { scope, start } = this.branch(parent, from)
    const end = this.line(scope, to, elimination, [input, start])
    return [start, end]
  }

  // Rebuild the exact earned step. Local subproofs cite the original input lines,
  // even when a local assumption has the same shape as a loaded particle.
  private shortcut(
    scope: Scope,
    rule: Shortcut,
    target: Formula,
    args: unknown[],
    citations: number[],
  ): number {
    requireProof(!this.unlocks || this.unlocks.has(rule))
    const inputs = new Map<object, number>()
    const samples = args.map((arg, i) => {
      requireProof(record(arg) && typeof arg.f === 'string')
      const sample = derive(arg.f, 'pr')
      inputs.set(sample, citations[i])
      return sample
    })
    let proof: ProofNode | undefined
    shortcutProofs(
      samples,
      (candidate) => candidate === rule,
      (_, result) => {
        if (result.f === target) proof = result
      },
    )
    requireProof(proof)
    return this.compile(proof, { ...scope, inputs, compiled: new Map() })
  }

  private discharge(
    parent: Scope,
    rule: 'cd' | 'id',
    target: Formula,
    assumption: Formula,
    args: unknown[],
    track?: number,
  ): number {
    requireProof(args.length === (rule === 'cd' ? 1 : 2))
    const { scope, start } = this.branch(parent, assumption, track)
    const citations = args.map((argument) => this.compile(argument, scope))
    if (rule === 'id') {
      requireProof(target === assumption + '~')
      const end = this.line(scope, contradiction, RULES.CONTRA_INTRO, citations)
      return this.line(parent, target, RULES.NEG_INTRO, [], [start, end])
    }
    let end = citations[0]
    const result = this.lines[end - 1]
    // Repeat the hypothesis or an inherited line as the local conclusion.
    if (end === start || result.location !== scope.location || end !== this.lines.length) {
      requireProof(result.formula)
      end = this.line(scope, result.formula, RULES.REIT, [end])
    }
    return this.line(parent, target, RULES.COND_INTRO, [], [start, end])
  }

  private translate(node: Record<string, unknown>, scope: Scope): number {
    const { f, rule, args = [], assume, track } = node
    requireProof(typeof f === 'string' && typeof rule === 'string' && Array.isArray(args))
    requireProof(
      track === undefined ||
        (typeof track === 'number' && Number.isSafeInteger(track) && track > 0),
    )
    if (rule === 'cd' || rule === 'id') {
      requireProof(typeof assume === 'string')
      return this.discharge(scope, rule, f, assume, args, track)
    }
    requireProof(assume === undefined && (rule === 'ass' || track === undefined))

    if (rule === 'star') {
      const template = theorems.find(({ id }) => id === node.law)
      const { models } = node
      requireProof(template && this.laws?.has(template.id) && args.length === 0)
      requireProof(Array.isArray(models) && models.length === template.slots.length)
      requireProof(models.every((model) => isFormula(model) && !/[UXYZ]/.test(model)))
      const proof = template.build(models[0], models[1], models[2])
      requireProof(proof.f === f && !proof.deps.length)
      // Like a shortcut, expand only the registered proof. A star has no
      // inputs and cannot inherit the player's open assumptions.
      return this.compile(proof, {
        location: scope.location,
        assumptions: new Map(),
        compiled: new Map(),
        inputs: new Map(),
      })
    }

    if (rule === 'pr' || rule === 'ass') {
      requireProof(args.length === 0)
      const key = assumptionKey(f, track)
      const line = rule === 'pr' ? this.given.get(f) : scope.assumptions.get(key)
      requireProof(line !== undefined)
      if (rule === 'ass' && line === this.root.assumptions.get(key)) this.usedOpen.add(line)
      return line
    }

    const citations = args.map((argument) => this.compile(argument, scope))
    if (isShortcut(rule)) return this.shortcut(scope, rule, f, args, citations)
    if (rule === 'dm' || rule === 'cases' || rule === 'be' || rule === 'cb')
      requireProof(scope.inputs || !this.unlocks || this.unlocks.has(rule))
    if (rule === 'be') {
      requireProof(args.length === 1 && record(args[0]) && typeof args[0].f === 'string')
      requireProof(symmetryDirections(args[0].f).includes(f))
      const proof = this.direction(scope, f, citations[0], RULES.BICOND_ELIM)
      return this.line(scope, f, RULES.COND_INTRO, [], proof)
    }
    if (rule === 'cb' || rule === 'cases') {
      const offset = rule === 'cases' ? 1 : 0
      requireProof(citations.length === offset + 2)
      const proofs = args.slice(offset).map((arg, i) => {
        requireProof(record(arg) && typeof arg.f === 'string')
        return this.direction(scope, arg.f, citations[i + offset], RULES.COND_ELIM)
      })
      return rule === 'cases'
        ? this.line(scope, f, RULES.DISJ_ELIM, [citations[0]], ...proofs)
        : this.line(scope, f, RULES.BICOND_INTRO, [], ...proofs)
    }
    if (rule === 'dn') {
      requireProof(args.length === 1 && record(args[0]) && typeof args[0].f === 'string')
      const premise = args[0].f
      if (f === premise + '~~') return this.introduceDoubleNegation(scope, premise, citations[0])
      return this.line(scope, f, RULES.DNE, citations)
    }

    const fitchRule = directRules.get(rule)
    requireProof(fitchRule)
    return this.line(scope, f, fitchRule, citations)
  }

  compile(node: unknown, scope = this.root): number {
    requireProof(record(node) && !this.visiting.has(node))
    const cached = scope.compiled.get(node) ?? scope.inputs?.get(node)
    if (cached !== undefined) return cached
    this.visiting.add(node)
    const line = this.translate(node, scope)
    this.visiting.delete(node)
    scope.compiled.set(node, line)
    return line
  }
}

export function verify(
  tree: unknown,
  premises: readonly Formula[],
  goal: Formula,
  { open = null, unlocks = null, laws }: VerificationOptions = {},
): boolean {
  try {
    if (!record(tree) || tree.f !== goal || !Array.isArray(premises)) return false
    const expected = typeof open === 'string' ? [open] : (open ?? [])
    if (!Array.isArray(expected)) return false
    const proof = new FitchDerivation(unlocks, laws)
    for (const premise of new Set(premises)) {
      if (!isFormula(premise)) return false
      proof.given.set(premise, proof.line(proof.root, premise, RULES.PREMISE))
    }
    // Open dependencies are premises of this partial derivation.
    for (const hypothesis of expected) {
      const { f, track }: Dependency =
        typeof hypothesis === 'string' ? { f: hypothesis } : hypothesis
      if (!isFormula(f)) return false
      const key = assumptionKey(f, track)
      if (proof.root.assumptions.has(key)) return false
      proof.root.assumptions.set(key, proof.line(proof.root, f, RULES.PREMISE))
    }
    const numPremises = proof.lines.length
    proof.compile(tree)
    if (proof.usedOpen.size !== expected.length) return false
    return checkProof({ lines: proof.lines, numPremises, conclusion: proof.decode(goal) }).isValid
  } catch {
    return false
  }
}
