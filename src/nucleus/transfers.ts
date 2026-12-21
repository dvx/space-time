import * as T from 'three'
import type { WorkbenchTextures } from './workbench'
import { createModelView, placeModel, type Point, type PlacedModel } from './model-view'

export function transfers(fx: WorkbenchTextures) {
  const world = new T.Scene()
  const paths: {
    item: PlacedModel
    from: Point
    to: Point
    ms: number
    delay: number
    start: number | null
  }[] = []
  const references: (PlacedModel & { slot: Element })[] = []
  let held: (PlacedModel & { size: number }) | null = null
  function referencesFor(list: { f: string; slot: Element }[]) {
    for (const item of references) item.model.dispose()
    references.length = 0
    for (const { f, slot } of list) references.push({ ...createModelView(world, fx, f), slot })
  }
  function grab(f: string) {
    release()
    held = { ...createModelView(world, fx, f), size: 0 }
  }
  function release() {
    held?.model.dispose()
    held = null
  }
  function clear() {
    release()
    for (const a of paths) a.item.model.dispose()
    paths.length = 0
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
    if (held) placeModel(held, eye, w, h, held.x, held.y, held.size, 0.5, t)
    for (let i = paths.length - 1; i >= 0; i--) {
      const p = paths[i]
      p.start ??= time
      const u = (time - p.start - p.delay) / p.ms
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
    const mask = eye.layers.mask
    eye.layers.set(1)
    renderer.autoClear = false
    renderer.clearDepth()
    renderer.render(world, eye)
    renderer.autoClear = true
    eye.layers.mask = mask
    return !!paths.length
  }
  return {
    grab,
    release,
    clear,
    fly,
    draw,
    referencesFor,
    move(x: number, y: number, size: number) {
      if (held) Object.assign(held, { x, y, size })
    },
  }
}
