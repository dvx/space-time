import { particleName } from '@game/particle-names'
import type { Formula } from '@logic/formula'
import { theoremShape } from '@logic/theorems'
import type { Entry, Level } from '../campaign/levels'
import type { Discovery } from '../campaign/progress'
import { lawName, storyMarkup, storyText } from '../story'
import guide from '../story/shared/guide.json'
import { $, element } from './dom'

const patterns: Record<string, string[]> = guide.patterns
const passages: Record<string, { discovery?: string[]; use: string[] }> = guide.passages
const walkthroughs: Record<string, (string | string[])[]> = guide.walkthroughs

function taskPattern({ givens, goal, shortcut }: Entry) {
  if (!goal) return []
  if (shortcut && patterns[shortcut]) return patterns[shortcut]
  const inputs = givens.flatMap((f, i) => (i ? ['+', f] : [f]))
  return inputs.length ? [...inputs, '→', goal] : [goal]
}

export function discoveryDetails({ level, reward }: Discovery) {
  const copy = passages[reward] ?? (level.unlock && passages.star)
  const text = (link?: string[]) => (link ? storyText(link[0], link[1]) : '')
  return {
    name: lawName(reward),
    pattern: level.unlock ? [theoremShape(level.unlock)] : (patterns[reward] ?? taskPattern(level)),
    discovery: text(copy?.discovery),
    use: text(copy?.use),
  }
}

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
  level?: Level
  capacity: number
  build: boolean
  solved: boolean
}

export function renderGuide({ body, level, capacity, build, solved, diagram }: Guide) {
  if (level?.workshop === 'place') {
    const prompt = solved
      ? storyText('tracks', 'lesson-complete')
      : storyText(level.id, build ? 'place-rho' : 'open-synth')
    body.append(storyMarkup(prompt))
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
    if (!level?.workshop) section('save-draft')
  }
  if (!level) {
    synthSections()
    body.querySelector('details')!.open = true
    body.append($('musicCredit').content.cloneNode(true))
    return
  }

  if (level.restriction) body.append(element('p', level.restriction, 'restriction'))
  let task = body
  if (level.quest) {
    body.append(storyMarkup(level.quest))
    section('hint', storyText(level.id, 'hint'))
    task = section('walkthrough', storyText(level.id, 'walkthrough'))
  }
  if (level.lesson === 'unload') {
    section('inspection')
    return
  }
  for (const step of walkthroughs[level.id] ?? [taskPattern(level)])
    diagram(task, typeof step === 'string' ? patterns[step] : step, true)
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
