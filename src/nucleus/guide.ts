import { particleName } from '@game/particle-names'
import type { Formula } from '@logic/formula'
import type { Level } from './levels'
import { unlocks } from './campaign'
import { lessons } from './chapter'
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
  return { diagram }
}

interface Guide extends ReturnType<typeof illustrations> {
  body: HTMLElement
  level: Level
  capacity: number
  build: boolean
}

export function renderGuide({ body, level, capacity, build, diagram }: Guide) {
  const section = (title: string, text: string) => {
    const node = element('details')
    node.append(element('summary', title), lessonParagraph(text))
    body.append(node)
    return node
  }
  function synthSections() {
    section(
      'Synth',
      'Drag a particle from the drawer onto the bench to make a **draft**. You can study it here. To run it in the chamber you need a **sample** in your collection.',
    )
    section(
      'Changing a draft',
      'Drag a second particle onto the first. Hover over the choices to preview them, then click one. Right-click a pair to change its form. **Undo** reverses one change. **Reset** starts the draft over.',
    )
    if (!level.workshop)
      section(
        'Keeping a draft',
        '**Save draft** keeps a bench draft in the drawer across experiments. If you opened Synth from BOOM, press **Synth** to return to the branch or star you were inspecting.',
      )
  }
  if (level.control === 'synth') {
    synthSections()
    body.querySelector('details')!.open = true
    body.append($('musicCredit').content.cloneNode(true))
    return
  }

  const [hint, solution, ...examples] = lessons[level.title]
  body.append(lessonParagraph(level.quest))
  section('Hint', hint)
  const task = section('Walk me through it', solution)
  for (const keys of examples) diagram(task, keys, true)
  if (build || level.workshop) synthSections()
  if (level.workshop) return

  section(
    'The accelerator',
    capacity === 1
      ? 'Drag a sample from your collection onto the dotted track. Release when it lights up, then press **Run**.'
      : 'Run one sample alone or drag two samples onto the same track to collide them. Drag a sample off the track to unload it. You keep your original samples after each run.',
  )
  section(
    'Inspection',
    'Click a particle or scroll over it to look inside. Click outside it or scroll all the way out to leave. Drag the chamber sideways to turn it.',
  )
  section(
    'BOOM',
    'Each beam ends in a possible result. Drag to rotate the display. Click a particle to inspect it. **Extract** keeps one result and ends the run.',
  )
  if (level.virtuals) {
    section(
      'Virtual tracks',
      'Run empty. Inspect a particle marked **Resonance** or inspect the cloud and click it to draft a particle in Synth. Select **Extract** in BOOM to open a virtual track. You can use your original samples there too.',
    )
    section(
      'Bringing a result back',
      'On the virtual track, run your chosen satellite alone. Extract the Resonance marked **↑**. The virtual particle becomes its nucleus. The number beside the arrow tells you where the Resonance will go.',
    )
    if (unlocks.has('t1') && level.unlock !== 't1')
      section(
        'The Singularity',
        'Run empty. Click the black sphere on the outer ring of BOOM. Hover over a star to see its law. Select the star and click a shape to fill it in Synth. Press **Synth** to return, then **Extract** to keep the result.',
      )
  }
  if (!build) synthSections()
}
