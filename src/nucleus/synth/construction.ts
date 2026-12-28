import { materialField } from './material-field'
// The active model uses the same geometry and camera as particle inspection.
// The drawer is a separate 2D drafting surface.
import * as T from 'three'
import { particleTint, type ParticleModel, type ParticleRegion } from '@render/nucleus'
import { formula } from '@logic/verification'
import { constituents, parts, weight } from '@logic/formula'
import { pos } from '@render/orbits'
import { workbench, insideField, type ConsoleLayout, type WorkbenchTextures } from './workbench'
import { carousel, type TraySection } from './carousel'
import { localSamples, type Experiment } from '../scopes'
import { experimentId, trackColor } from '../chamber/tracks'
import type { FieldInput } from './field'
import type { Level } from '../campaign/levels'
import type { makePalette } from '../ui/palette'
import { createModelView, placeModel, type Point, type PlacedModel } from './model-view'
import { formulaAt, replaceAt } from './model-edit'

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
interface DrawerPart {
  fromModel?: false
  f: string
  tool?: boolean
  slot?: Point
}
export type SynthItem = SelectedPart | DrawerPart
export interface SynthProposal {
  f?: string
  path?: string
  piece?: string
  target?: string
  join?: string
  stationary?: boolean
  shell?: boolean
  edit?: boolean
  swap?: boolean
  removed?: SelectedPart
  error?: string
}
interface ConstructionOptions {
  level: Level
  proof: Experiment
  palette: ReturnType<typeof makePalette>
  fx: WorkbenchTextures
  purpose?: import('./synth-panel').EditorPurpose
  material?: import('../boom/boom').Material
  templates?: string[]
}

export function construction({
  level,
  proof,
  palette,
  fx,
  purpose,
  material,
  templates = [],
}: ConstructionOptions) {
  const bench = workbench(fx, purpose === 'shape'),
    scene = bench.scene
  const frame = material && materialField(scene, fx, material)
  const center = { x: 0, y: 0 }
  let bedRadius = 0
  const { lesson, workshop: training } = level
  const firstPart = training ? lesson?.firstPart : undefined
  const saveRequired = training && lesson?.completion === 'save'
  // Keep the full drawer visible while guiding the player to a specific particle.
  const onlyPart =
    purpose === 'shape'
      ? lesson?.shape
      : purpose === 'materialize' && !material?.fork
        ? lesson?.assumption
        : undefined
  const initial = training ? level.seed || '' : ''
  let fieldRadius = 0
  const drawer = carousel(training)
  const strip = new T.WebGLRenderTarget(1, 1, { depthBuffer: false })
  let lastStrip = -Infinity
  let stripLayout: ConsoleLayout | undefined
  let stripItems: typeof drawer.visible | undefined
  const links = lesson?.forms ?? level.forms
  const allowInvert = lesson?.invert ?? level.invert
  const history: { full: string; address: string }[] = []
  let full = '',
    address = '',
    born = 0,
    error = ''
  let draft: PlacedModel | null = null,
    hot: SelectedPart | null = null
  let proposed: SynthProposal | null = null,
    preview: PlacedModel | null = null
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
  function problem(f: string) {
    if (typeof f !== 'string' || !f) return 'Start with a particle.'
    if (f.length > 180 || weight(f) > 48) return 'This particle is too large. Use a smaller part.'
    if (/~{13}/.test(f)) return 'The Synth can hold 12 inversions around a particle.'
    return formula(f) ? '' : 'This particle is incomplete.'
  }
  function setSaved(models: string[], reveal?: string) {
    if (firstPart) {
      drawer.set([{ kind: 'parts', label: '', parts: [firstPart] }])
      return
    }
    const sections: TraySection[] = []
    const activeParts = new Set<string>()
    const extraAtoms = new Set(lesson?.shelf ?? level.atoms)
    const current = proof.current()
    const target = level.goal
    // Whole formulas keep their provenance. Their proper subformulas are
    // also available as loose parts, without becoming premises.
    function addParts(f: string) {
      for (const part of constituents(f)) {
        if (part === f) continue
        activeParts.add(part)
        extraAtoms.delete(part)
      }
    }
    if (!training) {
      for (const frame of proof.frames) {
        const samples = new Set<string>()
        const virtual = new Set<string>()
        for (const [id, sample] of localSamples(proof, frame)) {
          if (current.samples.get(id) !== sample || problem(sample.f)) continue
          samples.add(sample.f)
          if (sample.deps.length) virtual.add(sample.f)
          addParts(sample.f)
          if (sample.f.length === 1) {
            activeParts.add(sample.f)
            extraAtoms.delete(sample.f)
          }
        }
        if (samples.size)
          sections.push({
            kind: 'experiment',
            label: experimentId(frame),
            color: trackColor(frame),
            parts: [...samples],
            virtual,
          })
      }
      models = models.filter((f) => !problem(f))
      for (const f of models) addParts(f)
      if (level.control !== 'synth' && target) {
        addParts(target)
        if (target.length === 1) {
          activeParts.add(target)
          extraAtoms.delete(target)
        }
      }
    }
    const blocks = new Set<string>([
      ...[...activeParts].filter((p) => p.length === 1),
      ...[...activeParts].filter((p) => p.length > 1),
      ...extraAtoms,
    ])
    if (allowInvert) blocks.add('~')
    sections.push({ kind: 'parts', label: '', parts: [...blocks] })
    if (models.length) sections.push({ kind: 'saved', label: 'Saved', parts: models })
    if (level.control !== 'synth' && target) {
      sections.push({
        kind: 'target',
        label: 'Target',
        parts: [target],
        color: 'var(--amber)',
      })
    }
    drawer.set(sections, reveal)
    hot = null
  }
  setSaved(templates)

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
    drawer.reset()
  }
  function inField(x: number, y: number) {
    if (frame) return frame.accepts(x, y)
    return insideField(x, y, width, height, fieldRadius * 1.12)
  }
  function bounds(path: string) {
    const shown = preview ?? draft
    return camera && shown?.model.root.visible
      ? shown.model.bounds(path, camera, width, height)
      : null
  }
  // Each branch may be wrapped in inversions. Include them in its edit
  // address so a rearrangement can never strip the surrounding field.
  function parent(path: string) {
    return path.slice(0, -1).replace(/s+$/, '')
  }
  function hover(x: number, y: number): SelectedPart | null {
    if (!camera) return null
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
    if (!link(target) || links.length <= 1) return null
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
    const value = piece ? target + piece + join : target.replace(/[^~](?=~*$)/, join)
    const f = replaceAt(draft.f, path, value)
    const error = problem(replaceAt(full, address, f))
    return error ? { error } : { f, target, path, join, piece, edit: !piece }
  }
  function swapEnds(path: string): SynthProposal | null {
    if (!draft) return null
    const target = formulaAt(draft.f, path)
    const join = link(target)
    if (!join || !links.includes(join)) return null
    const body = target.replace(/~+$/, '')
    const [left, right] = parts(body)
    if (left === right) return null
    // Keep the connector and any enclosing shells around the reordered pair.
    const value = right + left + target.slice(body.length - 1)
    const f = replaceAt(draft.f, path, value)
    return { f, target, path, join, edit: true, swap: true }
  }
  function propose(p: SynthProposal | null) {
    if (proposed?.f !== p?.f || proposed?.stationary !== p?.stationary) {
      const from = preview || draft
      const before =
        p?.edit || (p?.join && proposed?.join && p.path === proposed.path)
          ? (from?.model.positions(p?.path ?? '') ?? null)
          : null
      if (before && !!p?.swap !== !!proposed?.swap) before.points.reverse()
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
  const local = new T.Vector3()
  function draw(
    eye: T.PerspectiveCamera,
    layout: ConsoleLayout,
    az: number,
    now: number,
    mouse: Point,
    still: boolean,
    progress = 1,
  ) {
    const { width: w, height: h } = layout
    camera = eye
    width = w
    height = h
    const t = still ? 0 : now * 0.001
    const z = -pos(az, 0, local).applyMatrix4(eye.matrixWorldInverse).z
    const size = Math.min(h * 0.151, w * 0.113)
    bedRadius = size * 1.48
    signal.empty = (!draft && !preview) || !!proposed?.removed?.whole
    const reveal = T.MathUtils.smoothstep(progress, 0.6, 0.93)
    const edit = frame?.draw(eye, w, h, size, z, t, signal.empty, reveal)
    const s = edit?.radius ?? size
    // Reserve enough space for any connector. Changing form only moves the
    // endpoints, even when one of them is itself a compound.
    const radiusFor = (item: PlacedModel) => (!edit && item.model.compound ? s * 1.39 : s)
    center.x = edit?.x ?? w / 2
    center.y = edit?.y ?? h * 0.391
    fieldRadius = s * (material?.fork ? 1.18 : 1.48)
    signal.center = center
    signal.mouse = frame && !proposed ? center : mouse
    signal.attachment = null
    if (draft) {
      const u = still ? 1 : T.MathUtils.clamp((now - born) / 240, 0, 1)
      settlePair(draft, now, still)
      if (!proposed) draft.model.root.visible = reveal > 0
      if (reveal)
        placeModel(
          draft,
          eye,
          w,
          h,
          center.x,
          center.y,
          radiusFor(draft) * reveal * (1 - 0.15 * (1 - u) ** 3),
          z,
          t,
        )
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
      const r = radiusFor(preview) * (1 - 0.08 * (1 - u) ** 2)
      placeModel(preview, eye, w, h, center.x, center.y, r, z, t)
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
    drawer.draw(now, layout)
    hot = hover(mouse.x, mouse.y)
  }
  function dispose() {
    strip.dispose()
    palette.releaseTray()
    frame?.dispose()
    bench.dispose()
    cancelPreview()
    draft?.model.dispose()
  }
  let lightSource: SynthItem | undefined
  let lightColor: T.Color | undefined
  function render(
    renderer: T.WebGLRenderer,
    eye: T.PerspectiveCamera,
    layout: ConsoleLayout,
    now: number,
    still: boolean,
    held: SynthItem | undefined,
    complete: boolean,
    progress = 1,
    opening = true,
  ) {
    signal.dragging = !!held
    if (held !== lightSource) {
      lightSource = held
      lightColor = held && particleTint(held.fromModel && held.peel ? '~' : held.f)
    }
    signal.valid = !!proposed && !proposed.error
    signal.invalid = !!proposed?.error
    // The completion controls take the place of the guided lesson's parts.
    const visible = complete ? undefined : drawer.visible
    if (
      drawer.turning ||
      stripItems !== visible ||
      layout !== stripLayout ||
      (visible && now - lastStrip >= 1000 / 30)
    ) {
      palette.drawTray(renderer, strip, visible ?? [], layout, now, onlyPart)
      stripItems = visible
      stripLayout = layout
      lastStrip = now
    }
    bench.draw(
      renderer,
      eye,
      layout,
      bedRadius,
      signal,
      now,
      still,
      fieldRadius,
      progress,
      opening,
      strip.texture,
      drawer,
      lightColor,
    )
  }
  return {
    firstPart,
    saveRequired,
    onlyPart,
    draw,
    render,
    bounds,
    hover,
    dispose,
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
    // Compare the entire draft, even when zoomed into a part. The drawer
    // includes every reusable formula, independent of page or proof track ID.
    get hasNewDraft() {
      return !!full && !drawer.has(full)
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
    link,
    form,
    swapEnds,
    pairAt,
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
    drawer,
    setSaved,
    get draft() {
      return draft
    },
    get hot() {
      return hot
    },
    get error() {
      return error
    },
    get canUndo() {
      return history.length > 0
    },
  }
}

export { transfers } from './transfers'
