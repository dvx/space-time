import { particleName } from '@game/particle-names'
import type { Formula } from '@logic/formula'
import type { Level } from './levels'
import { examples } from './chapter'
import { $, element } from '../ui/dom'
import { storyMarkup, storyText } from '../story'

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
  if (level.lesson?.firstPart) {
    const key = solved ? 'lesson-complete' : build ? 'place-rho' : 'open-synth'
    body.append(storyMarkup(storyText(level.id, key)))
    return
  }
  const section = (key: string, text = storyText('guide', key)) => {
    const node = element('details')
    const title = storyText('guide', key + '-title')
    node.append(element('summary', title), storyMarkup(text))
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

  if (level.restriction) body.append(element('p', level.restriction, 'restriction'))
  let task = body
  if (!level.previewTitle) {
    body.append(storyMarkup(level.quest))
    section('hint', storyText(level.id, 'hint'))
    task = section('walkthrough', storyText(level.id, 'walkthrough'))
  }
  for (const keys of examples[level.id] ?? []) diagram(task, keys, true)
  if (build || level.workshop) synthSections()
  if (level.workshop) return

  section('accelerator', storyText('guide', capacity === 1 ? 'accelerator-solo' : 'accelerator'))
  section('inspection')
  section('boom')
  if (level.cloud) {
    section('virtual-tracks')
    section('return')
  }
  if (level.laws.size) section('singularity')
  if (!build) synthSections()
}
