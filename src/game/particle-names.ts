// The two sets of exercise letters use the same five particle species.
const aliases: Record<string, string> = { P: 'A', Q: 'B', R: 'E', S: 'D', T: 'C' }
const species: Record<string, string> = { A: 'Rho', B: 'Delta', C: 'Sigma', D: 'Tau', E: 'Lambda' }

// Name generation based on internal structure
const catalogue: Record<string, string> = {
  // Names used verbatim in dialogue and the law guide.
  'AB&': 'Zeinnium',
  'A~B|': 'Plixite',
  'ABA&>': 'Teson',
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
  // Keep the two different inputs to Scatter in 9.10 distinguishable.
  'AB>A>A>': 'Tachyon',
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
const starts = 'B Br C D Dr F Fl G H K L M N P Pl Pr Qu R S Sh T Tr V X Z'.split(' ')
const vowels = 'a e i o u ai au ei'.split(' ')
const middles = ['', 'ra', 'le', 'vi']
const tails = 'l ll m n nn p r s t tr v x z nd nt rs'.split(' ')
const reserved = new Set([...Object.values(species), ...Object.values(catalogue)])

// For player-built compounds, choose a short stem from the entire expression.
// The outer connector supplies the ending. Even a published name is only a label,
// so matching particles and storing discoveries must always use the formula.
function compound(body: string) {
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
    const start = pick(starts) + pick(vowels)
    const tail = pick(tails)
    // Keep simple pairs short. Larger structures can take one extra syllable.
    const middle = body.length > 3 ? pick(middles) : ''
    label = start + middle + tail + endings[body.slice(-1)]
  } while (reserved.has(label))
  return label
}
export function particleName(key: string) {
  const base = key.replace(/~+$/, '')
  const count = key.length - base.length
  const body = base.replace(/[P-T]/g, (c) => aliases[c])
  const name = species[body] ?? catalogue[body] ?? compound(body)
  return count ? name + '-' + count : name
}
