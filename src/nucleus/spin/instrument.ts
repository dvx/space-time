import * as THREE from 'three'
import { magneticField } from '../field'
import { createModelView, placeModel, type PlacedModel } from '../model-view'
import { transfers } from '../transfers'
import { insideField, shelfCenter, workbench, type WorkbenchTextures } from '../workbench'

export type Demo = {
  model: string
  inputs: string[]
  up: boolean
  spins: boolean[]
  invert: boolean
}
export function instrument(
  canvas: HTMLCanvasElement,
  gpu: THREE.WebGLRenderer,
  fx: WorkbenchTextures,
) {
  const listeners = new AbortController()
  const { signal } = listeners
  const bench = workbench(fx)
  const fields = [magneticField(bench.scene, fx, true), magneticField(bench.scene, fx, true)]
  const camera = new THREE.PerspectiveCamera(67, 1, 0.003, 32)
  const transfer = transfers(fx)
  const ring = createModelView(bench.scene, fx, '~')
  const attachment = new THREE.Vector3()
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  const cursor = { x: -3000, y: -3000 }
  let width = 0,
    height = 0
  let main: PlacedModel | undefined
  let items: PlacedModel[] = []
  let state: Demo
  let enteredAt = 0,
    steady = false
  let press: (key: string) => void
  let carrying = false,
    snapped = false,
    grabbedShell = false
  let stopDrag: (() => void) | undefined
  function set(next: Demo, activate: (key: string) => void) {
    press = activate
    if (!state || next.model !== state.model) {
      main?.model.dispose()
      main = createModelView(bench.scene, fx, next.model)
      enteredAt = performance.now()
    }
    if (!state || next.inputs.join(',') !== state.inputs.join(',')) {
      items.forEach((o) => o.model.dispose())
      items = next.inputs.map((key) => createModelView(bench.scene, fx, key))
    }
    if (state && state.up !== next.up) bench.release(next.up)
    if (state)
      next.inputs.forEach((key, i) => {
        if (state.inputs[i] === key && state.spins[i] !== next.spins[i])
          fields[i].release(next.spins[i])
      })
    state = next
    steady = false
  }
  function highlight(path: string) {
    main?.model.illuminate(
      path ? main.model.region(path === 'whole' ? '' : path) : null,
      path !== 'whole',
    )
    steady = false
  }
  function focusedAtom(x: number, y: number) {
    if (!state) return ''
    const part = main?.model.pickPart(x, y, camera, width, height, true)
    return part && state.inputs.includes(part.key) ? part.key : ''
  }
  function shellAt(x: number, y: number) {
    const hit = main?.model.pickPart(x, y, camera, width, height, true)
    return hit?.shell ? hit : null
  }
  function invert(preview: (count: number | null) => void, commit: (count: number) => void) {
    stopDrag?.()
    let grip: {
      id: number
      x: number
      y: number
      remove: boolean
      next: number
      radius: number
    } | null = null
    function start(e: PointerEvent) {
      if (
        !state?.invert ||
        grip ||
        !e.isPrimary ||
        e.button !== 0 ||
        !(e.target instanceof Element)
      )
        return
      const target = e.target
      const hit = target === canvas && shellAt(e.clientX, e.clientY)
      if (!hit && !target.closest('[data-invert]')) return
      grabbedShell = !!hit
      const next = state.model.length - 1 + (hit ? -1 : 1)
      if (next > 12) return
      grip = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        remove: !!hit,
        next,
        radius: hit ? THREE.MathUtils.clamp(hit.radius * 0.85, 36, 85) : 34,
      }
      target.setPointerCapture(e.pointerId)
      e.preventDefault()
    }
    function move(e: PointerEvent) {
      if (!grip || e.pointerId !== grip.id) return
      const x = e.clientX,
        y = e.clientY
      if (!carrying) {
        if (Math.hypot(x - grip.x, y - grip.y) < 5) return
        carrying = true
        transfer.grab('~')
        canvas.style.cursor = 'grabbing'
      }
      const r = Math.min(height * 0.153, width * 0.103) * 1.51
      const inside = insideField(x, y, width, height, r * 1.12)
      const valid = inside !== grip.remove
      if (valid !== snapped) {
        snapped = valid
        preview(valid ? grip.next : null)
      }
      transfer.move(x, y, valid && !grip.remove ? 0 : grip.radius)
      steady = false
    }
    function clear() {
      grip = null
      carrying = snapped = steady = false
      transfer.release()
      canvas.style.cursor = ''
    }
    function cancel() {
      if (!grip) return
      preview(null)
      clear()
    }
    function release(e: PointerEvent) {
      if (!grip || e.pointerId !== grip.id) return
      move(e)
      if (carrying && (!snapped || grip.remove)) transfer.poof()
      if (snapped) commit(grip.next)
      cancel()
    }
    const events = new AbortController()
    const options = { signal: events.signal }
    window.addEventListener('pointerdown', start, options)
    window.addEventListener('pointermove', move, options)
    window.addEventListener('pointerup', release, options)
    window.addEventListener('pointercancel', cancel, options)
    window.addEventListener('lostpointercapture', cancel, options)
    window.addEventListener('blur', cancel, options)
    window.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Escape') cancel()
      },
      options,
    )
    function stop() {
      if (events.signal.aborted) return
      events.abort()
      clear()
      grabbedShell = false
      stopDrag = undefined
    }
    stopDrag = stop
    return stop
  }
  // Releasing a dragged shell over the core must not flip its spin.
  canvas.addEventListener(
    'pointerdown',
    () => {
      grabbedShell = false
    },
    { signal },
  )
  canvas.addEventListener(
    'click',
    (e) => {
      if (grabbedShell) return
      const key = focusedAtom(e.clientX, e.clientY)
      if (key) press(key)
    },
    { signal },
  )
  document.addEventListener(
    'pointermove',
    (e) => {
      cursor.x = e.clientX
      cursor.y = e.clientY
      if (e.target === canvas && state && !carrying) {
        const peel = state.invert && shellAt(cursor.x, cursor.y)
        canvas.style.cursor = peel
          ? 'grab'
          : focusedAtom(cursor.x, cursor.y)
            ? 'pointer'
            : 'default'
        if (state.invert) highlight(peel ? 'whole' : '')
      }
    },
    { signal },
  )
  document.addEventListener(
    'pointerout',
    (e) => {
      if (e.relatedTarget === null) cursor.x = cursor.y = -3000
    },
    { signal },
  )
  function draw(now: number) {
    if (!state || !main || document.hidden) return
    const still = reduced.matches
    if (width !== innerWidth || height !== innerHeight) {
      width = innerWidth
      height = innerHeight
      camera.aspect = width / height
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.max(0.62, 0.79 / camera.aspect)))
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      steady = false
    }
    if (steady && still) return
    steady = true
    const t = still ? 1 : now * 0.001
    const size = Math.min(height * 0.153, width * 0.103)
    const grow = still
      ? 1
      : 1 - 0.09 * (1 - THREE.MathUtils.smoothstep(now - enteredAt, 0, 305)) ** 3
    const spacing = Math.min(312, Math.max(192, height * 0.285))
    const slot = shelfCenter(height)
    const signal = {
      mouse: cursor,
      dragging: false,
      valid: false,
      invalid: false,
      empty: false,
      attachment: null,
      flow: state.up ? -1 : 1,
    }
    const scale = state.model === 'A' || state.model === 'B' ? 0.86 : 1
    placeModel(
      main,
      camera,
      width,
      height,
      width / 2,
      height * 0.391,
      size * scale * grow,
      1.282,
      t,
    )
    const hit = Math.min(height * 0.056, 52)
    ring.model.root.visible = state.invert
    if (state.invert) {
      const x = width / 2 + spacing / 2
      const hover = Math.hypot(x - cursor.x, slot - cursor.y) < hit * 1.9
      placeModel(ring, camera, width, height, x, slot, hit * (hover ? 1 : 0.85), 1.56, t)
    }
    fields.forEach((field, i) => {
      const item = items[i]
      field.visible(!!item)
      if (!item) return
      const x = width / 2 + (i - (items.length + Number(state.invert) - 1) * 0.5) * spacing
      const hover = Math.hypot(x - cursor.x, slot - cursor.y) < hit * 1.9
      placeModel(item, camera, width, height, x, slot, hit * (hover ? 0.81 : 0.71), 1.56, t)
      const flow = state.spins[i] ? -1 : 1
      field.draw(camera, width, height, hit * 1.23, now, still, {
        ...signal,
        center: { x, y: slot },
        flow,
      })
    })
    attachment
      .set(cursor.x - width / 2, height * 0.391 - cursor.y, 0)
      .normalize()
      .multiplyScalar(1 / 1.51)
    bench.draw(
      gpu,
      camera,
      width,
      height,
      size * 1.51,
      {
        ...signal,
        dragging: carrying,
        valid: snapped,
        attachment: snapped ? attachment : null,
      },
      now,
      still,
    )
    transfer.draw(gpu, camera, width, height, still ? 0 : now)
  }
  function dispose() {
    listeners.abort()
    stopDrag?.()
    canvas.style.cursor = ''
    transfer.dispose()
    main?.model.dispose()
    ring.model.dispose()
    for (const item of items) item.model.dispose()
    for (const field of fields) field.dispose()
    bench.dispose()
  }
  return { set, highlight, invert, draw, dispose }
}
