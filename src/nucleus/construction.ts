import { matter } from './matter'
import { materialField } from './material-field'
// The Synth has its own work surface. Parts and models use the same
// geometry, materials and perspective camera as particle inspection.
import * as T from 'three'
import type { ParticleModel, ParticleRegion } from '@render/nucleus'
import { formula } from '@logic/verification'
import { constituents, weight } from '@logic/formula'
import { pos, spacing } from '@render/orbits'
import { workbench, insideField, shelfCenter, type WorkbenchTextures } from './workbench'
import type { FieldInput } from './field'
import type { Level } from './levels'
import { createModelView, placeModel, type Point, type PlacedModel } from './model-view'
import { formulaAt, replaceAt } from './model-edit'

export interface TrayItem extends PlacedModel {
  fromModel?: false
  tool: boolean
  hit: number
}
interface SelectedPart {
  fromModel: true
  path: string
  f: string
  peel: boolean
  whole: boolean
  hit: ReturnType<ParticleModel['pickPart']>
  part: ParticleRegion | undefined
  editPath: string
}
export type HoveredItem = TrayItem | SelectedPart
interface SavedItem {
  fromModel?: false
  f: string
  saved?: boolean
  tool?: false
}
export type SynthItem = HoveredItem | SavedItem
export interface SynthProposal {
  f?: string
  path?: string
  piece?: string
  target?: string
  join?: string
  stationary?: boolean
  shell?: boolean
  edit?: boolean
  removed?: SelectedPart
  error?: string
}
interface ConstructionOptions {
  level: Level
  inventory: ReadonlyMap<string, { f: string }>
  fx: WorkbenchTextures
  material?: import('./boom').Material
  allowed(f: string): boolean
  templates?: string[]
}

export function construction({
  level,
  inventory,
  fx,
  allowed,
  material,
  templates = [],
}: ConstructionOptions) {
  const bench = workbench(fx),
    scene = bench.scene
  const frame = material && materialField(scene, fx, material)
  const center = { x: 0, y: 0 }
  let bedRadius = 0
  const training = level.workshop
  const initial = level.seed || ''
  let fieldRadius = 0
  const lesson = matter[level.control]
  const rail = new Set(lesson?.shelf ?? level.atoms)
  const tools = !lesson || lesson.invert ? ['~'] : []
  const links = lesson?.forms ?? '>&|'
  const history: { full: string; address: string }[] = []
  let full = '',
    address = '',
    page = 0,
    born = 0,
    per = 8,
    error = ''
  let draft: PlacedModel | null = null,
    choices: TrayItem[] = [],
    hot: HoveredItem | null = null
  let proposed: SynthProposal | null = null,
    preview: PlacedModel | null = null,
    first = -1,
    last = -1
  let camera: T.PerspectiveCamera | undefined,
    width = 0,
    height = 0
  const signal: FieldInput = {
    mouse: { x: 0, y: 0 },
    dragging: false,
    valid: false,
    invalid: false,
    empty: true,
    attachment: null,
  }
  const targetPosition = new T.Vector3()
  const key = () => full
  const pages = () => Math.max(1, Math.ceil(rail.size / per))
  function problem(f: string) {
    if (typeof f !== 'string' || !f) return 'Start with a particle.'
    if (f.length > 180 || weight(f) > 48) return 'This model is too large. Use a smaller part.'
    if (/~{13}/.test(f)) return 'The Synth can hold 12 inversions around a particle.'
    return formula(f) ? '' : 'This model is incomplete.'
  }
  function addParts(f: string) {
    if (!training && !rail.has(f) && !problem(f)) {
      for (const part of constituents(f)) rail.add(part)
    }
  }
  // The target is a reference. Only samples and saved models supply extra parts.
  for (const p of inventory.values()) addParts(p.f)
  for (const f of templates) addParts(f)
  function cancelPreview() {
    preview?.model.dispose()
    preview = proposed = null
    if (draft) draft.model.root.visible = true
  }
  function view(path: string, animate = true) {
    // Reuse the visible preview on confirmation. A quick click can land
    // midway through a motion, so carry its remaining movement with it.
    const key = full ? formulaAt(full, path) : ''
    const reuse = preview?.f === key ? preview : null
    if (reuse) preview = null
    cancelPreview()
    address = path
    draft?.model.dispose()
    draft = reuse || (key ? createModelView(scene, fx, key) : null)
    born = animate && !reuse ? performance.now() : 0
    hot = null
  }
  function set(f: string, save = true, path = '') {
    error = f ? problem(f) : ''
    if (error) return false
    if (save && (f !== full || address !== path)) history.push({ full, address })
    full = f
    view(path)
    return true
  }
  function reset(save = false) {
    set(initial, save)
    page = 0
  }
  function ready() {
    return !!full && allowed(full)
  }
  function inField(x: number, y: number) {
    if (frame) return frame.accepts(x, y)
    return insideField(x, y, width, height, fieldRadius * 1.12)
  }
  // Each branch may be wrapped in inversions. Include them in its edit
  // address so a rearrangement can never strip the surrounding field.
  function parent(path: string) {
    return path.slice(0, -1).replace(/s+$/, '')
  }
  function hover(x: number, y: number): HoveredItem | null {
    if (!camera) return null
    const tray = choices.find((p) => p.hit && Math.hypot(x - p.x, y - p.y) < p.hit)
    if (tray) return tray
    if (!draft || (frame && !frame.accepts(x, y))) return null
    const hit = draft.model.pickPart(x, y, camera, width, height, true)
    if (!hit && !inField(x, y)) return null
    // Treat a wrapped atom as one unit. Grabbing the gold rim itself
    // peels a layer, while attaching a part to the atom keeps its shells.
    const path = (hit?.path || '').replace(/s+$/, '')
    const f = formulaAt(draft.f, path)
    const peel = !!hit?.shell && f.endsWith('~')
    const part = draft.model.region(path)
    // A drag takes the exact part. A click edits the smallest arrangement
    // containing that point. Identical atoms in different pairs stay distinct.
    const editPath = link(f) ? path : parent(path)
    const whole =
      !!material && !address && !path && !peel && Math.hypot(x - draft.x, y - draft.y) <= draft.r
    return { path, f, peel, whole, fromModel: true, hit, part, editPath }
  }
  function pairAt(x: number, y: number, item = hover(x, y)) {
    if (!draft) return null
    if (!item?.fromModel || (!item.hit && Math.hypot(x - draft.x, y - draft.y) > draft.r + 20))
      return null
    const path = item.editPath
    const target = formulaAt(draft.f, path)
    if (!link(target)) return null
    return { path, target, part: draft.model.region(path) }
  }
  function accept(p: SynthProposal | null) {
    if (!p || p.stationary) return false
    if (p.error) {
      error = p.error
      return false
    }
    if (p.f === undefined) return false
    const next = replaceAt(full, address, p.f)
    if (next === full) {
      cancelPreview()
      return false
    }
    const accepted = set(next, true, p.f ? address : '')
    if (accepted) bench.release(!!p.removed)
    return accepted
  }
  function dropAt(source: SynthItem | null, x: number, y: number): SynthProposal | null {
    if (!source) return null
    const dest = hover(x, y)
    if (source.fromModel) {
      if (!draft || inField(x, y) || frame?.contains(x, y)) return null
      if (source.whole) return { f: '', removed: source }
      if (!source.peel && !source.path) return null
      // Removing a branch collapses only its immediate bond.
      const value = source.peel ? source.f.slice(0, -1) : ''
      return { f: replaceAt(draft.f, source.path, value), removed: source }
    }
    if (!dest?.fromModel && !inField(x, y)) return null
    const piece = source.f
    if (!draft) {
      if (source.tool) return { error: 'Start with a particle.' }
      return { f: piece }
    }
    if (!dest?.fromModel) return null
    const path = dest.path
    if (piece === '~') {
      const target = formulaAt(draft.f, path),
        f = replaceAt(draft.f, path, target + '~')
      const error = problem(replaceAt(full, address, f))
      return error ? { error } : { f, target, path, shell: true }
    }
    // No persistent "next" mode. An unchosen attachment just identifies
    // the two operands. Preview and commit use that exact occurrence.
    if (!links) return { error: 'Start with just Rho.' }
    if (links.length === 1) return form(path, links, piece)
    const check = form(path, links[0], piece)
    return check?.error ? check : { path, target: dest.f, piece, stationary: true }
  }
  function link(key = draft?.f): string {
    const body = key?.replace(/~+$/, '')
    return body && body.length > 1 ? body.charAt(body.length - 1) : ''
  }
  function form(path: string, join: string, piece?: string): SynthProposal | null {
    if (!links.includes(join) || !draft) return null
    const target = formulaAt(draft.f, path)
    if (!piece && !link(target)) return null
    // Editing replaces only this operator, inside its inversion shells.
    const value = piece ? target + piece + join : target.replace(/[>&|](?=~*$)/, join)
    const f = replaceAt(draft.f, path, value)
    const error = problem(replaceAt(full, address, f))
    return error ? { error } : { f, target, path, join, piece, edit: !piece }
  }
  function propose(p: SynthProposal | null) {
    if (proposed?.f !== p?.f || proposed?.stationary !== p?.stationary) {
      const from = preview || draft
      const before =
        p?.edit || (p?.join && proposed?.join && p.path === proposed.path)
          ? (from?.model.positions(p?.path ?? '') ?? null)
          : null
      cancelPreview()
      if (draft && p?.removed?.whole) draft.model.root.visible = false
      if (p?.f && !p.stationary && p.f !== draft?.f) {
        preview = createModelView(scene, fx, p.f)
        preview.start = performance.now()
        preview.before = before
        if (draft) draft.model.root.visible = false
      }
    }
    proposed = p
  }
  function settlePair(item: PlacedModel, now: number, still: boolean) {
    if (!item.before) return
    const t = still ? 1 : T.MathUtils.clamp((now - item.start) / 165, 0, 1)
    item.model.rearrange(item.before, 1 - (1 - t) ** 3)
    if (t === 1) item.before = null
  }
  function resetChoices(w: number) {
    per = Math.min(9, Math.max(5, Math.floor((w - 240) / 100) - tools.length))
    page = Math.max(0, Math.min(page, pages() - 1))
    const start = page * per,
      end = Math.min(start + per, rail.size)
    if (first === start && last === end) return
    first = start
    last = end
    const slice = [...rail].slice(first, last).concat(tools)
    const visible = new Map(choices.map((p) => [p.f, p]))
    choices = slice.map(
      (f) =>
        visible.get(f) || { ...createModelView(scene, fx, f), tool: tools.includes(f), hit: 0 },
    )
    for (const item of visible.values()) if (!slice.includes(item.f)) item.model.dispose()
  }
  const local = new T.Vector3()
  function draw(
    eye: T.PerspectiveCamera,
    w: number,
    h: number,
    az: number,
    now: number,
    mouse: Point,
    still: boolean,
    showTray = true,
  ) {
    camera = eye
    width = w
    height = h
    resetChoices(w)
    const t = still ? 0 : now * 0.001
    const z = -pos(az, 0, local).applyMatrix4(eye.matrixWorldInverse).z
    const size = Math.min(h * 0.151, w * 0.113)
    bedRadius = size * 1.48
    signal.empty = (!draft && !preview) || !!proposed?.removed?.whole
    const edit = frame?.draw(eye, w, h, size, z, t, signal.empty)
    const s = edit?.radius ?? size
    center.x = edit?.x ?? w / 2
    center.y = edit?.y ?? h * 0.391
    fieldRadius = s * (material?.fork ? 1.18 : 1.48)
    signal.center = center
    signal.mouse = frame && !proposed ? center : mouse
    signal.attachment = null
    if (draft) {
      const u = still ? 1 : T.MathUtils.clamp((now - born) / 240, 0, 1)
      settlePair(draft, now, still)
      placeModel(draft, eye, w, h, center.x, center.y, s * (1 - 0.15 * (1 - u) ** 3), z, t)
    }
    // Keep the original targets in place until release. Focus the field
    // on the selected region without changing its size or hit geometry.
    if (proposed?.stationary && draft && proposed.path !== undefined) {
      const region = draft.model.region(proposed.path)
      if (region) {
        region.g.getWorldPosition(targetPosition).project(eye)
        signal.attachment = targetPosition.set(
          ((1 + targetPosition.x) * w * 0.5 - center.x) / fieldRadius,
          (center.y - (1 - targetPosition.y) * h * 0.5) / fieldRadius,
          0,
        )
      }
    }
    if (preview && proposed) {
      settlePair(preview, now, still)
      const u = still || proposed.join ? 1 : T.MathUtils.clamp((now - preview.start) / 130, 0, 1)
      placeModel(preview, eye, w, h, center.x, center.y, s * (1 - 0.08 * (1 - u) ** 2), z, t)
      const p = proposed.path != null && preview.model.region(proposed.path)
      if (p) {
        // A new satellite can appear far from the drop point. Resolve
        // its world position from the preview, including nested models.
        const path = (proposed.path ?? '') + (proposed.shell || proposed.edit ? '' : '1')
        const part = preview.model.region(path) || p
        preview.model.illuminate(
          proposed.edit ? { g: part.cluster || part.g } : part,
          !!proposed.edit && !!path,
        )
        part.g.getWorldPosition(targetPosition)
        const depth = -targetPosition.applyMatrix4(eye.matrixWorldInverse).z
        targetPosition.applyMatrix4(eye.projectionMatrix)
        let x = ((1 + targetPosition.x) * w * 0.5 - center.x) / fieldRadius
        let y = (center.y - (1 - targetPosition.y) * h * 0.5) / fieldRadius
        if (proposed.shell) {
          // Gather at the nearest point on the new gold rim so the
          // enclosing shell stays distinct from the particle inside.
          const radius =
            (part.r *
              part.g.matrixWorld.getMaxScaleOnAxis() *
              h *
              eye.projectionMatrix.elements[5]) /
            (2 * depth * fieldRadius)
          const dx = (mouse.x - center.x) / fieldRadius - x,
            dy = (center.y - mouse.y) / fieldRadius - y
          const d = Math.hypot(dx, dy)
          if (d > 0.04) {
            x += (radius * dx) / d
            y += (radius * dy) / d
          } else y -= radius
        }
        signal.attachment = targetPosition.set(x, y, 0)
      } else if (!draft && !proposed.removed) signal.attachment = targetPosition.set(0, 0, 0)
    }
    const step = Math.min(110, (w - 160) / (choices.length + 0.45), h * 0.14)
    const gap = choices.length > tools.length && tools.length ? 0.42 : 0
    const y = shelfCenter(h)
    for (const [i, p] of choices.entries()) {
      p.model.root.visible = showTray
      if (!p.model.root.visible) {
        p.hit = 0
        continue
      }
      const dx = (i - (choices.length - 1) / 2 + (p.tool ? 0.5 : -0.5) * gap) * step
      const angle = Math.atan2(dx * 2 * z, h * eye.projectionMatrix.elements[5] * 3.12)
      const depth = -pos(az + angle, -spacing, local).applyMatrix4(eye.matrixWorldInverse).z
      const r = Math.min(34, step * 0.305)
      p.hit = Math.min(step * 0.495, r + 19)
      const grow = Math.hypot(mouse.x - w / 2 - dx, mouse.y - y) < p.hit ? 1.18 : 1
      placeModel(p, eye, w, h, w / 2 + dx, y, r * grow, depth, t)
    }
    hot = hover(mouse.x, mouse.y)
  }
  function dispose() {
    frame?.dispose()
    bench.dispose()
    cancelPreview()
    draft?.model.dispose()
    for (const item of choices) item.model.dispose()
  }
  function render(
    renderer: T.WebGLRenderer,
    eye: T.PerspectiveCamera,
    now: number,
    still: boolean,
    dragging: unknown,
  ) {
    signal.dragging = !!dragging
    signal.valid = !!proposed && !proposed.error
    signal.invalid = !!proposed?.error
    bench.draw(renderer, eye, width, height, bedRadius, signal, now, still, fieldRadius)
  }
  return {
    draw,
    render,
    hover,
    dispose,
    ready,
    key,
    set,
    reset,
    propose,
    dropAt,
    accept,
    cancelPreview,
    get changed() {
      return full !== initial || !!address
    },
    get proposed() {
      return proposed
    },
    get address() {
      return address
    },
    get active() {
      return draft?.f || ''
    },
    links,
    link,
    form,
    pairAt,
    get parent() {
      return parent(address)
    },
    up() {
      view(parent(address))
    },
    focus(path: string) {
      view(path ? address + path : '')
    },
    undo() {
      error = ''
      if (history.length) {
        const entry = history.pop()!
        set(entry.full, false, entry.address)
      }
    },
    turn(d: number) {
      page = (page + pages() + d) % pages()
      hot = null
    },
    get draft() {
      return draft
    },
    get hot() {
      return hot
    },
    get visible() {
      return choices
    },
    get error() {
      return error
    },
    get page() {
      return page + 1
    },
    get pages() {
      return pages()
    },
    get canUndo() {
      return history.length > 0
    },
  }
}

export { transfers } from './transfers'
