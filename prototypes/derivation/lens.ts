import type { assets } from './orbits'
import type { BranchKind } from './timeline'
import * as T from 'three'
import { parts, top, opposite } from '@logic/formula'
import { particleName as name } from '@game/particle-names'
import { formula, makeModel } from '@render/nucleus'
import { focusPass } from '@render/focus'
import { clamp, Wheel } from '@ui/wheel'

import './lens.css'
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const ease = (t: number) => {
  t = clamp(t, 0, 1)
  return t * t * (3 - 2 * t)
}
const names: Record<string, string> = {
  '>': 'Resonance',
  '&': 'Bond',
  '|': 'Superposition',
  '~': 'Inverted',
}
const kind = (f: string) => names[top(f) || ''] || 'Elementary'
const gold = '#ffae5c',
  muted = '#ddb89a',
  red = '#ff765e',
  white = '#fff1d7'

import { components, type Component } from './components'
import { lettering } from './labels'
interface LensOptions {
  renderer: T.WebGLRenderer
  scene: T.Scene
  camera: T.PerspectiveCamera
  canvas: HTMLCanvasElement
  fx: ReturnType<typeof assets>
  canOpen(kind: BranchKind, formula: string): boolean
  onOpen(kind: BranchKind, formula: string): void
  onStage(id: string): void
  onClose(): void
}
interface LensInput {
  f: string
  id?: string | null
  x: number
  y: number
  canStage: boolean
}
interface LensView extends LensInput {
  model: ReturnType<typeof makeModel>
  rows: Component[]
  selected: Component
  inverted: boolean
  notation: boolean
  fromX: number
  fromY: number
  z: number
  goal: number
  at: number
  aim: Component | null
  oldFocus: Element | null
  labelX?: number
  labelY?: number
  labelW?: number
  labelH?: number
  lastAim?: Component
}
export function createLens({
  renderer,
  scene,
  camera,
  canvas,
  fx,
  canOpen,
  onOpen,
  onStage,
  onClose,
}: LensOptions) {
  const root = document.createElement('section')
  root.id = 'track-lens'
  root.setAttribute('role', 'dialog')
  root.setAttribute('aria-modal', 'true')
  root.setAttribute(
    'aria-label',
    'Inspect particle. Click a component or use the left and right keys to select it. Escape returns to the chamber.',
  )
  root.tabIndex = -1
  root.hidden = true
  root.innerHTML =
    '<div class="ln-field" aria-hidden="true"></div><div class="ln-anchor"></div><span class="ln-state" aria-live="polite"></span>'
  document.body.append(root)
  const field = root.querySelector<HTMLDivElement>('.ln-field')!,
    anchor = root.querySelector<HTMLDivElement>('.ln-anchor')!,
    status = root.querySelector<HTMLSpanElement>('.ln-state')!
  const commands = new Map<string, HTMLButtonElement>()
  const focus = focusPass(renderer, scene, camera),
    wheel = new Wheel()
  const eye = camera.clone(false),
    v = new T.Vector3(),
    mouse = new T.Vector2()
  const spring = new T.Vector2(),
    velocity = new T.Vector2(),
    drift = new T.Vector2()
  const labels = new T.Group()
  labels.layers.set(1)
  const note = lettering(labels, 276, 240),
    hint = lettering(labels, 245, 44)
  const wire = new T.BufferGeometry()
  const wirePoints = new T.BufferAttribute(new Float32Array(9), 3)
  wire.setAttribute('position', wirePoints)
  const lead = new T.Line(
    wire,
    new T.LineBasicMaterial({
      color: 0xffa74b,
      transparent: true,
      opacity: 0.55,
      depthTest: false,
      depthWrite: false,
    }),
  )
  lead.layers.set(1)
  lead.frustumCulled = false
  lead.renderOrder = 599
  labels.add(lead)
  let view: LensView | null = null,
    hot: string | null = null,
    annotationHeight = 130

  function activeFormula() {
    if (!view) throw new Error('Particle inspection is closed')
    const f = view.selected.key
    return view.inverted ? opposite(f) : f
  }
  function select(row?: Component | null) {
    if (!view || !row) return
    view.selected = row
    view.inverted = false
    view.aim = null
    hot = null
    display()
  }
  function command(key: string, label: string, fn: () => void) {
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = label
    b.onclick = fn
    b.onpointerenter = b.onfocus = () => {
      hot = key
      display()
    }
    b.onpointerleave = b.onblur = () => {
      if (hot === key) {
        hot = null
        display()
      }
    }
    anchor.append(b)
    commands.set(key, b)
  }
  command('exit', 'Close', () => depth(0))
  command('parent', 'Up one level', () => {
    if (view) {
      const parent = view.selected.path.slice(0, -1)
      select(view.rows.find((r) => r.path === parent))
    }
  })
  command('stage', 'Stage sample', () => {
    if (!view?.id || !view.canStage || view.inverted || view.selected.path) return
    const id = view.id
    close()
    onStage(id)
  })
  const actions: [BranchKind, string][] = [
    ['show', 'Set target'],
    ['cd', 'Construct resonance'],
    ['id', 'Annihilation'],
  ]
  for (const [k, label] of actions)
    command(k, label, () => {
      if (!view) return
      const f = activeFormula()
      if (!canOpen(k, f)) return
      close()
      onOpen(k, f)
    })
  command('check', 'Check formula', () => {
    if (view) {
      view.notation = !view.notation
      display()
    }
  })
  command('flip', 'Opposite', () => {
    if (view) {
      view.inverted = !view.inverted
      display()
    }
  })
  function display() {
    if (!view) return
    const o = view,
      f = activeFormula(),
      nested = !!o.selected.path
    const { g, line } = note
    note.clear()
    const visible = new Set()
    function action(k: string, x: number, y: number, label?: string, color = gold) {
      const b = commands.get(k)!
      visible.add(k)
      b.hidden = false
      if (label && b.textContent !== label) b.textContent = label
      const face = '400 14px Share, monospace'
      const width = Math.ceil(line(b.textContent || '', x, y, face, hot === k ? white : color))
      b.style.cssText =
        'left:' + (x - 6) + 'px;top:' + (y - 18) + 'px;width:' + (width + 13) + 'px;height:25px'
      if (hot === k) {
        g.fillStyle = color
        g.fillRect(x, y + 4, width, 1)
      }
      return width
    }
    const row = o.selected
    const desc = (nested ? row.role + ' · ' : '') + kind(f)
    line(desc.toUpperCase(), 10, 16, '400 13px Share, monospace', gold)
    const header = line(name(f).toUpperCase(), 9, 40, '700 23px Barlow, sans-serif', white)
    g.fillStyle = '#ff9949'
    g.fillRect(10, 48, 18, 2)
    g.fillStyle = '#de8a4d85'
    g.fillRect(29, 48, Math.max(header, 144), 1)
    action('exit', Math.max(172, header + 23), 36, 'Close', muted)
    let y = 71
    if (o.canStage && !o.inverted && !nested) {
      action('stage', 10, y)
      y += 26
    }
    const enabled = actions.filter(([k]) => canOpen(k, f))
    if (enabled.length) {
      let x = 10
      for (const [k, label] of enabled) {
        g.font = '400 14px Share, monospace'
        if (x + g.measureText(label).width > 250) {
          y += 26
          x = 10
        }
        x += action(k, x, y, label, k === 'id' ? red : gold) + 20
      }
      y += 26
    }
    const check = commands.get('check')!,
      flip = commands.get('flip')!
    check.setAttribute('aria-expanded', String(o.notation))
    flip.setAttribute('aria-pressed', String(o.inverted))
    const x = action('check', 10, y, o.notation ? 'Hide formula' : 'Check formula', muted) + 30
    if (o.inverted || actions.some(([k]) => canOpen(k, opposite(f))))
      action('flip', x, y, o.inverted ? 'Original' : 'Opposite', o.inverted ? gold : muted)
    y += 26
    if (nested) {
      action('parent', 10, y, 'Up one level', muted)
      y += 26
    }
    if (o.notation) {
      g.font = '400 16px "DejaVu Sans", sans-serif'
      const expr = formula(f)
      const size = Math.min(16, (16 * 244) / g.measureText(expr).width)
      line(expr, 10, y, '400 ' + size + 'px "DejaVu Sans", sans-serif', white)
      y += 24
    }
    if (parts(row.key).length) {
      line('Select a component', 10, y + 2, '400 13px Share, monospace', '#bf9b80')
      y += 22
    }
    annotationHeight = y - 9
    for (const [k, b] of commands) if (!visible.has(k)) b.hidden = true
    const narration = name(f) + ' · ' + desc + (o.notation ? ' · ' + formula(f) : '')
    if (status.textContent !== narration) status.textContent = narration
    note.update()
  }

  function open({ f, id, x, y, canStage }: LensInput) {
    if (view || !f) return
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    const rows = components(f),
      model = makeModel(f, fx)
    scene.add(model.root, labels)
    view = {
      f,
      id,
      x,
      y,
      canStage,
      model,
      rows,
      selected: rows[0],
      inverted: false,
      notation: false,
      fromX: (x ?? w / 2) / w,
      fromY: (y ?? h / 2) / h,
      z: reduced.matches ? 1 : 0,
      goal: 1,
      at: performance.now(),
      aim: null,
      oldFocus: document.activeElement,
    }
    mouse.set(-1e4, -1e4)
    spring.set(0, 0)
    velocity.set(0, 0)
    wheel.clear()
    hot = null
    labels.visible = false
    anchor.hidden = true
    root.hidden = false
    field.style.cursor = 'zoom-out'
    root.focus({ preventScroll: true })
    display()
    document.fonts.ready.then(() => {
      if (view?.model === model) display()
    })
  }
  function close() {
    if (!view) return
    const { oldFocus, model } = view
    view = null
    labels.removeFromParent()
    model.dispose()
    root.hidden = true
    onClose?.()
    if (oldFocus instanceof HTMLElement) oldFocus.focus({ preventScroll: true })
  }
  function depth(value: number) {
    if (!view) return
    view.goal = clamp(value, 0, 1)
    if (!view.goal && reduced.matches) close()
  }

  function mark(path: string, w: number, h: number) {
    if (!view) return null
    const part = view.model.region(path)
    if (!part) return null
    v.setFromMatrixPosition(part.g.matrixWorld).applyMatrix4(eye.matrixWorldInverse)
    const depth = -v.z
    const radius =
      (part.g.matrixWorld.getMaxScaleOnAxis() * part.r * h * eye.projectionMatrix.elements[5]) /
      (2 * depth)
    v.applyMatrix4(eye.projectionMatrix)
    return { x: ((1 + v.x) * w) / 2, y: ((1 - v.y) * h) / 2, r: radius }
  }
  function annotate(w: number, h: number, d: number, cx: number, fit: number) {
    if (!view) return
    const o = view
    labels.visible = o.goal > 0 && o.z > 0.44
    anchor.hidden = !labels.visible
    if (!labels.visible) return
    const p = mark(o.selected.path, w, h) || mark('', w, h)
    if (!p) return
    const x = clamp(Math.max(cx + fit * h + 22, p.x + p.r + 32), 8, w - 264)
    // Keep the click targets anchored while the user moves across the text.
    const y = clamp(p.y - 44, 18, h - annotationHeight - 12)
    if (hot == null || o.labelX == null || o.labelY == null || o.labelW !== w || o.labelH !== h) {
      o.labelX = Math.round(x)
      o.labelY = Math.round(y)
      o.labelW = w
      o.labelH = h
    }
    const lx = o.labelX,
      ly = o.labelY
    note.place(eye, lx, ly, w, h, d)
    anchor.style.transform = 'translate(' + lx + 'px,' + ly + 'px)'
    const proj = eye.projectionMatrix.elements
    function endpoint(i: number, u: number, v: number) {
      wirePoints.setXYZ(
        i,
        (((2 * u) / w - 1 + proj[8]) * d) / proj[0],
        ((1 - (2 * v) / h + proj[9]) * d) / proj[5],
        -d,
      )
    }
    lead.quaternion.copy(eye.quaternion)
    lead.position.copy(eye.position)
    endpoint(0, p.x + p.r * 0.79, p.y)
    endpoint(1, lx - 12, ly + 49)
    endpoint(2, lx + 10, ly + 49)
    wirePoints.needsUpdate = true
    const over = o.aim
    const q = over && over !== o.selected && mark(over.path, w, h)
    hint.plane.visible = !!q
    if (q && over) {
      if (o.lastAim !== over) {
        hint.clear()
        hint.line(name(over.key) + ' · ' + over.role, 8, 24, '400 14px Share, monospace', white)
        hint.update()
        o.lastAim = over
      }
      hint.place(eye, clamp(q.x - 45, 10, w - 235), clamp(q.y - q.r - 32, 8, h - 48), w, h, d)
    }
  }
  function draw(now: number) {
    if (!view) return
    const o = view
    const dt = clamp(now - o.at, 1, 80)
    o.at = now
    o.z = reduced.matches
      ? o.goal
      : T.MathUtils.lerp(o.z, o.goal, 1 - Math.exp(-dt * (o.goal ? 0.011 : 0.021)))
    if (Math.abs(o.z - o.goal) < (o.goal ? 0.001 : 0.02)) o.z = o.goal
    if (!o.goal && !o.z) {
      close()
      return
    }
    const { model, z } = o
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    const cx = Math.min(0.5 * w, (w - 270) * 0.64),
      cy = h * 0.5
    const fit = Math.min(model.fit + 0.025, 0.34, ((w - 300) * 0.44) / h)
    const reach = ease(z / 0.55)
    const radius = 0.047
    eye.copy(camera, false)
    eye.near = 0.002
    eye.updateProjectionMatrix()
    const proj = eye.projectionMatrix.elements
    const start = 1.28,
      finish = (radius * proj[5]) / (2 * fit)
    const distance = start * Math.pow(finish / start, 0.64 * z + 0.36 * (1 - (1 - z) ** 4))
    const nx = 2 * T.MathUtils.lerp(o.fromX, cx / w, reach) - 1
    const ny = 1 - 2 * T.MathUtils.lerp(o.fromY, cy / h, reach)
    const source = model.root.position
      .set(
        ((o.fromX * 2 - 1 + proj[8]) * start) / proj[0],
        ((1 - o.fromY * 2 + proj[9]) * start) / proj[5],
        -start,
      )
      .applyQuaternion(camera.quaternion)
      .add(camera.position)
    v.set(((nx + proj[8]) * distance) / proj[0], ((ny + proj[9]) * distance) / proj[5], -distance)
    eye.position.copy(source).sub(v.applyQuaternion(camera.quaternion))
    eye.updateMatrixWorld(true)
    model.root.quaternion.copy(eye.quaternion)
    model.root.scale.setScalar(radius / model.radius)
    model.open(z)
    if (!reduced.matches) {
      const seconds = Math.min(48, dt) / 1000
      drift.set(mouse.x - cx, mouse.y - cy)
      drift.multiplyScalar(0.085 * reach * (1 - ease(drift.length() / (fit * h * 1.4) - 0.24)))
      velocity
        .addScaledVector(drift.sub(spring), seconds * 240)
        .multiplyScalar(Math.exp(-seconds * 17))
      spring.addScaledVector(velocity, seconds)
      v.set(spring.x, -spring.y, 0).multiplyScalar((2 * distance) / (h * proj[5]))
      model.root.position.add(v.applyQuaternion(camera.quaternion))
    }
    model.root.updateMatrixWorld(true)
    model.animate(eye, reduced.matches ? 0 : now * 0.001, spring)
    const row = o.aim || o.selected
    const region = row.path && model.region(row.path)
    model.illuminate(region ? { g: region.cluster || region.g } : null, true)
    annotate(w, h, distance, cx, fit)
    focus(z, scene, eye, false)
  }
  function hit(e: PointerEvent) {
    if (!view || view.z < 0.24) return null
    const r = canvas.getBoundingClientRect()
    const part = view.model.pickPart(e.clientX - r.left, e.clientY - r.top, eye, r.width, r.height)
    if (!part) return null
    const parent = view.selected.path
    const depth = part.path.startsWith(parent) ? parent.length + 1 : 1
    return view.rows.find((row) => row.path === part.path.slice(0, depth))
  }
  field.onpointermove = (e) => {
    if (!view) return
    mouse.set(e.clientX, e.clientY)
    view.aim = hit(e) ?? null
    field.style.cursor = view.aim ? 'pointer' : 'zoom-out'
  }
  field.onpointerleave = () => {
    mouse.set(-1e4, -1e4)
    if (view) view.aim = null
  }
  field.onpointerdown = (e) => {
    if (!view || e.button !== 0) return
    e.stopPropagation()
    const row = hit(e)
    if (row) {
      select(row)
      depth(1)
    } else if (view.z > 0.24) depth(0)
  }
  field.addEventListener(
    'wheel',
    (e) => {
      if (!view) return
      e.preventDefault()
      e.stopPropagation()
      const delta = wheel.zoom(
        performance.now(),
        e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? 400 : 1),
      )
      if (delta) depth(view.goal + delta)
    },
    { passive: false },
  )
  window.addEventListener(
    'keydown',
    (e) => {
      if (!view) return
      if (e.key === 'Escape') {
        e.stopPropagation()
        e.preventDefault()
        depth(0)
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault()
        e.stopPropagation()
        const rows = view.rows,
          n = rows.length
        select(rows[(rows.indexOf(view.selected) + (e.key === 'ArrowRight' ? 1 : -1) + n) % n])
        depth(1)
      } else if (['+', '=', '-', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        e.preventDefault()
        e.stopPropagation()
        depth(view.goal + (['-', 'ArrowDown'].includes(e.key) ? -0.18 : 0.18))
      } else if (e.key === 'Tab') {
        const buttons = [...commands.values()].filter((b) => b.offsetWidth)
        if (!buttons.length) return
        const idx = buttons.findIndex((button) => button === document.activeElement)
        e.preventDefault()
        buttons[(idx + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length]?.focus()
      }
    },
    true,
  )
  return {
    open,
    draw,
    close,
    get active() {
      return !!view
    },
  }
}
