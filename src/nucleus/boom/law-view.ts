import * as T from 'three'
import { sound } from '@audio/playback'
import type { Lab } from '@game/reactions'
import { particleName } from '@game/particle-names'
import type { Formula } from '@logic/formula'
import { theoremShape } from '@logic/theorems'
import { gateHit, type DetectorHit } from '@render/detector'
import type { Textures } from '@render/orbits'
import { laws } from '../campaign/chapter'
import { $ } from '../ui/dom'
import type { Point } from '../chamber/inspection'
import { experimentId } from '../chamber/tracks'
import { lawParticle } from './law-particle'
import { reticle } from '../ui/reticle'
import type { Experiment } from '../scopes'
import { resultLabel, type Outcome } from './boom'
import { makeTesseract } from './tesseract'
import { emission } from '@render/plasma'

// An empty reading owns both sides of the detector. Nothing here publishes a
// sample. Extract uses the same verified, replayable step as any other result.
export function lawView(
  proof: Experiment,
  lab: Lab,
  fx: Textures,
  orbit: T.Quaternion,
  change: () => void,
) {
  // A run owns one substitution per star. Only the inspected star needs a 3D model.
  const available = proof.theorems().map((law) => ({
    ...law,
    models: law.slots.map(() => ''),
    unsaved: new Set<number>(),
  }))
  const gate = { tip: new T.Group(), end: new T.Vector3(), progress: 0 }
  emission(gate.tip, fx, 0xabdcff, 0.29)
  const stars = available.map(({ id }, product) => ({ id, product }))
  let space: ReturnType<typeof makeTesseract> | null = null
  let model: ReturnType<typeof lawParticle> | null = null
  let selected: (typeof available)[number] | undefined
  let slot = -1
  let progress = 0
  let unfolding = false
  const active = () => unfolding || progress > 0

  function sync() {
    reticle.clear()
    $('creator').removeAttribute('data-cloud')
    change()
  }
  function toggle() {
    unfolding = !unfolding
    sound(unfolding ? 'gate-in' : 'gate-out')
    sync()
    return unfolding
  }
  function hit(x: number, y: number): DetectorHit | null {
    const id = space?.hit(x, y)
    if (id === 'gate') return gateHit
    return unfolding && id ? (stars.find((star) => star.id === id) ?? null) : null
  }
  function label(index: number) {
    const { id, models } = available[index]
    return resultLabel(laws[id].name, models.every(Boolean) ? theoremShape(id, models) : '')
  }
  function target(hit: DetectorHit | null) {
    if (!space || !hit) return null
    if (hit.gate) return space.point('gate')
    return hit.product != null ? space.point(available[hit.product].id) : null
  }
  function inspect(index: number) {
    if (!space || !active() || !available[index]) return
    selected = available[index]
    const { id, models } = selected
    const verified = models.every(Boolean) && proof.theorem(id, models)
    const outcome: Outcome = {
      key: theoremShape(id, models),
      theorem: id,
      extractTo: proof.current().parent !== null ? experimentId(proof.tracks[0]) : undefined,
    }
    if (verified) {
      outcome.node = verified
      outcome.step = ['theorem', id, models.slice()]
    }
    reticle.clear()
    model = lawParticle(selected, models, fx)
    return {
      model,
      outcome,
      name: verified ? particleName(verified.f) : '未確定',
      hasNewDraft: available.some((law) => law.unsaved.size > 0),
      ball: space.resolve(index),
    }
  }
  function leave(reason: 'exit' | 'switch' = 'exit') {
    selected = undefined
    model = null
    slot = -1
    if (reason === 'switch') return
    // The exit warning covers drafts on every star. Keep drawer selections
    // intact if the player reopens a star before ending the run.
    for (const { models, unsaved } of available) {
      for (const index of unsaved) models[index] = ''
      unsaved.clear()
    }
  }
  function point(mouse: Point, eye: T.Camera, w: number, h: number) {
    const target = model?.pick(mouse.x, mouse.y, eye, w, h) ?? null
    model?.highlight(target?.path)
    return target
  }
  function edit(mouse: Point, eye: T.Camera, w: number, h: number) {
    const target = point(mouse, eye, w, h)
    if (!selected || !target) return
    slot = selected.slots.indexOf(target.slot)
    if (slot >= 0) return { model: selected.models[slot] }
  }
  function fits(value: Formula) {
    if (!selected || slot < 0) return false
    const next = selected.models.slice()
    next[slot] = value
    return lab.fits(theoremShape(selected.id, next))
  }
  function assign(value: Formula, isNew: boolean) {
    if (!selected || !fits(value)) return false
    const { models, unsaved } = selected
    models[slot] = value
    if (value && isNew) unsaved.add(slot)
    else unsaved.delete(slot)
    slot = -1
    return true
  }

  function draw(
    renderer: T.WebGLRenderer,
    dt: number,
    w: number,
    h: number,
    hover: DetectorHit | null,
    eye: T.PerspectiveCamera,
    drawDetector: () => void,
  ) {
    space ??= makeTesseract(
      fx,
      available.map(({ id }) => id),
      gate,
      eye,
    )
    const wasOpen = active()
    progress = T.MathUtils.clamp(progress + dt / (unfolding ? 0.56 : -0.4), 0, 1)
    if (wasOpen && !active()) sync()
    space.capture(renderer, orbit, drawDetector)
    space.update({
      dt,
      w,
      h,
      progress,
      hover: active() && hover?.product != null ? available[hover.product].id : null,
      gateHovered: !!hover?.gate,
    })
    renderer.render(space.scene, space.camera)
  }
  function dispose() {
    space?.dispose()
  }
  return {
    count: available.length,
    get hasOtherDrafts() {
      return available.some((law) => law !== selected && law.unsaved.size > 0)
    },
    toggle,
    gate,
    label,
    target,
    hit,
    inspect,
    leave,
    point,
    edit,
    fits,
    assign,
    draw,
    dispose,
    get active() {
      return active()
    },
    get detector() {
      return active() ? space : null
    },
  }
}
