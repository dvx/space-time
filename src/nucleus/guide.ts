import { particleName } from '@game/particle-names'
import type { Formula } from '@logic/formula'
import type { Level } from './levels'
import type { Collection } from './scopes'
import { lessons, laws } from './chapter'
import { doubleShellPair, enclosedExplanation } from './teaching'
import { $, element, lessonParagraph } from './dom'

export function illustrations(icon: (f: Formula) => HTMLCanvasElement) {
  function diagram(body: HTMLElement, keys: string[], named = false) {
    const row = element('div', null, 'example')
    for (const k of keys) {
      if (k === '+' || k === '↔' || k === '→' || k === 'or')
        row.append(element('span', k, 'relation'))
      else {
        const particle = icon(k)
        if (named && !/[XYZ]/.test(k)) {
          const sample = element('div', null, 'sample')
          sample.append(particle, element('span', particleName(k)))
          row.append(sample)
        } else row.append(particle)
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
    node.append(element('summary', title), lessonParagraph(text))
    body.append(node)
    return node
  }
  body.append(lessonParagraph(brief))
  const task = section('Walk me through it', solution)
  for (const keys of examples) diagram(task, keys, true)
  if (level.analysis) {
    // forallx Calgary §11. Each row gives one possible assignment.
    if (!level.control.startsWith('meta-') && level.control !== 'spin-atom')
      section(
        'Spin record',
        'Each row gives one possible arrangement of spins. The outlined row shows the one in the field. Read from the parts on the left to the whole particle on the right.',
      )
    return
  }
  if (level.workshop) return
  if (level.virtuals) {
    // forallx Calgary §§17.4–5. Open a subproof with one assumption.
    const start = section(
      'Virtual experiments',
      'Suppose we had one more particle. What could we make with it? Leave the track empty and select **Run**. Extract a suggestion in BOOM to start a new track with a **virtual particle**.',
    )
    start.append(
      lessonParagraph(
        'To choose your own virtual particle, inspect the cloud marked **未確定**. Select **Materialize**, build any particle in the Synth and select **Materialize** again. Back in BOOM, choose **Extract**.',
      ),
    )
    const finish = section(
      'Making a Resonance',
      'The virtual particle that started the track can serve as the nucleus. Any sample available on that track can serve as the satellite. Run your choice of satellite alone.',
    )
    finish.append(
      lessonParagraph(
        'Inspect the whole Resonance in BOOM. Choose **Extract** to send it up one track. The virtual particle stays on its own track.',
      ),
    )
    if (level.title === 'Echo symmetry') {
      finish.append(
        lessonParagraph(
          'Gamma has Rho in both places. Start a track with virtual Rho, run Rho alone and extract Gamma.',
        ),
      )
      diagram(finish, ['AA>'], true)
    }
    const tracks = section(
      'Switching tracks',
      'Click a track or its number in the palette to visit it. Press ↑ to visit its parent or ↓ to enter a branch. Scroll to look around the orbit.',
    )
    tracks.append(
      lessonParagraph(
        'The numbers in the palette match the tracks. Follow the forks back to the original track. You can use any sample along that path. The other samples are dimmed.',
      ),
      lessonParagraph(
        'To make another Resonance on the same track, visit it and start another run. You keep everything you extracted earlier.',
      ),
    )
  }
  if (build || level.superposition) {
    section(
      'Synth',
      'Drag a particle into the field. Drag Invert onto it to reverse its spin. Pull a ring away to remove one inversion. Undo reverses one change. Reset restores the starting model.',
    )
    section(
      'Changing the structure',
      'Drop a particle on another to choose a form. Hover over each choice to preview it, then click to apply it. Right-click a pair to change its form. Aim at the outer field to change the whole model. Escape cancels.',
    )
    // QED 3.1(a) separates the Formulas window from the root environment.
    section(
      'Models and samples',
      'You can model any particle in the Synth. Saving a model lets you use its shape again. To run a sample, you need it in your collection on the left.',
    )
  }
  if (capacity > 1) {
    const bond = section(
      'Bond',
      'Collide any two samples to make a Bond. Two different samples give a Bond in each order. Run a Bond alone to separate its parts. You can extract one result per run.',
    )
    diagram(bond, ['AB&'], true)
  }
  if (level.superposition) {
    // QED 3.1(a). One premise suffices in either order.
    const pair = section(
      'Making a Superposition',
      'Suppose we have Rho. We can make a Superposition of Rho and Delta with just a model of Delta. We can also make the Superposition in the opposite order.',
    )
    diagram(pair, ['AB|', 'or', 'BA|'], true)
    pair.append(
      lessonParagraph(
        'Run Rho alone. Look for the two forks with Rho on one side and a cloud on the other. Hover to find **Rho + 未確定**, then click either arm.',
      ),
      lessonParagraph(
        'Choose **Materialize**. In the Synth, drag Delta onto the cloud. The outer ring and Rho stay in place. Choose **Materialize** again to inspect the Superposition, then **Extract** to keep it. Returning to the full BOOM display discards your model.',
      ),
    )
    const resolution = section(
      'Resolution',
      'To isolate one part of a Superposition, collide it with an inverted copy of the other part.',
    )
    diagram(resolution, ['AB|', '+', 'A~', '→', 'B'], true)
  }
  section(
    'What is a target?',
    level.virtuals
      ? 'On a suggested Resonance track, the display shows the satellite you need. On a track you designed, it shows the virtual nucleus. You can choose any satellite.'
      : 'The target on the right is the particle you want to produce. Click it to see its structure. You may need several runs to produce it.',
  )
  if (level.control !== 'beam') {
    section(
      'Recirculation',
      'Run any sample alone. One of the particles in BOOM is the sample you put in, unchanged.',
    )
    const shells = section(
      'Inversion',
      'The number in Rho-2 counts the shells around Rho. Each reverses its spin. Rho-2 has the same spin as Rho. If a reaction needs Rho, run Rho-2 alone and extract Rho first.',
    )
    shellPairs(shells)
  }
  section(
    'Inspection',
    'Click a particle or scroll over it to look inside. Click outside it or scroll all the way out to leave. Drag the chamber sideways to turn it.',
  )
  section(
    'The accelerator',
    capacity === 1
      ? 'Drag a sample from your collection onto the dotted track. Release when it lights up, then select Run.'
      : 'Drag a sample onto the dotted track. Drop a second on the same track to split the beam for a collision. Drag a sample away to unload it. You keep both samples after a run.',
  )
  section(
    'BOOM',
    level.control === 'beam'
      ? 'The Branching Outcome Observation Matrix shows what the accelerator produced. Click a bright spot to inspect the particle. Select Extract to add it to your collection.'
      : 'BOOM stands for Branching Outcome Observation Matrix. Drag to rotate the display. Click a fork or scroll in to inspect it. **Extract** keeps one result and ends the run.',
  )
  if (level.virtuals || ['Resonant transfer', 'Backscatter', 'Isolation'].includes(level.title)) {
    section(
      'Releasing a particle',
      'To release a satellite, collide the Resonance with an exact copy of its nucleus. For backscatter, use a copy of the satellite with one extra inversion. The nucleus emerges with one extra inversion. Both reactions require an exposed Resonance.',
    )
  }
  if (level.virtuals) {
    const exposed = section(
      'Exposed Resonances',
      'BOOM suggests the nucleus when your target is an exposed Resonance. Either part can have inversions of its own. An inversion around the whole Resonance hides both.',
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
    } else if (level.title === 'Under the hypothesis' || level.title === 'Relay') {
      diagram(exposed, [level.goal], true)
    } else {
      diagram(exposed, ['PR>', 'B~A~>'], true)
      exposed.append(
        element('p', 'Kappa has one inversion on each part and none around the whole Resonance.'),
      )
    }
  }
  if (level.annihilation) {
    const law = section(
      'Annihilation',
      'What if the opposite of your target led to a contradiction? Select **Run** with an empty track. Inspect the suggestion marked **Annihilation** and choose **Extract**.',
    )
    law.querySelector('summary')!.prepend(element('i', null, 'annihilationIcon'))
    law.append(
      element(
        'p',
        'If your target has an outer inversion, its opposite has one fewer. Otherwise it has one more.',
      ),
    )
    law.append(
      lessonParagraph(
        'The explosion marks the goal. Find a particle and its opposite. Delta and Delta-1 will work, even if you’re after Rho-1. Collide them and **Extract** your target from the center of BOOM.',
      ),
      lessonParagraph(
        'On any track that started with a virtual particle, Annihilation sends its opposite up one track.',
      ),
    )
  }
  if (level.ref) body.append(element('div', 'Logic 2010   ·   Deriv ' + level.ref, 'count'))
  body.append($('musicCredit').content.cloneNode(true))
}
