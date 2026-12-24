import { particleName } from '@game/particle-names'
import type { Formula } from '@logic/formula'
import type { Level } from './levels'
import { unlocks } from './campaign'
import { examples } from './chapter'
import { $, element } from '../ui/dom'
import { tutorialMarkup, tutorialText } from '../tutorial'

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
  solved: boolean
}

export function renderGuide({ body, level, capacity, build, solved, diagram }: Guide) {
  if (level.control === 'build-rho') {
    const key = solved ? 'lesson-complete' : build ? 'place-rho' : 'open-synth'
    body.append(tutorialMarkup(tutorialText(level.id, key)))
    return
  }
  const section = (key: string, text = tutorialText('guide', key)) => {
    const node = element('details')
    const title = tutorialText('guide', key + '-title')
    node.append(element('summary', title), tutorialMarkup(text))
    body.append(node)
    return node
  }
  function synthSections() {
    section('synth')
    section('change-draft')
    if (!level.workshop) section('save-draft')
  }
  if (level.control === 'synth') {
    synthSections()
    body.querySelector('details')!.open = true
    body.append($('musicCredit').content.cloneNode(true))
    return
  }

  body.append(tutorialMarkup(level.quest))
  section('hint', tutorialText(level.id, 'hint'))
  const task = section('walkthrough', tutorialText(level.id, 'walkthrough'))
  for (const keys of examples[level.id] ?? []) diagram(task, keys, true)
  if (build || level.workshop) synthSections()
  if (level.workshop) return

  section('accelerator', tutorialText('guide', capacity === 1 ? 'accelerator-solo' : 'accelerator'))
  section('inspection')
  section('boom')
  if (level.virtuals) {
    section('virtual-tracks')
    if (level.control !== 'orientation') {
      section('return')
      if (unlocks.has('t1') && level.unlock !== 't1') section('singularity')
    }
  }
  if (!build) synthSections()
}
