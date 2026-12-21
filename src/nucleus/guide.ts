import { particleName } from '@game/particle-names'
import { formula } from '@render/nucleus'
import type { Formula } from '@logic/formula'
import type { Level } from './levels'
import type { Collection } from './scopes'
import { lessons, laws } from './chapter'
import { doubleShellPair, enclosedExplanation } from './teaching'
import { $, element } from './dom'

export function illustrations(image: (f: Formula) => string) {
  function diagram(body: HTMLElement, keys: string[], named = false) {
    const row = element('div', null, 'example')
    for (const k of keys) {
      if (k === '+' || k === '↔' || k === '→' || k === 'or')
        row.append(element('span', k, 'relation'))
      else {
        const img = new Image()
        img.src = image(k)
        img.alt = formula(k)
        if (named) {
          const sample = element('div', null, 'sample')
          sample.append(img, element('span', particleName(k)))
          row.append(sample)
        } else row.append(img)
      }
    }
    body.append(row)
  }
  function shellPairs(panel: HTMLElement) {
    const pairs = element('div', null, 'shellPairs')
    for (const keys of laws.dn.examples!) diagram(pairs, keys, true)
    panel.append(pairs)
  }

  return { diagram, shellPairs }
}

interface Guide extends ReturnType<typeof illustrations> {
  body: HTMLElement
  level: Level
  goal: Formula | null
  selected?: Formula
  inventory: Collection
  capacity: number
  build: boolean
}

export function renderGuide({
  body,
  level,
  goal,
  selected,
  inventory,
  capacity,
  build,
  diagram,
  shellPairs,
}: Guide) {
  const [brief, solution, ...examples] = lessons[level.title]
  const section = (title: string, text: string) => {
    const node = element('details')
    node.append(element('summary', title), element('p', text))
    body.append(node)
    return node
  }
  body.append(element('p', brief))
  const task = section('Walk me through it', solution)
  for (const keys of examples) diagram(task, keys, true)
  section(
    'Synth',
    'Drag a particle into the field. Drag Invert onto it to reverse its polarity. Pull a ring away to remove one inversion. Undo reverses one change. Reset restores the starting model or clears the field when you’re working freely.',
  )
  if (level.chapter || level.number >= 5 || (build && !level.workshop)) {
    section(
      'Resonance',
      'Drag a second particle onto the first. The first is the nucleus. The second is its satellite. Pull the satellite away to detach it. Either part can hold other particles.',
    )
  }
  if (level.chapter || level.number >= 6 || (build && !level.workshop)) {
    const modes = section(
      'Bond',
      'Bonded particles sit side by side in a common field. Run a Bond alone to separate its parts. You can extract one per run.',
    )
    diagram(modes, ['AB&'], true)
  }
  if (level.chapter || level.number >= 7 || (build && !level.workshop)) {
    const modes = section(
      'Superposition',
      'The particles repel each other and move to opposite edges of the field. To isolate one, collide the Superposition with an inverted copy of the other.',
    )
    diagram(modes, ['AB|', '+', 'A~', '→', 'B'], true)
    section(
      'Changing the structure',
      'Drop a particle on another to choose a form. Hover over each choice to preview it, then click to apply it. Right-click a pair to change its form. Either point selects the pair. Aim at the outer field to change the whole model. Escape cancels.',
    )
  }
  section(
    'Models and samples',
    'Save model keeps a design in the Synth. The particle collection on the left holds samples you can actually fire. The lab issues a fresh collection for each assignment.',
  )
  section(
    'What is a target?',
    'The target is the particle you want to produce. Select Set target to send a model to the upper right of the chamber. You may need several runs to produce it.',
  )
  const shells = section(
    'Inversion',
    'The number in Rho-2 counts inversions around the whole particle. Each reverses its polarity. Rho-2 has the same polarity as Rho. A reaction that needs Rho still requires an exact match. Run Rho-2 alone and extract Rho first.',
  )
  shellPairs(shells)
  if (!level.workshop) {
    section(
      'Inspection',
      'Click a particle or scroll over it to look inside. Click outside it or scroll all the way out to leave. Drag the chamber sideways to turn it.',
    )
    section(
      'The accelerator',
      capacity === 1
        ? 'Drag a sample from your collection onto the dotted track. Release when it lights up, then select Run. You keep the original sample after every experiment.'
        : 'Drag a sample onto the dotted track. Drop a second on the same track to split the beam for a collision. Drag a sample away to unload it. You keep both samples after a run.',
    )
    section(
      'ATLAS',
      'Drag to rotate the detector, even as the tracks appear. Select a bright endpoint to inspect it. If a track forks, select both ends of the same fork. Extract saves one result and ends the run. Leave experiment discards the results.',
    )
  }
  if (!level.intro) {
    section(
      'Direct',
      'To release a satellite, collide the Resonance with an exact copy of its nucleus. For backscatter, use a copy of the satellite with one extra inversion. The nucleus emerges with one extra inversion. Both reactions require an exposed Resonance.',
    )
  }
  if (level.virtuals) {
    const exposed = section(
      'Virtual · Exposed Resonance',
      'Virtual mode needs an exposed nucleus and satellite. Either part may have inversions of its own. Even one inversion around the entire Resonance blocks Virtual mode.',
    )
    const pair = [selected, goal, ...Array.from(inventory.values(), (p) => p.f)].find(
      doubleShellPair,
    )
    if (pair) {
      diagram(exposed, [pair.slice(0, -2), pair], true)
      const row = exposed.lastElementChild!
      row.classList.add('exposure')
      row.firstElementChild!.append(element('small', 'Exposed'))
      row.lastElementChild!.append(element('small', 'Enclosed'))
      exposed.append(element('p', enclosedExplanation(pair)))
    } else if (level.title === 'Relay') {
      diagram(exposed, ['PR>'], true)
    } else {
      diagram(exposed, ['PR>', 'B~A~>'], true)
      exposed.append(
        element('p', 'Kappa has one inversion on each part and none around the whole Resonance.'),
      )
    }
    exposed.append(
      element(
        'p',
        'Select Virtual to introduce a temporary copy of the nucleus. Extract the satellite to complete the full target. The flickering samples from this experiment disappear.',
      ),
    )
  }
  if (!level.intro) {
    if (level.annihilation) {
      const law = section(
        'Annihilation',
        'The eclipse means the chamber is waiting for an annihilation. The particle listed under Product is what you’ll recover afterward. Having it in your collection won’t end the experiment.',
      )
      law.querySelector('summary')!.prepend(element('i', null, 'eclipse'))
      law.append(
        element(
          'p',
          'The chamber supplies the opposite of your target. If the target has an inversion, its opposite has one fewer. Otherwise it has one more.',
        ),
      )
      law.append(
        element(
          'p',
          'Collide any particle with a copy that has one extra outer inversion. Delta and Delta-1 will work, even if you’re after Rho-1. Extract the particle left at the center of ATLAS.',
        ),
      )
    }
    section(
      'Intermediate targets',
      'Choose + Target to open the Synth. Or inspect a particle, click the part you need, then select Set target. Check the model in the Synth and confirm with Set target. Recover it to return to your original experiment. Back cancels the current target.',
    )
    if (level.annihilation)
      section(
        'Nested experiments',
        'The tags above the chamber show the experiments you have open. Work on the last one first. You can use samples from earlier experiments. Only the particle you set out to produce goes back. To use another method while Annihilation is open, set an intermediate target.',
      )
    section(
      'Producing a Bond or Superposition',
      'Set your model as a target. For a Bond, collide its two parts. For a Superposition, run either part alone. Find the whole particle in ATLAS and extract it.',
    )
  }
  if (level.ref) body.append(element('div', 'Logic 2010   ·   Deriv ' + level.ref, 'count'))
  body.append($('musicCredit').content.cloneNode(true))
}
