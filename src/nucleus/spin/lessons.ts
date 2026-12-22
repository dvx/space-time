import { particleName } from '@game/particle-names'
import type { Level } from '../levels'

export interface SpinProgress {
  rho: boolean
  delta: boolean
  layers: number
  tried: string[]
}

export function initialSpin(control: string): SpinProgress {
  return {
    rho: control !== 'spin-resonance',
    delta: control !== 'spin-bond',
    layers: 0,
    tried: [],
  }
}

export interface Reading {
  labels: string[]
  paths: string[]
  rows: string[]
  index: number
}

// forallx Calgary §§9, 11. Order the rows UU, UD, DU, DD.
// The nested Bond has a separate column for the inner inversion.
const tables: Record<string, Omit<Reading, 'index'>> = {
  'spin-bond': {
    labels: ['Rho', 'Delta', particleName('AB&')],
    paths: ['0', '1', 'whole'],
    rows: ['111', '100', '010', '000'],
  },
  'spin-nested': {
    labels: ['Rho', particleName('A~'), 'Delta', particleName('A~B&')],
    paths: ['0s', '0', '1', 'whole'],
    rows: ['1010', '1000', '0111', '0100'],
  },
  'spin-superposition': {
    labels: ['Rho', 'Delta', particleName('AB|')],
    paths: ['0', '1', 'whole'],
    rows: ['111', '101', '011', '000'],
  },
  'spin-resonance': {
    labels: ['Rho', 'Delta', particleName('AB>')],
    paths: ['0', '1', 'whole'],
    rows: ['111', '100', '011', '001'],
  },
}

function inversion(count: number, up: boolean): Reading {
  // The record has room for the core and the three outermost layers.
  const depth = Array.from({ length: count + 1 }, (_, i) => i).filter(
    (i) => i === 0 || i > count - 3,
  )
  return {
    labels: depth.map((i) => particleName('A' + '~'.repeat(i))),
    paths: depth.map((i) => 's'.repeat(count - i) || 'whole'),
    rows: [0, 1].map((row) => depth.map((i) => ((i + row) % 2 ? '0' : '1')).join('')),
    index: up ? 0 : 1,
  }
}

export function readSpin(level: Level, state: SpinProgress) {
  const { rho, delta, layers } = state
  const id = level.control
  const invert = id === 'spin-inversion'
  const table = tables[id]
  const record: Reading | null = table
    ? { ...table, index: (rho ? 0 : 2) + (delta ? 0 : 1) }
    : invert && layers
      ? inversion(layers, rho)
      : null
  const model = invert ? 'A' + '~'.repeat(layers) : level.goal
  const up = record ? record.rows[record.index].endsWith('1') : rho
  const inputs = table ? ['A', 'B'] : ['A']
  const title = particleName(model)
  return {
    title,
    record,
    view: {
      model,
      inputs,
      up,
      spins: [rho, delta],
      invert,
    },
  }
}

// Start with the player's current example, then state the general condition.
export function lesson(level: Level, state: SpinProgress) {
  const { layers, tried } = state
  const { view, record } = readSpin(level, state)
  const row = record?.index
  switch (level.control) {
    case 'spin-atom':
      return tried.length
        ? {
            done: true,
            text: 'Rho is still Rho. Only its spin has changed. Mint means UP and red means DOWN. We usually leave out the field lines when we run experiments.',
          }
        : {
            done: false,
            text: 'Every particle in our universe, from the simplest to the most complicated, has a spin. It’s either UP or DOWN. We can change the spin of a particle. Try it by clicking Rho below.',
          }
    case 'spin-inversion':
      return {
        done: layers >= 2,
        text:
          layers === 0
            ? 'The spin of a particle depends on the spins of its parts and how they’re arranged. Start with a single shell. Drag Invert onto Rho and compare the two columns.'
            : layers === 1
              ? 'Each row shows one possibility. When Rho is UP, Rho-1 is DOWN. When Rho is DOWN, Rho-1 is UP. What happens if we add another shell?'
              : 'Each shell reverses the spin of whatever is inside it. Two reversals restore the original spin. Change Rho’s spin to compare both rows of the spin record.',
      }
    case 'spin-bond':
      return {
        done: view.up,
        text: view.up
          ? 'A Bond is UP if and only if both particles are UP. Try changing the spin of either one.'
          : `Rho and Delta form a Bond called ${particleName(level.goal)}. Each row gives a possible pair of spins and the resulting spin of the Bond. Click the particles below to make the Bond spin UP.`,
      }
    case 'spin-nested':
      return {
        done: view.up,
        text: view.up
          ? 'Rho is DOWN, so Rho-1 is UP. Delta is also UP. Both parts of the Bond are UP, so the Bond is UP.'
          : 'This time the Bond contains Rho-1 and Delta. First work out the spin of Rho-1. Then use that spin and Delta’s to make the Bond spin UP.',
      }
    case 'spin-superposition':
      return {
        done: row === 3,
        text:
          row === 3
            ? 'A Superposition is DOWN only when both particles are DOWN. It’s UP when either one is UP, including when both are UP.'
            : 'Here are Rho and Delta again, this time in Superposition. What happens if just one is UP? Try to make the Superposition spin DOWN.',
      }
    case 'spin-resonance':
      return {
        done: row === 1,
        text:
          row === 1
            ? 'A Resonance is DOWN if and only if its nucleus is UP and its satellite is DOWN. In each of the other three cases it’s UP.'
            : 'In Pion, Rho is the nucleus and Delta is its satellite. Their roles matter. There’s only one case in which Pion is DOWN. Can you find it?',
      }
    default:
      throw new Error('Unknown spin lesson: ' + level.control)
  }
}
