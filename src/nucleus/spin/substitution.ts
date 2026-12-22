import * as T from 'three'
import { particleName as name } from '@game/particle-names'
import type { Formula } from '@logic/formula'
import { persist, type Progress } from '../campaign'
import { laws, lessons } from '../chapter'
import { $, element } from '../dom'
import type { Level } from '../levels'
import { createModelView, placeModel, type Point } from '../model-view'
import { markPlaceholders } from '../palette'
import { transfers } from '../transfers'
import { shelfCenter, workbench, type WorkbenchTextures } from '../workbench'
import type { metaparticle } from './metaparticle'
import './analysis.css'
import './substitution.css'

// forallx §8.3 and QED 2.2(a). One substitution throughout a rule, even for a Bond.
const [placeholder, relation, pattern] = laws.dn.pattern
const substitute = (input: Formula) => pattern.replaceAll(placeholder, input)

function guidance(level: Level, input?: Formula) {
  const bond = level.control === 'meta-bond'
  const goal = name(level.goal)
  if (!input) {
    return bond
      ? lessons[level.title][0] + ' Drag the Bond onto either cube. Where will the two shells go?'
      : 'Rho gave us Rho-2. Delta gave us Delta-2. A **metaparticle** is a placeholder for any particle. Drag a sample onto either cube to make **Delta-3**. Both cubes will change together.'
  }
  const output = substitute(input)
  if (output !== level.goal) {
    const result = name(input) + ' gives us ' + name(output) + '. '
    return (
      result +
      (bond
        ? 'Try the whole Bond in place of ' + name(input) + '.'
        : 'To make ' + goal + ', start with a particle that already has one shell.')
    )
  }
  return bond
    ? 'Both cubes now stand for ' + name(input) + '. The two shells go around the whole Bond.'
    : 'Delta-1 takes the place of both cubes. It already has one shell. Two more give us Delta-3. You can find the rule in **Discoveries**.'
}

export function substitution(
  level: Level,
  progress: Progress,
  renderer: T.WebGLRenderer,
  fx: WorkbenchTextures,
  explain: (text: string) => void,
  complete: () => void,
) {
  const bench = workbench(fx)
  const camera = new T.PerspectiveCamera(67, 1, 0.003, 32)
  const transfer = transfers(fx)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const events = new AbortController()
  const { signal } = events
  const shelf = level.givens.map((f) => createModelView(bench.scene, fx, f))
  const mouse = { x: -3000, y: -3000 }
  const host = element('div', null, 'spin-ui substitution')
  const diagram = element('div', null, 'shellPairs')
  const pair = element('div', null, 'example')
  const left = element('span', null, 'sample')
  const right = element('span', null, 'sample')
  pair.setAttribute('aria-live', 'polite')
  pair.append(left, element('span', relation, 'relation'), right)
  diagram.append(pair)
  const inputs = element('div', null, 'inputs')
  host.append(diagram, inputs)
  document.body.append(host)
  document.body.classList.add('building', 'analyzing')
  $('builder').hidden = false
  $('synthPurpose').textContent = 'Metaparticles'
  $('draftName').textContent = laws.dn.name
  $('chamber').setAttribute('aria-label', level.title)
  $('chamber').style.cursor = 'default'

  function createPair(key: Formula) {
    const models = [key, substitute(key)].map((f) => createModelView(bench.scene, fx, f))
    const cubes: ReturnType<typeof metaparticle>[] = []
    if (key === placeholder) {
      for (const item of models) markPlaceholders(item.model, item.f, cubes)
    }
    return {
      models,
      cubes,
      dispose() {
        for (const cube of cubes) cube.dispose()
        for (const item of models) item.model.dispose()
      },
    }
  }
  let current = createPair(progress.model ?? placeholder)
  function labels(key?: Formula) {
    left.textContent = key ? name(key) : 'Metaparticle'
    right.textContent = key ? name(substitute(key)) : 'Metaparticle + two shells'
  }
  function choose(key: Formula) {
    settling = false
    if (signal.aborted) return
    current.dispose()
    current = createPair(key)
    progress.model = key
    labels(key)
    explain(guidance(level, key))
    if (substitute(key) === level.goal && !progress.solved) complete()
    persist()
  }
  labels(progress.model)
  explain(guidance(level, progress.model))

  type Drag = { id: number; key: Formula; origin: Point; moved: boolean; target?: Point }
  let drag: Drag | undefined
  let settling = false
  function dropPoint(x: number, y: number) {
    const [a, b] = current.models
    const point = x < innerWidth / 2 ? a : b
    return Math.hypot(point.x - x, point.y - y) <= b.r + 18 ? point : undefined
  }
  function move(e: PointerEvent) {
    mouse.x = e.clientX
    mouse.y = e.clientY
    if (!drag || drag.id !== e.pointerId) return
    if (!drag.moved) {
      if (Math.hypot(mouse.x - drag.origin.x, mouse.y - drag.origin.y) < 5) return
      drag.moved = true
      transfer.grab(drag.key)
    }
    const target = dropPoint(mouse.x, mouse.y)
    if (!!target !== !!drag.target) labels(target ? drag.key : progress.model)
    drag.target = target
    transfer.move(mouse.x, mouse.y, Math.min(50, innerHeight * 0.056), target)
  }
  function cancel() {
    if (!drag) return
    transfer.release()
    labels(progress.model)
    drag = undefined
  }
  function release(e: PointerEvent) {
    if (!drag || drag.id !== e.pointerId) return
    move(e)
    const { key, target, moved } = drag
    drag = undefined
    if (target) {
      settling = true
      transfer.snap(target, () => choose(key))
    } else if (moved) {
      transfer.poof()
      labels(progress.model)
    } else explain('Drag ' + name(key) + ' onto either side of the rule.')
  }
  for (const { f } of shelf) {
    const item = element('div', null, 'eu-stack-xs eu-center')
    const grab = element('button', name(f), 'trayHit')
    grab.type = 'button'
    grab.setAttribute('aria-label', 'Substitute ' + name(f) + ' for both cubes')
    grab.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0 || drag || settling) return
      drag = { id: e.pointerId, key: f, origin: { x: e.clientX, y: e.clientY }, moved: false }
      grab.setPointerCapture(e.pointerId)
      e.preventDefault()
    }
    grab.onclick = (e) => {
      if (!e.detail && !drag && !settling) choose(f)
    }
    item.append(grab)
    inputs.append(item)
  }
  window.addEventListener('pointermove', move, { signal })
  window.addEventListener('pointerup', release, { signal })
  window.addEventListener('pointercancel', cancel, { signal })
  window.addEventListener('lostpointercapture', cancel, { signal })
  window.addEventListener('blur', cancel, { signal })
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape') cancel()
    },
    { signal },
  )

  let width = 0,
    height = 0,
    radius = 0
  function draw(now: number) {
    if (width !== innerWidth || height !== innerHeight) {
      width = innerWidth
      height = innerHeight
      radius = Math.min(height * 0.153, width * 0.103)
      pair.style.setProperty('--radius', radius + 'px')
      camera.aspect = width / height
      camera.fov = T.MathUtils.radToDeg(2 * Math.atan(Math.max(0.62, 0.79 / camera.aspect)))
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
    }
    const still = reduced.matches
    const time = still ? 0 : now
    const centerY = height * 0.391
    const unit = radius / current.models[1].model.radius
    for (const [i, model] of current.models.entries()) {
      const x = width / 2 + (i - 0.5) * radius * 2.54
      placeModel(
        model,
        camera,
        width,
        height,
        x,
        centerY,
        model.model.radius * unit,
        1.282,
        time * 0.001,
      )
      current.cubes[i]?.animate(time * 0.001)
    }
    const spacing = T.MathUtils.clamp(height * 0.285, 192, 312)
    const slot = shelfCenter(height)
    const size = Math.min(height * 0.056, 52)
    for (const [i, item] of shelf.entries()) {
      const x = width / 2 + (i - (shelf.length - 1) / 2) * spacing
      const hover = Math.hypot(mouse.x - x, mouse.y - slot) < size * 1.9
      placeModel(
        item,
        camera,
        width,
        height,
        x,
        slot,
        size * (hover ? 1 : 0.85),
        1.56,
        time * 0.001,
      )
    }
    bench.draw(
      renderer,
      camera,
      width,
      height,
      radius * 1.51,
      {
        mouse,
        dragging: !!drag?.moved,
        valid: !!drag?.target,
        invalid: false,
        empty: false,
        attachment: null,
      },
      now,
      still,
    )
    transfer.draw(renderer, camera, width, height, time)
  }
  function dispose() {
    events.abort()
    transfer.dispose()
    current.dispose()
    for (const item of shelf) item.model.dispose()
    bench.dispose()
    host.remove()
    $('builder').hidden = true
    $('draftName').removeAttribute('data-model')
    document.body.classList.remove('building', 'analyzing')
    $('chamber').style.cursor = ''
  }
  return { draw, dispose }
}
