import type { RunResult } from './timeline'
import type { assets } from './orbits'
import * as T from 'three'
import { makeDetector } from '@render/detector'
import { formula, makeModel } from '@render/nucleus'
import { particleName } from '@game/particle-names'
import { focusPass } from '@render/focus'
import { clamp, Wheel } from '@ui/wheel'
import { zoomPlot } from '@ui/zoom-plot'

import './atlas.css'

const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const smooth = (u: number) => {
  u = clamp(u, 0, 1)
  return u * u * (3 - 2 * u)
}

// ATLAS uses the chamber renderer throughout the event.
interface AtlasOptions {
  scene: T.Scene
  camera: T.PerspectiveCamera
  renderer: T.WebGLRenderer
  canvas: HTMLCanvasElement
  fx: ReturnType<typeof assets>
  onExtract(index: number): void
  onExit(): void
}
type Detector = ReturnType<typeof makeDetector>
type Hit = NonNullable<ReturnType<Detector['hit']>>
interface Inspection {
  i: number
  model: ReturnType<typeof makeModel>
  eye: T.PerspectiveCamera
  ball: NonNullable<ReturnType<Detector['resolve']>>
  radius: number
  z: number
  goal: number
  last: number | null
  virtual: boolean
}
export function createAtlas({
  renderer,
  scene,
  camera,
  canvas,
  fx,
  onExtract,
  onExit,
}: AtlasOptions) {
  const overlay = document.createElement('div')
  overlay.id = 'track-atlas'
  overlay.setAttribute('aria-label', 'ATLAS event display')
  overlay.hidden = true
  overlay.innerHTML = `
  <div class="at-phase" hidden>
   <div class="eu-sync-ro eu-sync-part"><span id="particleName" class="eu-sync-ro-k"></span></div>
   <svg class="eu-sync-svg eu-sync-part eu-sync-phase" viewBox="-3 -4 496 274" aria-hidden="true"></svg>
   <button class="at-check" aria-expanded="false">Check formula</button>
   <div class="at-formula" hidden></div>
  </div>
  <button class="at-take eu-btn" data-variant="emergency" hidden>Extract</button>
  <button class="at-exit" title="Leave experiment (Esc)">Leave experiment</button>
  <div class="at-tip" role="status"></div>
 `
  const get = <E extends HTMLElement = HTMLDivElement>(name: string) =>
    overlay.querySelector<E>('.at-' + name)!
  const take = get<HTMLButtonElement>('take'),
    check = get<HTMLButtonElement>('check'),
    notation = get('formula'),
    tip = get('tip')
  const exit = get<HTMLButtonElement>('exit'),
    phase = get('phase'),
    plot = zoomPlot(phase)
  // The plot binds its label before the id changes.
  phase.querySelector('#particleName')!.id = 'atParticleName'
  document.body.append(overlay)
  const focus = focusPass(renderer, scene, camera),
    wheel = new Wheel()
  const orbit = new T.Quaternion(),
    euler = new T.Euler(0, 0, 0, 'YXZ')
  const projected = new T.Vector3()
  let row: RunResult | null = null,
    det: Detector | null = null,
    look: Inspection | null = null
  let drag: { x: number; y: number; id: number; moved: boolean } | null = null
  let hover: Hit | null = null,
    selected: Hit['id'][] = [],
    origin: T.Vector2 | null = null
  let start: number | null = null,
    nowFraction = 0,
    previousTip = ''
  let viewWidth = 0,
    viewHeight = 0,
    oldCursor = '',
    oldLabel: string | null = null,
    oldFocus: Element | null = null,
    dirty = true
  let lastDraw = -1
  function hint(message = '') {
    if (!det || !row) return
    const normal = look
      ? ''
      : !row.products.length
        ? row.reason || 'No reaction. Only debris remains.'
        : row.annihilated
          ? 'Inspect the particle at the center.'
          : selected.length
            ? 'Select the other end of the same fork.'
            : row.products.some((_, i) => det!.group(i).length === 2)
              ? 'Select both ends of a fork to inspect the particle.'
              : 'Select the bright end of a track.'
    const text = message || normal
    if (text !== previousTip) {
      tip.textContent = text
      previousTip = text
    }
    tip.classList.toggle('at-alert', !!message || !row.products.length)
  }
  function resetReadout() {
    check.setAttribute('aria-expanded', 'false')
    check.textContent = 'Check formula'
    notation.hidden = true
  }
  function controls() {
    const ready = nowFraction >= 1
    phase.hidden = !look || !look.goal
    take.hidden = take.disabled = phase.hidden || !look || look.z < 0.6
    exit.hidden = !ready || !!look
    canvas.style.cursor = ready
      ? look
        ? 'zoom-out'
        : hover?.stable
          ? 'pointer'
          : hover
            ? 'crosshair'
            : 'grab'
      : 'default'
    if (ready) hint()
  }
  function open(result: RunResult, at: T.Vector2 | null = null) {
    if (det) close()
    row = result
    det = makeDetector(fx, row)
    origin = at?.clone?.() || at
    euler.set(0, 0, 0, 'YXZ')
    orbit.identity()
    oldCursor = canvas.style.cursor
    oldLabel = canvas.getAttribute('aria-label')
    oldFocus = document.activeElement
    canvas.setAttribute(
      'aria-label',
      'ATLAS. Drag to rotate. Click bright endpoints or use number keys to inspect products.',
    )
    canvas.focus({ preventScroll: true })
    selected = []
    hover = look = drag = null
    wheel.clear()
    start = null
    nowFraction = 0
    lastDraw = -1
    dirty = true
    overlay.hidden = false
    previousTip = tip.textContent = ''
    controls()
  }
  function releaseLook() {
    if (!look) return
    const { model, ball, radius } = look
    model.dispose()
    ball.traverse((o) => o.layers.set(0))
    ball.visible = true
    ball.scale.setScalar(radius)
    look = null
    selected = []
    hover = null
    det?.resolve(null)
    dirty = true
  }
  function close() {
    if (!det) return
    releaseLook()
    if (drag && canvas.hasPointerCapture(drag.id)) canvas.releasePointerCapture(drag.id)
    drag = hover = null
    det.dispose()
    det = null
    row = null
    overlay.hidden = true
    canvas.style.cursor = oldCursor
    if (oldLabel == null) canvas.removeAttribute('aria-label')
    else canvas.setAttribute('aria-label', oldLabel)
    if (oldFocus instanceof HTMLElement && oldFocus.isConnected)
      oldFocus.focus({ preventScroll: true })
  }
  function back() {
    if (look) {
      look.goal = 0
      wheel.hold()
      controls()
    } else if (selected.length) {
      selected = []
      controls()
      dirty = true
    } else onExit()
  }
  function inspect(i: number) {
    if (!row || !det || nowFraction < 1 || !row.products[i]) return
    if (look?.i === i) {
      look.goal = 1
      controls()
      return
    }
    releaseLook()
    const node = row.products[i]
    const ball = det.resolve(i)
    if (!ball) return
    selected = det.group(i)
    hover = null
    const model = makeModel(node.f, fx),
      eye = det.camera.clone(false)
    eye.near = 0.003
    ball.getWorldPosition(model.root.position)
    ball.traverse((o) => o.layers.set(1))
    det.scene.add(model.root)
    look = {
      i,
      model,
      eye,
      ball,
      radius: ball.scale.x,
      z: 0,
      goal: 1,
      last: null,
      virtual: node.virtual,
    }
    notation.textContent = formula(node.f)
    resetReadout()
    plot.pickChannels()
    take.setAttribute('aria-label', 'Extract ' + particleName(node.f))
    controls()
  }
  function pick(hit: Hit | null) {
    if (!det) return
    if (!hit) {
      selected = []
      controls()
      dirty = true
      return
    }
    if (!hit.stable) {
      hint('Debris. Select a bright endpoint instead.')
      return
    }
    const ids = det.group(hit.product)
    if (ids.length === 1 || selected.some((id) => id !== hit.id && ids.includes(id)))
      return inspect(hit.product)
    const crossed = selected.length && !ids.includes(selected[0])
    selected = [hit.id]
    dirty = true
    controls()
    if (crossed) hint('Different fork. Select the matching endpoint.')
  }
  function rotate(dx: number, dy: number) {
    euler.x = (euler.x + dy) % (Math.PI * 2)
    euler.y = (euler.y + dx) % (Math.PI * 2)
    orbit.setFromEuler(euler)
    hover = null
    dirty = true
  }
  function restoreView() {
    if (!det || look) return
    euler.set(0, 0, 0, 'YXZ')
    rotate(0, 0)
  }
  check.onclick = () => {
    notation.hidden = !notation.hidden
    check.textContent = notation.hidden ? 'Check formula' : 'Hide formula'
    check.setAttribute('aria-expanded', String(!notation.hidden))
  }
  function extract() {
    if (look && !take.disabled) onExtract(look.i)
  }
  take.onclick = extract
  exit.onclick = () => onExit()

  // Preserve the event camera orientation during inspection.
  function drawLook(now: number, w: number, h: number) {
    if (!look || !det || !row) return
    const { eye, ball, model, radius } = look
    const dt = look.last == null ? 16 : clamp(now - look.last, 0, 100)
    look.last = now
    const speed = look.goal === 0 ? 0.022 : 0.012
    look.z += (look.goal - look.z) * (reduced.matches ? 1 : 1 - Math.exp(-dt * speed))
    if (Math.abs(look.goal - look.z) < 0.006) look.z = look.goal
    if (!look.z && !look.goal) {
      releaseLook()
      controls()
      return
    }
    take.hidden = take.disabled = look.z < 0.6 || look.goal === 0
    const z = look.z,
      home = det.camera,
      approach = smooth(z / 0.38)
    eye.aspect = w / h
    eye.updateProjectionMatrix()
    eye.projectionMatrix.elements[9] = home.projectionMatrix.elements[9] * (1 - approach)
    eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
    const dest = model.root.position
    eye.quaternion.copy(home.quaternion)
    const reveal = model.open(z)
    ball.visible = reveal < 1
    ball.scale.setScalar(radius * (1 - reveal))
    model.root.scale.setScalar(radius / model.radius)
    model.root.quaternion.copy(eye.quaternion)
    model.root.updateMatrixWorld(true)
    const local = projected.copy(dest).applyMatrix4(home.matrixWorldInverse)
    const fit = Math.min(model.fit, (0.29 * w) / h)
    const base = -local.z,
      near = (radius * eye.projectionMatrix.elements[5]) / (2 * fit)
    const distance = base * Math.pow(near / base, z),
      offset = ((1 - approach) * distance) / base
    local.set(-local.x * offset, -local.y * offset, distance)
    eye.position.copy(dest).add(local.applyQuaternion(eye.quaternion))
    eye.updateMatrixWorld(true)
    // Reserve the final particle width before placing the controls.
    if (!phase.hidden) {
      const offset = fit * h + Math.max(30, h * 0.055)
      const width = Math.min(w * 0.28, clamp(Math.min(w * 0.5 - offset - 20, h * 0.3), 150, 282))
      phase.style.width = Math.round(width) + 'px'
      phase.style.left = Math.round(Math.min(w - width - 18, w * 0.5 + offset)) + 'px'
      take.style.right = Math.round(Math.min(w - 116, w * 0.5 + offset)) + 'px'
      plot.draw(z, look.goal, particleName(row.products[look.i].f))
    }
    model.animate(eye, reduced.matches ? 0 : now * 0.001)
    focus(z, det.scene, eye, look.virtual && !reduced.matches)
  }
  function draw(now: number) {
    if (!det || !row) return
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    if (w !== viewWidth || h !== viewHeight) {
      viewWidth = w
      viewHeight = h
      dirty = true
    }
    if (look) {
      drawLook(now, w, h)
      if (look) return
    }
    if (start == null) start = now
    const duration = row.annihilated ? 1630 : 1200
    const old = nowFraction
    nowFraction = reduced.matches ? 1 : clamp((now - start) / duration, 0, 1)
    if (nowFraction === 1 && old < 1) controls()
    // Virtual products animate after the detector settles.
    if (!dirty && old === 1 && (!row.products.some((p) => p.virtual) || now - lastDraw < 42)) return
    det.update({
      t: nowFraction,
      orbit,
      w,
      h,
      hover: hover?.id,
      selected,
      origin: nowFraction < 0.51 ? origin : null,
      margin: Math.min(50, h * 0.08),
    })
    renderer.render(det.scene, det.camera)
    lastDraw = now
    dirty = false
  }
  const hitAt = (e: MouseEvent) => {
    const bounds = canvas.getBoundingClientRect()
    return det?.hit(e.clientX - bounds.left, e.clientY - bounds.top) ?? null
  }
  function listen<K extends keyof WindowEventMap>(
    target: EventTarget,
    event: K,
    fn: (event: WindowEventMap[K]) => void,
    options: AddEventListenerOptions = {},
  ) {
    target.addEventListener(
      event,
      (e) => {
        if (!det) return
        e.stopImmediatePropagation()
        fn(e as WindowEventMap[K])
      },
      { capture: true, ...options },
    )
  }
  listen(canvas, 'pointerdown', (e) => {
    if (nowFraction < 1 || e.button !== 0 || drag) return
    e.preventDefault()
    canvas.focus({ preventScroll: true })
    canvas.setPointerCapture(e.pointerId)
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false }
  })
  listen(canvas, 'pointermove', (e) => {
    if (nowFraction < 1 || look) return
    if (drag) {
      if (e.pointerId !== drag.id) return
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y
      if (!drag.moved && Math.hypot(dx, dy) < 4) return
      drag.moved = true
      drag.x = e.clientX
      drag.y = e.clientY
      rotate(-dx * 0.006, -dy * 0.006)
      canvas.style.cursor = 'grabbing'
    } else {
      const hit = hitAt(e)
      if (hit?.id !== hover?.id) {
        hover = hit
        dirty = true
        canvas.style.cursor = hit?.stable ? 'pointer' : hit ? 'crosshair' : 'grab'
      }
    }
  })
  listen(canvas, 'pointercancel', () => {
    drag = null
  })
  listen(canvas, 'pointerup', (e) => {
    if (!drag || drag.id !== e.pointerId) return
    const { moved } = drag
    drag = null
    if (moved) {
      controls()
      return
    }
    if (look) {
      if (
        !look.model.contains(
          e.clientX,
          e.clientY,
          look.eye,
          canvas.clientWidth,
          canvas.clientHeight,
        )
      )
        back()
      else look.goal = 1
    } else pick(hitAt(e))
  })
  listen(
    canvas,
    'wheel',
    (e) => {
      e.preventDefault()
      if (drag || nowFraction < 1) return
      const dy = e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? 400 : 1)
      const delta = wheel.zoom(performance.now(), dy)
      if (!delta) return
      if (look) {
        look.goal = clamp(look.goal + delta, 0, 1)
        if (look.goal < 0.06) back()
        else controls()
      } else if (delta > 0) pick(hitAt(e))
      else if (selected.length) back()
    },
    { passive: false },
  )
  listen(window, 'keydown', (e) => {
    if (!row || e.ctrlKey || e.metaKey || e.altKey) return
    if (e.key === 'Escape') {
      e.preventDefault()
      if (!e.repeat) back()
      return
    }
    if (nowFraction < 1) return
    if (/^[1-9]$/.test(e.key)) {
      inspect(+e.key - 1)
      return
    }
    if (
      e.key === 'Enter' &&
      !(e.target instanceof Element && overlay.contains(e.target) && e.target.matches('button'))
    ) {
      e.preventDefault()
      if (look) extract()
      else if (row.products.length === 1) inspect(0)
      else if (!row.products.length) onExit()
      return
    }
    if (look) return
    const axis: Record<string, [number, number]> = {
      ArrowLeft: [-0.1, 0],
      ArrowRight: [0.1, 0],
      ArrowUp: [0, 0.1],
      ArrowDown: [0, -0.1],
    }
    if (e.key === 'Home') {
      e.preventDefault()
      restoreView()
    } else if (Object.hasOwn(axis, e.key)) {
      e.preventDefault()
      rotate(...axis[e.key])
    }
  })
  return {
    get active() {
      return !!det
    },
    open,
    close,
    draw,
  }
}
