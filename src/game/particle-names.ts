import { parts } from '@logic/formula'

// The two sets of exercise letters use the same five particle species.
const aliases: Record<string, string> = { P: 'A', Q: 'B', R: 'E', S: 'D', T: 'C' }
const species: Record<string, string> = { A: 'Rho', B: 'Delta', C: 'Sigma', D: 'Tau', E: 'Lambda' }

// Authored particle names, including those used in dialogue.
const catalogue: Record<string, string> = {
  'AB&': 'Zeinnium',
  'AB>': 'Pion',
  'BE>': 'Kaon',
  'AE>': 'Muon',
  'B~A~>': 'Kappa',
  'AB~>': 'Axion',
  'B~A~>C>': 'Meson',
  'CAB>>': 'Cascade',
  'CA~>': 'Zeta',
  'AA>': 'Gamma',
  'BA>': 'Omega',
  'ABA>>': 'Theta',
  'AB>B>': 'Gluon',
  'AAB>B>>': 'Boson',
  'BC>': 'Photon',
  'AC>': 'Beta',
  'BC>AC>>': 'Psi',
  'AB>BC>AC>>>': 'Orion',
  'EB~>': 'Lepton',
  'ABE>>': 'Quark',
  'BE>D>': 'Hadron',
  'AB>A~>': 'Neon',
  'AE~>': 'Higgs',
  'AE~>B>': 'Helix',
  'ED~>': 'Proton',
  'BD~>': 'Nova',
}

const endings: Record<string, string> = { '&': 'ium', '|': 'ite', '>': 'on', '=': 'ino' }
const starts = 'B Br C D Dr F Fl G H K L M N'.split(' ')
const reversedStarts = 'P Pl Pr Qu R S Sh T Tr V X Z'.split(' ')
const vowels = 'a e i o u ai au ei'.split(' ')
const middles = ['', 'ra', 'le', 'vi']
const tails = 'l ll m n nn p r s t tr v x z nd nt rs'.split(' ')
const reserved = new Set([...Object.values(species), ...Object.values(catalogue)])

// For player-built compounds, choose a short stem from the entire expression.
// The outer connector supplies the ending. Even a published name is only a label,
// so matching particles and storing discoveries must always use the formula.
function compound(body: string) {
  // Swapping distinct operands must change the name, even if every other
  // syllable matches. Compare their canonical formula keys.
  const [left, right] = parts(body)
  const initials = left > right ? reversedStarts : starts
  let seed = 2166136261
  for (const c of body) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619)
  function pick(bank: string[]) {
    seed = (seed + 0x9e3779b9) | 0
    let n = Math.imul(seed ^ (seed >>> 16), 0x21f0aaad)
    n = Math.imul(n ^ (n >>> 15), 0x735a2d97)
    return bank[((n ^ (n >>> 15)) >>> 0) % bank.length]
  }
  let label
  do {
    const start = pick(initials) + pick(vowels)
    const tail = pick(tails)
    // Keep simple pairs short. Larger structures can take one extra syllable.
    const middle = body.length > 3 ? pick(middles) : ''
    label = start + middle + tail + endings[body.slice(-1)]
  } while (reserved.has(label))
  return label
}

// Resolve clashes for all formulas with one or two operations in a fixed
// order. Gameplay only reads the resulting catalogue, regardless of save.
function pairs(left: string[], right: string[]) {
  const keys: string[] = []
  for (const a of left)
    for (const b of right) for (const op of Object.keys(endings)) keys.push(a + b + op)
  return keys
}
const atoms = Object.keys(species)
const simple = pairs(atoms, atoms)
const operands = [...simple, ...atoms.map((atom) => atom + '~')]
for (const body of [...simple, ...pairs(atoms, operands), ...pairs(operands, atoms)]) {
  if (catalogue[body]) continue
  catalogue[body] = compound(body)
  reserved.add(catalogue[body])
}

const dashDepth = 5
const withoutShells = (key: string) => key.replace(/~+$/, '')

function reachesDepth(key: string, remaining: number): boolean {
  return (
    remaining === 0 || parts(withoutShells(key)).some((part) => reachesDepth(part, remaining - 1))
  )
}

function generatedName(body: string) {
  const name = compound(body)
  // Use one branch's stem so even the deepest particles have only two words.
  const branch = parts(body).find((part) => reachesDepth(part, dashDepth - 1))
  if (!branch) return name
  const prefix = withoutShells(branch)
  return (catalogue[prefix] ?? compound(prefix)) + '-' + name
}

export function particleName(key: string) {
  const base = withoutShells(key)
  const count = key.length - base.length
  const body = base.replace(/[P-T]/g, (c) => aliases[c])
  if (!body || /[UXYZ]/.test(body)) return '未確定'
  const name = species[body] ?? catalogue[body] ?? generatedName(body)
  return count ? name + '-' + count : name
}
