import * as T from 'three'
import { phase } from '@render/phase'
import type { WorkbenchTextures } from './workbench'
import { createModelView, placeModel, type Point, type PlacedModel } from './model-view'
import { trail, transferSparks } from './transfer-sparks'

interface Dragged extends PlacedModel {
  trail: ReturnType<typeof trail>
  target?: Point
  last: number
}

interface Snap {
  item: Dragged
  from: Point
  to: Point
  radius: number
  start: number
  onArrive?: () => void
}

export function transfers(fx: WorkbenchTextures) {
  const world = new T.Scene()
  const sparks = transferSparks(world, fx)
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  const snaps: Snap[] = []
  const paths: {
    item: PlacedModel
    from: Point
    to: Point
    ms: number
    delay: number
    start: number | null
  }[] = []
  const references: (PlacedModel & { slot: Element })[] = []
  let held: Dragged | null = null
  function referencesFor(list: { f: string; slot: Element }[]) {
    for (const item of references) item.model.dispose()
    references.length = 0
    for (const { f, slot } of list) references.push({ ...createModelView(world, fx, f), slot })
  }
  function grab(f: string, virtual = false) {
    release()
    held = { ...createModelView(world, fx, f), trail: trail(f), last: 0 }
    if (virtual) phase(held.model.root)
    held.model.root.visible = false
  }
  function move(x: number, y: number, size: number, target?: Point) {
    if (!held) return
    const now = performance.now()
    const visible = size > 0
    if (target && visible && !reduced.matches) {
      if (!held.target) held.last = now
      if (!held.r) Object.assign(held, { x, y })
      held.target = target
    } else {
      held.target = undefined
      if (held.r && visible && !reduced.matches) sparks.follow(held.trail, held, { x, y }, now)
      held.x = target?.x ?? x
      held.y = target?.y ?? y
    }
    // A live SYNTH preview takes the place of the dragged model.
    held.model.root.visible = visible
    held.r = size
  }
  function release() {
    held?.model.dispose()
    held = null
  }
  function poof() {
    if (held?.r && !reduced.matches) sparks.poof(held.trail, held, held.r)
    release()
  }
  function snap(to: Point, onArrive?: () => void) {
    if (!held?.r || reduced.matches) {
      release()
      onArrive?.()
      return
    }
    const { x, y, r } = held
    snaps.push({ item: held, from: { x, y }, to, radius: r, start: performance.now(), onArrive })
    held = null
  }
  function arrive(s: Snap) {
    s.item.model.dispose()
    s.onArrive?.()
  }
  function clear() {
    release()
    for (const a of paths) a.item.model.dispose()
    paths.length = 0
    sparks.clear()
    snaps.splice(0).forEach(arrive)
  }
  function dispose() {
    clear()
    referencesFor([])
    sparks.dispose()
  }
  function fly(f: string, from: Point, to: Point, ms: number, delay: number) {
    paths.push({ item: createModelView(world, fx, f), from, to, ms, delay, start: null })
  }
  function draw(
    renderer: T.WebGLRenderer,
    eye: T.PerspectiveCamera,
    w: number,
    h: number,
    time: number,
  ) {
    const t = time * 0.001
    for (const [i, p] of references.entries()) {
      const r = p.slot.getBoundingClientRect()
      const visible = r.width > 0 && r.bottom < h - 40
      p.model.root.visible = visible
      if (visible)
        placeModel(
          p,
          eye,
          w,
          h,
          r.x + r.width * 0.5,
          r.y + r.height * 0.5,
          r.width * (i ? 0.345 : 0.38),
          0.75,
          t,
        )
    }
    if (held?.r) {
      if (held.target) {
        const { target } = held
        const distance = Math.hypot(target.x - held.x, target.y - held.y)
        const k =
          distance < 0.5 || reduced.matches ? 1 : 1 - Math.exp(-Math.max(0, time - held.last) / 45)
        const next = {
          x: T.MathUtils.lerp(held.x, target.x, k),
          y: T.MathUtils.lerp(held.y, target.y, k),
        }
        if (!reduced.matches) sparks.follow(held.trail, held, next, time)
        Object.assign(held, next)
        held.last = time
        if (k === 1) held.target = undefined
      }
      placeModel(held, eye, w, h, held.x, held.y, held.r, 0.5, t)
    }
    for (const s of snaps) {
      const u = reduced.matches ? 1 : T.MathUtils.clamp((time - s.start) / 130, 0, 1)
      const k = 1 - (1 - u) ** 3
      const x = T.MathUtils.lerp(s.from.x, s.to.x, k)
      const y = T.MathUtils.lerp(s.from.y, s.to.y, k)
      if (!reduced.matches) sparks.follow(s.item.trail, s.item, { x, y }, time)
      placeModel(s.item, eye, w, h, x, y, s.radius * (1 - 0.3 * k), 0.5, t)
    }
    for (let i = paths.length - 1; i >= 0; i--) {
      const p = paths[i]
      p.start ??= time
      const u = reduced.matches ? 1 : (time - p.start - p.delay) / p.ms
      p.item.model.root.visible = u >= 0
      if (u < 0) continue
      if (u >= 1) {
        p.item.model.dispose()
        paths.splice(i, 1)
        continue
      }
      const k = u * u * (3 - 2 * u),
        a = p.from,
        b = p.to
      placeModel(
        p.item,
        eye,
        w,
        h,
        a.x + (b.x - a.x) * k,
        a.y + (b.y - a.y) * k + Math.min(74, Math.abs(b.x - a.x) * 0.1) * Math.sin(k * Math.PI),
        40 + 16 * Math.sin(k * Math.PI) - k * 21,
        0.44,
        t,
      )
    }
    if (reduced.matches) sparks.clear()
    const glowing = sparks.draw(eye, w, h, time)
    if (!glowing && !references.length && !held?.r && !paths.length && !snaps.length) return false
    const mask = eye.layers.mask
    const autoClear = renderer.autoClear
    eye.layers.set(1)
    renderer.autoClear = false
    renderer.clearDepth()
    renderer.render(world, eye)
    renderer.autoClear = autoClear
    eye.layers.mask = mask
    // Let the scene replace the held model on the frame after arrival.
    const active = glowing || !!held?.target || !!paths.length || !!snaps.length
    while (snaps.length && (reduced.matches || time - snaps[0].start >= 130)) arrive(snaps.shift()!)
    return active
  }
  return {
    grab,
    move,
    release,
    poof,
    snap,
    clear,
    fly,
    draw,
    referencesFor,
    dispose,
  }
}
