import { parse } from '@logic/formula'
import type { EventRow, Outcome } from '../boom/boom'
import { basicRules, preview } from '../campaign/levels'
import { campaign } from '../campaign/progress'
import { nextExperimentId, type Change } from '../scopes'
import type { Session } from '../session'
import { storyText } from '../story'
import ink from '../story/guidance.ink'

type Event =
  | 'enter'
  | 'stage'
  | 'move'
  | 'complete'
  | 'ready'
  | 'reading'
  | 'hover'
  | 'inspect'
  | 'draft'
  | 'editor'
type Tip = (id: string, body: string | string[], again?: boolean) => boolean
type Scene = (beat: string, done?: () => void, values?: Record<string, string>) => void

// Ink chooses cues from a read-only view of the chamber. No lesson can
// publish a particle, change a proof step or award a discovery.
export function createLessons(s: Session, tip: Tip, dialogue: Scene) {
  ink.BindExternalFunction(
    'holds',
    (key: string) => [...s.inventory.values()].some((p) => p.f === key),
    true,
  )
  ink.BindExternalFunction(
    'offers',
    (key: string) => !!s.reading?.outcomes.some((o) => o.key === key),
    true,
  )
  ink.BindExternalFunction(
    'child',
    (key: string) => s.proof.current().children.find((f) => f.assumption.f === key)?.code ?? '',
    true,
  )

  function path(event: Event | 'preview') {
    if (!s.level || preview) return
    const knot = 'guide_' + s.level.id.replace('.', '_')
    if (ink.KnotContainerWithName(knot)?.namedContent.has(event)) return knot + '.' + event
  }

  // A preview has no node or step, so it can only be inspected.
  function previewReading(row: EventRow, outcomes: Outcome[]) {
    const hook = path('preview')
    if (!hook || !s.level || row.mode !== 'solo') return
    ink.variablesState.$('input', s.inventory.get(row.inputs[0])?.f ?? '')
    ink.ChoosePathString(hook)
    while (ink.canContinue) {
      const formula = ink.Continue()?.trim()
      if (!formula) continue
      const method = basicRules.find((rule) => rule === ink.currentTags?.[0])
      if (!method) throw new Error('Missing preview rule in ' + hook)
      if (!s.level.rules.has(method)) outcomes.unshift({ key: parse(formula), method })
    }
  }

  function cue(event: Event, change?: Change) {
    const hook = path(event)
    if (!hook || !s.level) return
    const { goal, id } = s.level
    const { proof, reading, build } = s
    // A return describes the branch that closed, even after focus moved to its parent.
    const frame = event === 'move' && change?.closed ? change.closed : proof.current()
    const next = nextExperimentId(frame)
    const result = reading?.selection?.outcome
    const orbit = reading?.outcomes.find((o) => o.step?.[0] === 'return' && o.key === goal)
    const facts = {
      goal,
      depth: frame.depth,
      assumed: frame.assumption?.f ?? '',
      parent_assumption:
        frame.parent === null ? '' : (proof.tracks[frame.parent].assumption?.f ?? ''),
      opened: !!change?.opened,
      returned: !!change?.closed,
      produced: change?.node?.f ?? '',
      virtual: !!change?.node?.deps.length,
      moved: !!change,
      first: s.actors[0]?.key ?? '',
      second: s.actors[1]?.key ?? '',
      mode: reading?.row.mode ?? '',
      input: reading ? (frame.samples.get(reading.row.inputs[0])?.f ?? '') : '',
      inspected: result?.key ?? s.look?.item.key ?? '',
      selected: !!result,
      hovered_goal:
        reading?.hit?.product != null && reading.outcomes[reading.hit.product]?.key === goal,
      can_return: !!orbit,
      returning_goal: !!orbit && orbit === result,
      editable: !!result?.edit,
      ready_to_extract: !!result?.step,
      in_singularity: !!reading?.laws?.active,
      draft_key: build?.key() ?? '',
      editor_kind: build?.purpose ?? '',
      home: proof.tracks[0].code,
      track: frame.depth ? frame.code : next,
    }
    for (const [key, value] of Object.entries(facts)) ink.variablesState.$(key, value)
    ink.ChoosePathString(hook)
    const prompts: string[] = []
    let beat: string | undefined
    while (ink.canContinue) {
      const key = ink.Continue()?.trim()
      if (!key) continue
      const tag = ink.currentTags?.[0]
      if (tag === 'scene') beat = key
      else if (tag !== 'once' || !campaign.seen?.[s.level.id + '-' + key]) prompts.push(key)
    }
    const values = {
      track: String(ink.variablesState.$('track')),
      outer: frame.depth ? frame.code : next,
      inner: next,
      destination: orbit?.destination ?? '',
    }
    if (prompts.length)
      tip(
        prompts[0],
        prompts.map((key) => storyText(id, key, values)),
        true,
      )
    return beat && { beat, values }
  }

  function teach(event: Event, change?: Change, done?: () => void): void {
    const { level, state } = s
    if (!level || preview) return done?.()
    if (event === 'complete') {
      const ending = cue(event, change)
      if (ending) return dialogue(ending.beat, done, ending.values)
      if (change?.closed) return dialogue('track_return', done, { track: change.closed.code })
      if (state.steps.at(-1)?.[0] === 'theorem') return dialogue('theorem_complete', done)
      return done?.()
    }
    if (state.solved || s.play) return
    if (event === 'editor') {
      if (level.kind === 'required' && !level.workshop && s.capacity() > 1)
        tip('edit-free', storyText('common', 'edit-free'))
      return
    }
    if (event === 'draft' && s.build?.material?.fork) return
    if (event === 'move' || event === 'ready') {
      const transition = cue(event, change)
      const resume = () => teach(event === 'move' ? 'stage' : 'reading', change)
      if (transition) return dialogue(transition.beat, resume, transition.values)
      return resume()
    }
    const scene = cue(event === 'enter' ? 'stage' : event, change)
    if (scene) dialogue(scene.beat, undefined, scene.values)
    else if (event === 'enter') dialogue('entry')
  }
  return { teach, previewReading }
}
