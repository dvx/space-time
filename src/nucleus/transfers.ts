import * as T from 'three'
import { phase } from '@render/phase'
import { consoleLayout, type WorkbenchTextures } from './workbench'
import { createModelView, placeModel, type Point, type PlacedModel } from './model-view'
import { trail, transferSparks } from './transfer-sparks'

const emergenceDuration = 1100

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
    onArrive?: () => void
    wake?: ReturnType<typeof trail>
    start: number | null
  }[] = []
  let held: Dragged | null = null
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
    sparks.dispose()
  }
  function fly(
    f: string,
    from: Point,
    to: Point,
    ms: number,
    delay: number,
    onArrive?: () => void,
    wake?: ReturnType<typeof trail>,
  ) {
    const item = createModelView(world, fx, f)
    paths.push({ item, from, to, ms, delay, onArrive, wake, start: null })
  }
  function emerge(f: string, from: Point, to: Point, color: string, onArrive: () => void) {
    const wake = { palette: [new T.Color(color)], remainder: 0 }
    fly(f, from, to, emergenceDuration, 0, onArrive, wake)
  }
  function draw(
    renderer: T.WebGLRenderer,
    eye: T.PerspectiveCamera,
    w: number,
    h: number,
    time: number,
  ) {
    const t = time * 0.001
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
      const u = (time - p.start - p.delay) / p.ms
      p.item.model.root.visible = u >= 0
      if (u < 0) continue
      if (u >= 1) {
        p.item.model.dispose()
        paths.splice(i, 1)
        p.onArrive?.()
        continue
      }
      const { from, to, wake } = p
      // Let the returning sample resolve at the aperture before it flies to the rack.
      const k = T.MathUtils.smoothstep(u, wake ? 0.44 : 0, 1)
      const arc = Math.sin(k * Math.PI)
      const x = T.MathUtils.lerp(from.x, to.x, k)
      const y =
        T.MathUtils.lerp(from.y, to.y, k) + Math.min(74, Math.abs(to.x - from.x) * 0.1) * arc
      let r = 40 + 16 * arc - k * 21
      if (wake) {
        const { unit, pickSize } = consoleLayout(w, h)
        const bloom = (3 + 112 * T.MathUtils.smoothstep(u, 0, 0.23)) * unit
        const fit = p.item.f.length === 1 ? 0.365 : 0.389
        r = T.MathUtils.lerp(bloom, pickSize * fit, k)
        if (k > 0) sparks.follow(wake, p.item, { x, y }, time)
      }
      placeModel(p.item, eye, w, h, x, y, r, 0.44, t)
    }
    const glowing = sparks.draw(eye, w, h, time)
    if (!glowing && !held?.r && !paths.length && !snaps.length) return false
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
    emerge,
    draw,
    dispose,
  }
}
