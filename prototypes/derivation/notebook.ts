import { timeline, type Derivation, type BranchKind, type DerivationEvent } from './timeline'
import { identity } from '@game/reactions'
import { particleName as n } from '@game/particle-names'

// Replay the example through the interactive proof engine.
const paths: [BranchKind | string[], string, string][][] = [
  [
    ['cd', 'AE>', 'Construct the Muon. A new track supplies Rho and asks for Lambda.'],
    [['A', 'AB>'], 'B', 'Collide Rho with Pion. Extract Delta and leave it on the cyan track.'],
    [
      'show',
      'BC~&',
      'Inspect Quairson. Select its bonded nucleus, Braulium, and set it as the target.',
    ],
    ['id', 'C~', 'Inspect Braulium. Choose Sigma-1, then Annihilation. This track supplies Sigma.'],
    [
      ['B', 'BCD>>'],
      'CD>',
      'Borrow Delta from the cyan track. Run it with Kaindon to obtain Drazon.',
    ],
    [['C', 'CD>'], 'D', 'Strike Drazon with Sigma to release Tau.'],
    [['C', 'CD~>'], 'D~', 'Use the same Sigma with Millon to produce Tau-1.'],
    [['D', 'D~'], 'C~', 'Collide Tau and Tau-1. Extract Sigma-1 at the center of ATLAS.'],
    [['B', 'C~'], 'BC~&', 'Retrieve Delta from earlier on the cyan track. Bond it to Sigma-1.'],
    [['BC~&', 'BC~&E>'], 'E', 'Collide Braulium with Quairson to recover Lambda.'],
  ],
  [
    ['cd', 'PR>', 'Choose Construct resonance. Start with Rho and recover Lambda.'],
    [['P', 'PQ>'], 'Q', 'Drag Rho and Pion onto the track. Extract Delta.'],
    [['Q', 'QR>'], 'R', 'Run Delta with Kaon. Recover Lambda to complete the Muon.'],
  ],
  [
    ['cd', 'ABA>>', 'Construct the outer Resonance. Rho is now available.'],
    ['cd', 'BA>', 'Construct the inner Resonance. Delta joins Rho on a new track.'],
    [
      ['A'],
      'A',
      'Run Rho from the upper track alone. Extract the unchanged Rho. Delta can stay put.',
    ],
  ],
]
export function solvePath(index: number) {
  const g = timeline(index),
    notes: string[] = []
  for (const [src, target, tip] of paths[index]) {
    const start = g.time
    if (typeof src === 'string') g.open(src, target)
    else {
      const ids = src.map((formula) => {
        const sample = [...g.inventory.values()].find((node) => node.f === formula)
        if (!sample) throw new Error('Missing sample in example solution: ' + formula)
        return identity(sample)
      })
      const row = g.react(ids)
      g.extract(
        ids,
        row.products.findIndex((p) => p.f === target),
      )
    }
    notes[start] = tip
    for (let i = start + 1; i < g.time; i++) {
      const e = g.events[i]
      if (e.kind !== 'close') continue
      notes[i] = 'The track rejoins its parent. ' + n(e.node.f) + ' is now available there.'
    }
  }
  notes[g.time] = 'Experiment complete. The final product is ' + n(g.level.goal) + '.'
  return { g, notes }
}

export function hint(index: number, g: Derivation) {
  const fr = g.current(),
    goal = fr.goal
  const has = (f: string) => [...g.inventory.values()].some((p) => p.f === f)
  const top = fr.id === 0
  if (g.solved)
    return 'Try dragging the chamber right to review your derivation, or choose another experiment.'
  if (top) return paths[index][0][2]
  if (index === 0) {
    if (goal === 'E') {
      if (has('BC~&')) return paths[0][9][2]
      if (!has('B')) return paths[0][1][2]
      return paths[0][2][2]
    }
    if (goal === 'BC~&') {
      if (has('C~')) return paths[0][8][2]
      return paths[0][3][2] + ' Select the inverted particle as a whole.'
    }
    if (goal === 'C~') return 'Start Annihilation on this target. The track will supply Sigma.'
    if (fr.kind === 'id' && fr.target === 'C~') {
      if (!has('B'))
        return 'Run Rho with Pion to obtain Delta. If you cannot find Rho, return to the Resonance track first.'
      if (!has('CD>') && !has('D')) return paths[0][4][2]
      if (!has('D')) return paths[0][5][2]
      return paths[0][has('D~') ? 7 : 6][2]
    }
  } else if (index === 1 && goal === 'R') return paths[1][has('Q') ? 2 : 1][2]
  else if (index === 2) {
    if (goal === 'BA>') return paths[2][1][2]
    if (goal === 'A' && has('A')) return paths[2][2][2]
  }
  if (fr.kind === 'id')
    return 'Find two particles that differ by one outer inversion. If this branch is a dead end, abandon the track to return to the previous experiment.'
  return (
    'Look for ' +
    n(goal || fr.target) +
    ' inside one of the samples. Inspect the part you need to release it, or abandon this track to try another approach.'
  )
}
export function caption(g: Derivation, e?: DerivationEvent) {
  if (!e) return 'Beginning of the experiment'
  if (e.kind === 'open') {
    const fr = g.frames[e.frame]
    return fr.kind === 'show'
      ? 'Intermediate target · ' + n(fr.target)
      : 'Assumed input · ' + n(fr.assumption!.f)
  }
  if (e.kind === 'close') return 'Return · ' + n(e.node.f)
  return (
    e.inputs.map((id) => n(id.replace(/^\?/, '').split(':')[0])).join(' + ') + '  →  ' + n(e.node.f)
  )
}
