import * as T from 'three'
import type { Formula } from '@logic/formula'
import { theoremShape, type TheoremId } from '@logic/theorems'
import { makeModel } from '@render/nucleus'
import type { Textures } from '@render/orbits'
import { mist } from '@render/plasma'
import { metaparticle, patternSlots, placeholders } from '../substitution/metaparticle'
import type { Target } from '../ui/reticle'

export interface LawTarget extends Target {
  slot: string
  path: string
}

export function lawParticle(
  { id, key }: { id: TheoremId; key: Formula },
  models: readonly Formula[],
  fx: Textures,
) {
  const model = makeModel(theoremShape(id, models), fx)
  const { root } = model
  model.fit = 0.28
  // Resolve compound slots against their open groups, as in the palette.
  // The lens animates from the collapsed proxies on the first frame.
  model.open(1)
  const occurrences = patternSlots(model, key).map(({ part, slot, center }) => {
    const cloud = part.key === slot ? metaparticle(part) : null
    const flare = mist(center, fx.aura, placeholders[slot].color, part.r * 4, 0)
    flare.layers.set(1)
    return { slot, path: part.path, cloud, flare }
  })
  let last = 0
  let focus: string | undefined

  function animate(camera: T.Camera, t: number, pull?: T.Vector2) {
    const dt = Math.min(0.05, Math.max(0, t - last))
    last = t
    root.updateWorldMatrix(true, true)
    model.animate(camera, t, pull)
    for (const { path, cloud, flare } of occurrences) {
      const light = flare.material
      light.opacity = path === focus ? T.MathUtils.damp(light.opacity, 0.19, 20, dt) : 0
      flare.visible = light.opacity > 0
      cloud?.animate(t, 1 + light.opacity)
    }
  }

  function targets(camera: T.Camera, w: number, h: number) {
    root.updateWorldMatrix(true, true)
    const result: LawTarget[] = []
    for (const { slot, path } of occurrences) {
      const bounds = model.bounds(path, camera, w, h)
      if (bounds) result.push({ slot, path, ...bounds })
    }
    return result
  }

  function pick(x: number, y: number, camera: T.Camera, w: number, h: number) {
    let best: LawTarget | null = null
    let score = Infinity
    for (const target of targets(camera, w, h)) {
      const distance = Math.hypot(x - target.x, y - target.y)
      const reach = Math.max((18 * h) / 1080, target.r + (7 * h) / 1080)
      if (distance > reach || distance / reach >= score) continue
      best = target
      score = distance / reach
    }
    return best
  }

  return {
    ...model,
    animate,
    pick,
    highlight(path?: string) {
      focus = path
    },
  }
}
