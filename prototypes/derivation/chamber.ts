import { levels } from './puzzles'
import type { Drag, ProjectedMarker } from './markers'
import { loadExperiments, saveExperiments } from './storage'
import * as T from 'three'
import { installVessel } from '@render/vessel'
import { timeline, type Derivation, type RunResult, type BranchKind } from './timeline'
import { particleName as name } from '@game/particle-names'
import { formula } from '@render/nucleus'
import { createLens } from './lens'
import { createAtlas } from './atlas'

import { assets, shot, tint, pos, beamHeight } from './orbits'
import { tracks } from './rails'
import { sound, holdParticle, releaseParticle, hoverDrop, dropParticle } from '@audio/playback'
import { solvePath, hint, caption } from './notebook'
import { $, el, modal, action, guide } from './ui'

type MarkerButton = HTMLButtonElement & { info?: ProjectedMarker; last?: string }
const canvas = $('chamber'),
  labels = $('labels'),
  dialog = $('dialog')
const clamp = (x: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x))
const ease = (x: number) => {
  x = clamp(x)
  return x * x * (3 - 2 * x)
}
const fmt = (x: number) => String(x).padStart(2, '0')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(64, 1, 0.003, 32)
const lights = [0, 1].map(() => new T.PointLight(0xaaccff, 0, 3.1, 2))
const fill = new T.PointLight(0xc5deff, 0.072, 4, 2)
scene.add(...lights, fill)
let renderer: T.WebGLRenderer,
  vessel: Awaited<ReturnType<typeof installVessel>>,
  fx: ReturnType<typeof assets>,
  rails: ReturnType<typeof tracks>,
  lens: ReturnType<typeof createLens>,
  atlas: ReturnType<typeof createAtlas>,
  ready = false
let game: Derivation,
  index = 0,
  stage: string[] = [],
  view = 0
let move: { from: number; to: number; start: number; ms: number; animate: boolean } | null = null
let drag: Drag | null = null,
  hover = ''
let flight: {
  anim: ReturnType<typeof shot>
  row: RunResult
  started: number
  impact: boolean
} | null = null
let demo: {
  game: Derivation
  view: number
  stage: string[]
  notes: string[] | null
  paused: boolean
  at: number
  u: number
  idx?: number
  caption?: string
} | null = null
let w: number,
  h: number,
  frameFence: WebGLSync | null = null,
  lastDraw = 0,
  dirty = true,
  stepSize = 110,
  checkpoint = false,
  geometry: ReturnType<typeof rails.draw>
const saved = loadExperiments(levels.length)
const markerMap = new Map<string, MarkerButton>()
let note = '',
  until = 0
const seed = solvePath(0).g.steps.slice(0, 4)
const current = () => game.current()
const busy = () => !ready || flight || atlas.active || lens.active || dialog.open
const live = () => Math.abs(view - game.time) < 0.012 && !move
function persist() {
  if (demo) return
  saved.index = index
  saved.experiments[index] = { steps: game.steps, checkpoint }
  saveExperiments(saved)
}
function choose(i: number, initial = 'resume') {
  if (busy()) return
  if (demo) exitDemo()
  index = i
  const record = saved.experiments[index]
  checkpoint =
    initial === 'fork' || (initial === 'resume' && (record ? record.checkpoint : i === 0))
  const steps = initial === 'resume' && record ? record.steps : checkpoint ? seed : []
  game = timeline(index, steps)
  view = game.time
  move = null
  stage = []
  hover = ''
  note = ''
  dirty = true
  document.title = 'Spacetime · ' + game.level.title
  persist()
}
function moveTo(next: number, duration = 310, animate = false) {
  const dest = clamp(next, 0, game.time)
  if (Math.abs(dest - view) < 0.001 || reduced.matches || !duration) {
    view = dest
    move = null
  } else move = { from: view, to: dest, start: performance.now(), ms: duration, animate }
  dirty = true
}
function record(change: () => boolean) {
  const t = game.time
  if (!change()) return
  checkpoint = false
  stage = []
  note = ''
  persist()
  if (game.time > t) {
    const delta = game.time - t
    moveTo(game.time, delta === 1 ? 680 : delta * 815, true)
  } else {
    view = game.time
    move = null
  }
  dirty = true
}
function openTrack(k: BranchKind, f?: string) {
  if (!game.canOpen(k, f) || !live()) return
  sound('spin-up')
  record(() => game.open(k, f))
}
function message(text: string, ms = 3400) {
  note = text
  until = performance.now() + ms
  dirty = true
}
function showHint() {
  message(hint(index, game), 9200)
}
function instructions() {
  if (demo) return demo.caption || ''
  if (!live()) return ''
  if (note && performance.now() < until) return note
  if (game.solved) return 'Experiment complete'
  if (drag?.kind === 'carry') return ''
  if (stage.length) return ''
  if (checkpoint) return 'Scroll along the track or drag Delta and Kaindon onto the red beam.'
  if (!game.steps.length) return 'Inspect ' + name(game.level.goal) + ' or construct its resonance.'
  if (current().kind === 'show')
    return 'Inspect ' + name(current().goal!) + ' to select a component.'
  if (current().goal === 'A' && index === 2) return 'Recover Rho from the upper track.'
  return ''
}
function menu() {
  if (busy() || demo || move?.animate) return
  const b = modal('Experiments')
  for (const [i, l] of levels.entries()) {
    const t = action(b, '', () => choose(i), 'choice' + (i === index ? ' active' : ''))
    t.innerHTML =
      '<span>' +
      l.title +
      '<small>' +
      [
        'Follow a reaction through four nested tracks.',
        'Construct a resonance in two runs.',
        'Close two tracks with one unchanged particle.',
      ][i] +
      '</small></span>'
  }
  const group = () => {
    const g = el('div', 'group')
    b.append(g)
    return g
  }
  const a = group()
  action(a, checkpoint ? 'Start from beginning' : 'Restart', askRestart)
  action(a, game.solved ? 'Replay' : 'Watch solution', startDemo)
  if (!checkpoint) action(a, 'Four-track checkpoint', () => choose(0, 'fork'))
  const d = group()
  if (live() && !game.solved) {
    action(d, 'Hint', showHint)
    if (game.steps.length || stage.length) action(d, 'Undo', undo)
    if (current().id)
      action(d, 'Abandon track', () => {
        sound('spin-down')
        record(() => game.abandon())
      })
    if (game.canOpen('id')) action(d, 'Annihilation', () => openTrack('id'))
  } else if (!live()) action(d, 'Return to end', () => moveTo(game.time))
  action(d, 'Check formulas', notation)
  action(d, 'Guide & audio', guide)
}
function askRestart() {
  if (checkpoint || !game.steps.length || game.solved) {
    choose(index, 'reset')
    return
  }
  const b = modal(
    'Restart ' + game.level.title + '?',
    '<p>This clears the current derivation. The other experiments keep their progress.</p>',
  )
  action(b, 'Restart', () => choose(index, 'reset'))
}
function notation() {
  const b = modal('Check formulas')
  function row(title: string, f: string) {
    const r = el('div', 'formulaRow')
    r.append(el('span', '', title), el('div', 'eq', formula(f)))
    b.append(r)
  }
  for (const f of game.level.givens) row(name(f), f)
  row('Final target', game.level.goal)
  if (game.active.length > 1) b.append(el('h3', '', 'Open tracks'))
  for (const fr of game.active.slice(1)) {
    if (fr.assumption) row('Assume', fr.assumption.f)
    row(fr.goal ? 'Recover' : 'Annihilate for', fr.goal || fr.target)
  }
}
function startDemo() {
  if (busy() || demo) return
  const path = solvePath(index)
  demo = {
    game,
    view,
    stage,
    notes: game.solved ? null : path.notes,
    paused: false,
    at: performance.now() + 400,
    u: 0,
  }
  game = game.solved ? game : path.g
  view = 0
  move = null
  stage = []
  dirty = true
  updateFilm()
}
function updateFilm() {
  if (!demo) return
  const i = Math.min(game.time, Math.floor(view + 0.02))
  if (demo.idx !== i) {
    demo.idx = i
    demo.caption = demo.notes?.[i] || caption(game, game.events[i - 1])
    const ev = game.events[i - 1]
    if (ev) sound(ev.kind === 'open' ? 'spin-up' : ev.kind === 'close' ? 'spin-down' : 'extract')
  }
  if (view >= game.time) demo.paused = true
}
function exitDemo() {
  if (!demo) return
  ;({ game, view, stage } = demo)
  demo = null
  move = null
  dirty = true
}
function pause() {
  if (!demo) return
  if (view >= game.time) {
    view = 0
    demo.u = 0
  }
  if (demo.paused) {
    view = Math.round(view)
    demo.u = 0
  }
  demo.paused = !demo.paused
  demo.at = performance.now()
  updateFilm()
}
function stepFilm(now: number) {
  if (!demo) return
  const delta = clamp(now - demo.at, 0, 320)
  if (delta <= 0) return
  demo.at = now
  if (!demo.paused && !dialog.open && !move) {
    const t = Math.floor(view)
    demo.u += delta
    const delay = game.events[t]?.kind === 'close' ? 270 : 1550
    const u = clamp((demo.u - delay) / 1010)
    view = clamp(t + ease(u), 0, game.time)
    if (u >= 1) demo.u = 0
  }
  updateFilm()
}
function undo() {
  if (demo || !live()) return
  if (stage.length) {
    stage.pop()
    dirty = true
    return
  }
  if (!game.steps.length) return
  sound('spin-down')
  record(() => game.undo())
}
function moveTime(t: number, ms = 300) {
  if (busy() || move?.animate) return
  if (demo) {
    demo.paused = true
    demo.u = 0
  }
  moveTo(t, ms)
}
function keyboardStep(delta: number) {
  const t = move?.to ?? view
  moveTime((delta < 0 ? Math.ceil(t - 0.02) : Math.floor(t + 0.02)) + delta)
}
function openLens(info: ProjectedMarker, x: number, y: number) {
  if (!info.f || busy() || demo || move?.animate) return
  hover = ''
  labels.hidden = true
  rails.root.visible = false
  lens.open({ f: info.f, id: info.id, x, y, canStage: !!info.id && !game.solved })
}
function add(id: string, slot = stage.length) {
  if (!game.inventory.has(id) || game.solved || demo) return
  if (!live()) {
    move = null
    view = game.time
  }
  if (stage.length === 2 && slot >= 2) {
    message('Select a staged particle to remove it first.')
    return
  }
  stage[Math.min(slot, stage.length)] = id
  dropParticle(true)
  note = ''
  dirty = true
}
function activate(info?: ProjectedMarker) {
  if (!info || busy() || move?.animate) return
  if (info.type === 'command') {
    info.act()
    return
  }
  if (demo) return
  if (info.type === 'slot') {
    stage.splice(info.slot, 1)
    sound('leave-low')
    dirty = true
    return
  }
  if (!info.f) {
    if (info.type === 'goal')
      message(
        'Collide a particle with its inverse. Extract ' +
          name(info.fr.target) +
          ' from the center of ATLAS.',
        5200,
      )
    return
  }
  openLens(info, info.x, info.y)
}
function bind(b: MarkerButton) {
  b.onpointerdown = (e) => {
    if (e.button || busy() || move?.animate) return
    e.preventDefault()
    const it = b.info
    if (!it) return
    drag = { pid: e.pointerId, x: e.clientX, y: e.clientY, start: view, it, kind: 'press' }
  }
  b.onclick = (e) => {
    if (!e.detail) activate(b.info)
  }
  b.onpointerenter = () => {
    if (!drag) hover = b.info?.key || ''
    dirty = true
  }
  b.onpointerleave = () => {
    hover = ''
    dirty = true
  }
  b.onfocus = () => {
    hover = b.info?.key || ''
    dirty = true
  }
  b.onblur = () => {
    hover = ''
    dirty = true
  }
}
function cancelDrag() {
  if (drag?.kind === 'carry') releaseParticle()
  drag = null
  document.body.classList.remove('dragging')
  canvas.style.cursor = 'grab'
  dirty = true
}
function bounded(x: number, y: number) {
  if (x < w * 0.04 || x > w * 0.97 || y < 0.4 * h || y > 0.79 * h) return -1
  if (stage.length < 2) return stage.length
  return x < geometry.impact.x ? 0 : 1
}
function pan(t: number) {
  if (demo) {
    demo.paused = true
    demo.u = 0
  }
  move = null
  view = clamp(t, 0, game.time)
  dirty = true
  hover = ''
}
canvas.addEventListener('pointerdown', (e) => {
  if (busy() || move?.animate || e.button) return
  drag = { pid: e.pointerId, x: e.clientX, y: e.clientY, start: view, kind: 'pan' }
  canvas.style.cursor = 'grabbing'
})
window.addEventListener('pointermove', (e) => {
  if (!drag || drag.pid !== e.pointerId) return
  const { x, y, it, kind } = drag
  if (it && kind === 'press' && Math.hypot(x - e.clientX, y - e.clientY) > 5) {
    if (it.id && it.type !== 'slot' && !game.solved && !demo) {
      drag.kind = 'carry'
      document.body.classList.add('dragging')
      holdParticle()
      moveTo(game.time, 300)
    } else if (it.type === 'goal' && live() && it.fr === current() && game.canOpen('cd')) {
      drag.kind = 'split'
      canvas.style.cursor = 'grabbing'
    } else {
      drag.kind = 'pan'
      canvas.style.cursor = 'grabbing'
    }
  }
  if (drag.kind === 'carry') {
    const x = (drag.cx = e.clientX),
      y = (drag.cy = e.clientY)
    const idx = bounded(x, y)
    if (idx !== drag.over) {
      drag.over = idx
      hoverDrop(idx >= 0)
    }
  } else if (drag.kind === 'pan') pan(drag.start + (drag.x - e.clientX) / stepSize)
})
window.addEventListener('pointerup', (e) => {
  if (!drag || drag.pid !== e.pointerId) return
  const { it, kind, start } = drag
  cancelDrag()
  if (kind === 'press') activate(it)
  else if (kind === 'carry') {
    const idx = bounded(e.clientX, e.clientY)
    if (idx >= 0 && it?.id) add(it.id, idx)
    else {
      dropParticle(false)
      moveTo(start)
    }
  } else if (kind === 'split') {
    if (it && (e.clientY > it.y + 18 || e.clientX < it.x - 28)) openTrack('cd')
  } else if (kind === 'pan') {
    if (Math.abs(view - Math.round(view)) < 0.095) moveTo(Math.round(view), 130)
  }
})
window.addEventListener('pointercancel', cancelDrag)
window.addEventListener('blur', cancelDrag)
window.addEventListener(
  'wheel',
  (e) => {
    if (busy() || drag || move?.animate || e.ctrlKey) return
    e.preventDefault()
    const amount =
      (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode ? 16 : 1)
    const t = (move?.to ?? view) + amount / Math.max(80, stepSize)
    moveTime(t, 132)
  },
  { passive: false },
)
function markers(list: ProjectedMarker[]) {
  const seen = new Set()
  for (const d of list) {
    let b = markerMap.get(d.key)
    if (!b) {
      b = el('button', 'marker')
      bind(b)
      markerMap.set(d.key, b)
      labels.append(b)
    }
    seen.add(d.key)
    b.info = d
    if (b.getAttribute('aria-label') !== d.title) b.setAttribute('aria-label', d.title)
    b.classList.toggle('pickup', !!d.id && d.type !== 'slot')
    const style =
      'left:' +
      d.x.toFixed(2) +
      'px;top:' +
      d.y.toFixed(2) +
      'px;width:' +
      (d.width || d.size) +
      'px;height:' +
      d.size +
      'px'
    if (style !== b.last) {
      b.style.cssText = style
      b.last = style
    }
  }
  for (const [k, b] of markerMap)
    if (!seen.has(k)) {
      b.remove()
      markerMap.delete(k)
    }
}
function run() {
  if (busy() || demo || !live()) return
  if (game.solved) {
    choose((index + 1) % levels.length)
    return
  }
  if (!stage.length) return
  const items = stage.map((id, i) => ({
    angle: geometry.angle(view + (i ? 2.69 : 1.18)),
    lane: 0,
    key: game.inventory.get(id)!.f,
    virtual: id.startsWith('?'),
  }))
  const row = game.react(stage)
  const anim = shot(scene, fx, items, geometry.angle(view + 1.91), row.mode, beamHeight)
  flight = { anim, row, started: performance.now(), impact: false }
  sound('launch')
  labels.classList.add('locked')
}
function stepShot(now: number) {
  if (!flight) return
  const q = (now - flight.started) / (reduced.matches ? 210 : 1410)
  flight.anim.frame(Math.min(1.34, q), lights)
  if (q > 1 && !flight.impact) {
    flight.impact = true
    sound(flight.row.annihilated ? 'annihilation' : 'impact')
  }
  if (q >= 1.3) {
    const row = flight.row
    flight.anim.clear()
    flight = null
    lights.forEach((l) => (l.intensity = 0))
    labels.hidden = true
    atlas.open(row, new T.Vector2((geometry.impact.x / w) * 2 - 1, 1 - (geometry.impact.y / h) * 2))
  }
}
function exitAtlas(i: number | null = null) {
  atlas.close()
  labels.hidden = false
  dirty = true
  labels.classList.remove('locked')
  if (i !== null) {
    const before = game.active.length
    sound('extract')
    record(() => game.extract(stage, i))
    if (game.active.length < before) sound('spin-down', 0.24)
  }
}
window.addEventListener('keydown', (e) => {
  if (
    e.defaultPrevented ||
    busy() ||
    move?.animate ||
    (e.target instanceof Element && e.target.closest('input'))
  )
    return
  if (e.key === 'Escape') {
    if (demo) exitDemo()
    else if (drag) cancelDrag()
    else if (!live()) moveTime(game.time)
    else if (stage.length) {
      stage = []
      dirty = true
    } else menu()
    return
  }
  if (e.code === 'Space' && !e.repeat) {
    e.preventDefault()
    if (demo) pause()
    else run()
  }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault()
    keyboardStep(e.key === 'ArrowLeft' ? -1 : 1)
  }
  if (e.key === 'Home' || e.key === 'End') {
    e.preventDefault()
    moveTime(e.key === 'Home' ? 0 : game.time)
  }
  if (e.code === 'KeyH' && !demo && live()) showHint()
  if (e.code === 'KeyM' && !demo) menu()
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault()
    undo()
  }
})
function resize() {
  w = canvas.clientWidth
  h = canvas.clientHeight
  camera.aspect = w / h
  camera.fov = T.MathUtils.radToDeg(2 * Math.atan(Math.max(0.62, 0.79 / camera.aspect)))
  camera.updateProjectionMatrix()
  const dpr = vessel.soft ? Math.min(1, 970 / w) : Math.min(1.65, devicePixelRatio || 1)
  renderer.setDrawingBufferSize(w, h, dpr)
  dirty = true
}
function draw(now: number) {
  requestAnimationFrame(draw)
  if (!ready || document.hidden || renderer.getContext().isContextLost()) return
  const gl = renderer.getContext() as WebGL2RenderingContext
  if (frameFence) {
    if (gl.clientWaitSync(frameFence, 0, 0) === gl.TIMEOUT_EXPIRED) return
    gl.deleteSync(frameFence)
    frameFence = null
  }
  if (
    !dirty &&
    !lens.active &&
    !flight &&
    !atlas.active &&
    !demo &&
    !move &&
    !drag &&
    now - lastDraw < (reduced.matches ? 220 : vessel.soft ? 122 : 27)
  )
    return
  lastDraw = now
  dirty = false
  if (atlas.active) atlas.draw(now)
  else if (lens.active) lens.draw(now)
  else {
    if (move) {
      const u = clamp((now - move.start) / move.ms)
      view = move.from + (move.to - move.from) * (move.animate ? u : ease(u))
      if (u === 1) {
        view = move.to
        move = null
      }
    }
    if (demo) stepFilm(now)
    const commands = {
      menu,
      run,
      cd: () => openTrack('cd'),
      id: () => openTrack('id'),
      note: instructions(),
      pause,
      stop: exitDemo,
      playLabel: view >= game.time ? 'Replay' : demo?.paused ? 'Play' : 'Pause',
      title: fmt(index + 1) + '  ' + game.level.title,
    }
    geometry = rails.draw({
      game,
      time: view,
      clock: reduced.matches ? 0 : now,
      width: w,
      height: h,
      stage,
      markers,
      playing: !!flight,
      hover,
      dragging: drag,
      demo: !!demo,
      transition: move?.animate,
      commands,
    })
    stepSize = geometry.dx
    fill.position.copy(camera.position).multiplyScalar(0.95)
    vessel.setMode(geometry.active.kind, geometry.az, reduced.matches || vessel.soft)
    if (vessel.updateMode(now)) dirty = true
    if (flight) stepShot(now)
    else
      for (let i = 0; i < 2; i++) {
        const id = stage[i]
        if (id && live()) {
          pos(geometry.angle(view + (i ? 2.69 : 1.18)), 0, lights[i].position)
          lights[i].color.set(tint(game.inventory.get(id)!.f))
          lights[i].intensity = 0.26
        } else lights[i].intensity = 0
      }
    renderer.render(scene, camera)
  }
  frameFence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
  gl.flush()
}
async function boot() {
  renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  const manager = new T.LoadingManager(),
    loaded = new Promise<void>((resolve) => (manager.onLoad = resolve))
  fx = assets(() => {
    dirty = true
  }, manager)
  ;[vessel] = await Promise.all([
    installVessel(scene, renderer, [0x85edff, 0x369ec6]),
    loaded,
    document.fonts.load('500 14px Space'),
    document.fonts.load('15px Share'),
    document.fonts.load('700 18px Barlow'),
    document.fonts.load('800 14px Shippori'),
  ])

  resize()
  rails = tracks(scene, camera, fx)

  atlas = createAtlas({
    renderer,
    scene,
    camera,
    canvas,
    fx,
    onExtract: (i) => exitAtlas(i),
    onExit: () => exitAtlas(),
  })
  lens = createLens({
    renderer,
    scene,
    camera,
    canvas,
    fx,
    canOpen: (k, f) => live() && game.canOpen(k, f),
    onOpen: openTrack,
    onStage: (id) => add(id),
    onClose: () => {
      labels.hidden = false
      rails.root.visible = true
      dirty = true
    },
  })

  ready = true
  choose(saved.index)
  new ResizeObserver(resize).observe(canvas)
  labels.hidden = false
  $('loading').hidden = true
  draw(performance.now())
}
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  $('loading').textContent = 'Restoring chamber'
  $('loading').hidden = false
})
canvas.addEventListener('webglcontextrestored', () => {
  $('loading').hidden = true
  frameFence = null
  dirty = true
})
boot().catch((err) => {
  console.error(err)
  $('loading').textContent = 'Could not load chamber. ' + err.message
  $('loading').hidden = false
})
