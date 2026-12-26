import * as T from 'three'
import { dropParticle, holdParticle, hoverDrop, orbitMotion, releaseParticle } from '@audio/playback'
import { formulaOf } from '@game/reactions'
import { pos, spacing } from '@render/orbits'
import { clamp } from '@ui/wheel'
import type { BoomEvent } from './boom/event'
import type { Lens } from './chamber/lens'
import type { ChamberStage } from './chamber/stage'
import type { Drag, DragSource, Session } from './session'
import type { SynthController } from './synth/controller'
import { $ } from './ui/dom'
import type { Hud } from './ui/hud'

export interface InputDeps {
  hud: Hud
  chamberStage: ChamberStage
  lens: Lens
  boomEvent: BoomEvent
  synth: SynthController
}

export function createInput(s: Session) {
  let deps!: InputDeps
  const v = new T.Vector3()

  // Pointer capture keeps the drop target stable across the canvas and rack.
  function coords(e: MouseEvent) {
    s.mouse.x = e.clientX - s.stageOrigin.x
    s.mouse.y = e.clientY - s.stageOrigin.y
  }

  function rotate(d: number, vertical = 0) {
    if (s.look || s.play || (!d && !(s.reading && vertical))) return
    if (s.reading) {
      const pitch = s.reading.pitch
      s.reading.yaw += d
      s.reading.pitch = clamp(
        s.reading.pitch + vertical,
        -Math.PI * 0.5 + 0.001,
        Math.PI * 0.5 - 0.001,
      )
      if (s.reading.laws?.active) orbitMotion(Math.hypot(d, s.reading.pitch - pitch))
      s.reading.orbit.setFromEuler(new T.Euler(s.reading.pitch, s.reading.yaw, 0, 'YXZ'))
      deps.boomEvent.readTrack(null)
    } else {
      s.turn = null
      deps.chamberStage.highlight(null)
      s.az += d
    }
    s.hooks.invalidate()
  }

  function startHold(item: Drag) {
    if (s.drag !== item || item.holding) return
    clearTimeout(item.holdTimer)
    item.insideDrop = item.type === 'move' || (item.type === 'build' && !!item.part.fromModel)
    item.holding = true
    holdParticle()
  }

  function grab(e: PointerEvent, g: DragSource) {
    s.drag = { ...g, id: e.pointerId, x: e.clientX, y: e.clientY, moved: false }
    if (e.currentTarget instanceof Element) e.currentTarget.setPointerCapture(e.pointerId)
    // A stationary press becomes a hold. Brief clicks still inspect silently.
    if (
      g.type === 'move' ||
      (g.type === 'tile' && !g.target && s.canAdd()) ||
      (g.type === 'build' && deps.synth.draggablePart(g.part) && !(s.inLesson() && s.state.solved))
    ) {
      const item = s.drag
      item.holdTimer = setTimeout(() => startHold(item), 160)
    }
  }

  function dropPreview(g: Drag, inside: boolean) {
    if (g.insideDrop === inside) return
    g.insideDrop = inside
    hoverDrop(inside)
  }

  function clearDrag(keepModel = false, releaseTime?: number) {
    if (s.drag?.type === 'drawer') {
      s.build?.drawer.release(releaseTime)
      $('tray').removeAttribute('data-panning')
    }
    if (s.hoveredTrack) deps.hud.hideNotice()
    s.hoveredTrack = undefined
    clearTimeout(s.drag?.holdTimer)
    if (s.drag?.holding) releaseParticle()
    s.drag = null
    if (!keepModel) s.transfer.release()
    s.hooks.invalidate()
    document.body.classList.remove('carrying')
    s.build?.cancelPreview()
    s.rack.classList.remove('accept')
    s.canvas.style.cursor = 'grab'
  }

  function cancelDrag() {
    clearDrag()
    if (s.ready) s.hooks.controls()
  }

  function overRack() {
    const r = s.rack.getBoundingClientRect()
    const x = s.mouse.x + s.stageOrigin.x
    const y = s.mouse.y + s.stageOrigin.y
    return y >= r.top - 18 && y < r.bottom + 18 && x >= r.left - 15 && x <= r.right + 20
  }

  // Follow the front arc of the beam at the pointer's horizontal position.
  // The preview, sound and release use the same band. A small exit margin
  // keeps a hand resting near the edge from repeatedly triggering both cues.
  function inTrackArea(g: Drag) {
    if (s.mouse.x < 22 || s.mouse.x > s.w - 22 || s.mouse.y < 0 || s.mouse.y > s.h || overRack())
      return false
    const dx = (s.mouse.x * 2) / s.w - 1
    const lane = (g.type === 'move' ? g.obj.lane : 0) * spacing
    let lo = s.az - 0.78
    let hi = s.az + 0.78
    if (dx < pos(lo, lane, v).project(s.camera).x || dx > pos(hi, lane, v).project(s.camera).x)
      return false
    for (let i = 0; i < 9; i++) {
      const a = (lo + hi) / 2
      if (pos(a, lane, v).project(s.camera).x < dx) lo = a
      else hi = a
    }
    const y = ((1 - pos((lo + hi) / 2, lane, v).project(s.camera).y) * s.h) / 2
    return Math.abs(s.mouse.y - y) <= clamp(s.h * 0.043, 26, 52) + (g.insideDrop ? 5 : 0)
  }

  function bindTile(b: HTMLButtonElement, key: string, target: boolean) {
    b.onwheel = (e) => {
      if (s.build || s.drag || s.play || s.look || s.reading || !s.ready) return
      if (!target && s.strip.scrollHeight > s.strip.clientHeight) return
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
      e.preventDefault()
      e.stopPropagation()
      if (e.deltaY < 0) deps.lens.inspectTile(b.dataset.key ?? key, target, 0.46)
    }
    b.onpointerdown = (e) => {
      if (s.play || s.reading || e.button !== 0 || s.drag || s.dialog.open) return
      if (s.build) return
      if (!target && !s.look) e.preventDefault()
      if (s.look) return
      grab(e, { type: 'tile', key: b.dataset.key ?? key, target })
    }
    // Mouse releases are handled together with the 3D drag targets below.
    b.onclick = (e) => {
      if (e.detail !== 0) return
      if (s.build) return
      deps.lens.inspectTile(b.dataset.key ?? key, target)
    }
  }

  function wheelInput(e: WheelEvent) {
    if (
      s.build ||
      !s.ready ||
      s.drag ||
      s.busy() ||
      s.dialog.open ||
      s.look?.source === 'compare' ||
      e.ctrlKey
    )
      return
    e.preventDefault()
    coords(e)
    const unit = e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? 400 : 1
    const dy = e.deltaY * unit
    // Orbiting the proof never changes the experiment or rewinds a run.
    if (!s.look && !s.reading && !deps.chamberStage.locate()) {
      const pixels = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX * unit : dy
      if (pixels && s.level.virtuals) rotate(clamp(pixels * 0.00072, -0.15, 0.15))
      return
    }
    if (!dy || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
    const delta = s.wheel.zoom(performance.now(), dy)
    if (!delta) return
    if (s.look) return deps.lens.depth(s.look.goal + delta)
    if (s.reading) {
      if (delta < 0) return
      const hit = deps.boomEvent.overEvent()
      if (hit?.product != null) deps.boomEvent.resolvePick(hit)
      return
    }
    const over = deps.chamberStage.locate()
    if (over && delta > 0) deps.lens.begin(over, 0.18 + delta)
  }

  function pointerMove(e: PointerEvent) {
    if (!s.ready || s.dialog.open) return
    if (s.play) {
      if (s.drag?.type === 'rotate' && s.drag.awaitEvent && s.drag.id === e.pointerId) {
        s.drag.x = e.clientX
        s.drag.y = e.clientY
      }
      return
    }
    coords(e)
    if (!s.drag) {
      const overTray = s.build && e.target instanceof Node && $('tray').contains(e.target)
      if (e.target !== s.canvas && !overTray) {
        s.mouse.x = -1000
        return
      }
      if (s.build) s.hooks.invalidate()
      else if (s.look) deps.lens.focusCursor()
      else if (s.reading) deps.boomEvent.readTrack(deps.boomEvent.overEvent())
      else {
        s.needPick = true
        s.hooks.request()
      }
      return
    }
    if (e.pointerId !== s.drag.id) return
    const g = s.drag
    const dx = e.clientX - g.x
    const dy = e.clientY - g.y
    if (!g.moved && Math.hypot(dx, dy) < 5) return
    const first = !g.moved
    g.moved = true
    g.x = e.clientX
    g.y = e.clientY
    if (g.type === 'drawer') {
      s.build?.drawer.pull(dx, e.timeStamp)
      s.hooks.invalidate()
      return
    }
    if (g.type === 'rotate') {
      if (s.reading) rotate((-dx * Math.PI) / s.h, (-dy * Math.PI) / s.h)
      else rotate((-dx * Math.PI) / s.w)
      s.canvas.style.cursor = 'grabbing'
      return
    }
    if (g.type === 'look') return
    if (g.type === 'build') {
      if (!s.build || !g.part || (s.inLesson() && s.state.solved)) return
      const p = g.part
      if (!deps.synth.draggablePart(p)) return
      if (first) {
        startHold(g)
        document.body.classList.add('carrying')
        s.transfer.grab(p.fromModel && p.peel ? '~' : p.f)
        s.canvas.style.cursor = 'grabbing'
      }
      deps.synth.previewDrag(g)
      return
    }
    if (g.type === 'tile' && g.target) return
    if (g.type === 'tile' && !s.canAdd()) return
    if (first) {
      startHold(g)
      deps.chamberStage.highlight(null)
      document.body.classList.add('carrying')
      s.transfer.grab(formulaOf(g.key), !!s.inventory.get(g.key)?.deps.length)
    }
    if (g.type === 'move') s.rack.classList.toggle('accept', overRack())
    if (g.type === 'tile' || g.type === 'move') {
      const drop = (g.type === 'move' || s.canAdd()) && inTrackArea(g)
      dropPreview(g, drop)
      // Preserve the picked-up rail until release. Moving away and returning
      // should always find the beam in exactly the same place.
      const pickingUp = g.type === 'move'
      const items = !pickingUp && drop ? [...s.actors, { key: formulaOf(g.key) }] : s.actors
      const center = drop ? deps.chamberStage.stagingCenter() : s.anchor
      const placements = deps.chamberStage.plan(items, center)
      const preview = drop ? (pickingUp ? items.indexOf(g.obj) : items.length - 1) : -1
      s.transfer.move(
        g.x,
        g.y,
        23,
        preview >= 0 ? deps.chamberStage.trackPoint(placements[preview]) : undefined,
      )
      g.preview = new Map(items.map((o, i) => [o, placements[i]]))
      const showPath = placements.length && (!pickingUp || drop)
      s.cues.show(placements, showPath ? center : null, preview, g.type === 'move' ? g.obj.lane : 0)
      s.hooks.invalidate()
    }
  }

  function pointerUp(e: PointerEvent) {
    if (!s.drag || s.drag.id !== e.pointerId) return
    coords(e)
    const g = s.drag
    if (g.type === 'drawer') {
      clearDrag(false, e.timeStamp)
      return
    }
    const trackDrag = !!g.holding && g.moved && (g.type === 'tile' || g.type === 'move')
    const onTrack = trackDrag && (g.type === 'move' || s.canAdd()) && inTrackArea(g)
    // Commit the last preview at rest, even if a ray has drifted a few pixels.
    const drop =
      s.build && g.type === 'build' && g.moved && deps.synth.draggablePart(g.part)
        ? Math.hypot(g.x - e.clientX, g.y - e.clientY) < 3
          ? s.build.proposed
          : s.build.dropAt(g.part, s.mouse.x, s.mouse.y)
        : null
    if (
      (trackDrag && !onTrack) ||
      (g.type === 'build' && g.moved && (!drop || drop.error || drop.removed))
    )
      s.transfer.poof()
    clearDrag(onTrack)
    if (g.type === 'rotate' && g.awaitEvent && !g.moved) {
      if (s.reading) s.hooks.controls()
      return
    }
    if (g.type === 'build') {
      if (!s.build || !g.part || (s.inLesson() && s.state.solved)) return
      const p = g.part
      if (!g.moved && p.fromModel) {
        if (p.editPath) {
          deps.hud.dismiss()
          s.build.focus(p.editPath)
          deps.synth.refreshBuilder()
        }
        return
      }
      if (!deps.synth.draggablePart(p)) return
      if (!g.moved) return deps.synth.explainPart(p)
      const proposed = drop
      if (proposed?.stationary) return deps.synth.showForms(proposed)
      if (!proposed) {
        if (!p.fromModel) {
          dropParticle(false)
          deps.synth.explainPart(p)
        }
        return
      }
      if (!s.inLesson()) deps.hud.dismiss()
      const ok = s.build.accept(proposed)
      dropParticle(ok && !proposed.removed)
      deps.synth.refreshBuilder()
      return
    }
    if (g.type === 'look') {
      if (!s.look) return
      if (!g.moved) {
        if (g.cloud && deps.lens.overCloud()) return deps.synth.editCloud()
        const inside = deps.lens.insideParticle()
        if (g.inside && inside && g.part && s.look.goal >= 0.95) {
          s.look.selection = s.look.selection?.path === g.part.path ? null : g.part
        } else if (g.inside && inside) deps.lens.depth(s.look.goal + 0.23)
        else if (!g.inside && !inside) deps.lens.depth(0)
      }
      deps.lens.focusCursor()
      s.hooks.invalidate()
      return
    }
    if (g.moved) {
      if (g.type === 'rotate' && s.reading) {
        s.hooks.controls()
        return
      }
      if (trackDrag) dropParticle(onTrack)
      if (g.type === 'tile' && onTrack) {
        deps.chamberStage.stageItem(g.key)
        const item = s.actors.at(-1)
        if (item && item.id === g.key) deps.chamberStage.land(item)
        else s.transfer.release()
        return
      }
      if (g.type === 'move') {
        if (!onTrack) return deps.chamberStage.unstage(g.obj)
        deps.chamberStage.arrange(deps.chamberStage.stagingCenter())
        return deps.chamberStage.land(g.obj)
      }
      s.hooks.controls()
      return
    }
    if (g.type === 'tile') deps.lens.inspectTile(g.key, g.target)
    else if (g.type === 'move') deps.lens.begin(g.obj, 1)
    else if (s.reading) deps.boomEvent.resolvePick(g.hit)
    else if (s.tracks.root.visible) {
      const hit = s.tracks.hit(s.mouse.x, s.mouse.y, s.w, s.h)
      if (hit) deps.chamberStage.visit(hit.id)
    }
  }

  function keyDown(e: KeyboardEvent) {
    if (!s.ready || s.canvas.inert || s.dialog.open || $('gameMenu').matches(':popover-open'))
      return
    if (s.busy()) {
      if (e.key === 'Escape' && !e.repeat && s.reading?.running) {
        e.preventDefault()
        $('exit').click()
      }
      return
    }
    const horizontal = e.key === 'ArrowLeft' || e.key === 'ArrowRight'
    const step = horizontal && !e.altKey && !e.metaKey && !e.ctrlKey
    const direction = e.key === 'ArrowLeft' ? -1 : 1
    if (s.build) {
      if (s.picking) {
        if (e.key === 'Escape' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z')) {
          e.preventDefault()
          deps.synth.closeForms()
        }
        return
      }
      if (!s.inLesson() && step) {
        e.preventDefault()
        if (!e.repeat) deps.synth.turnDrawer(direction)
        return
      }
      if (e.key === 'Escape') {
        e.preventDefault()
        if (s.drag) cancelDrag()
        else if (s.build.address) {
          s.build.up()
          deps.synth.refreshBuilder()
        } else if (!s.inLesson() || s.build.firstPart) deps.synth.finishBuilder()
      }
      if (!s.drag && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        if (!$('editUndo').disabled) {
          s.build.undo()
          deps.synth.refreshBuilder()
        }
      }
      return
    }
    if (e.key === 'Escape') {
      e.preventDefault()
      if (s.drag) cancelDrag()
      else if (s.look) deps.lens.depth(0)
      else if (s.reading?.laws?.active) deps.boomEvent.toggleLaws()
      else if (s.reading && !s.state.solved) $('exit').click()
      else if (s.actors.length) $('clear').click()
      return
    }
    if (s.drag || (e.target instanceof Element && e.target.closest('input'))) return
    if (s.look) {
      if (s.reading && step) {
        e.preventDefault()
        if (!e.repeat) deps.boomEvent.stepPick(direction)
        return
      }
      if (['ArrowUp', '+', '='].includes(e.key)) deps.lens.depth(s.look.goal + 0.22)
      if (['ArrowDown', '-'].includes(e.key)) deps.lens.depth(s.look.goal - 0.22)
    } else {
      if (!s.reading && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        const id = e.key === 'ArrowUp' ? s.proof.current().parent : s.proof.children()[0]?.id
        if (id != null) {
          e.preventDefault()
          deps.chamberStage.visit(id)
        }
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
        rotate(e.key === 'ArrowLeft' ? -0.085 : 0.085)
      if (
        e.code === 'Space' &&
        !s.reading &&
        !e.repeat &&
        !(e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible'))
      ) {
        e.preventDefault()
        deps.boomEvent.start()
      }
      if (e.key === 'Home') {
        if (s.reading) deps.boomEvent.resetEvent()
        else if (s.actors.length) deps.chamberStage.face(s.anchor)
        else if (s.proof.tracks.length > 1)
          deps.chamberStage.face(T.MathUtils.degToRad(s.proof.current().start))
      }
      if (!s.reading && e.key === 'End')
        deps.chamberStage.face(deps.chamberStage.trackAngle(s.proof.current()))
      if (s.reading && ['ArrowUp', 'ArrowDown'].includes(e.key))
        rotate(0, e.key === 'ArrowUp' ? 0.1 : -0.1)
    }
  }

  function install(nextDeps: InputDeps) {
    deps = nextDeps

    window.addEventListener(
      'wheel',
      (e) => {
        if (s.build) return deps.synth.wheelDrawer(e)
        if (
          e.target instanceof Node &&
          !s.dialog.open &&
          (e.target === s.canvas ||
            (s.look && !(s.rack.contains(e.target) && s.strip.scrollHeight > s.strip.clientHeight)))
        )
          wheelInput(e)
      },
      { passive: false },
    )

    s.canvas.addEventListener('pointerdown', (e) => {
      if (
        e.button !== 0 ||
        !s.ready ||
        s.drag ||
        s.victory.active ||
        s.delivering ||
        s.reading?.returning
      )
        return
      coords(e)
      // A drag may start on the impact flash before the BOOM scene is ready.
      if (s.play) return grab(e, { type: 'rotate', awaitEvent: true })
      if (s.build) {
        if (s.benchUI.inert) return
        if (s.build.drawer.turning && s.mouse.y >= s.layout.top + s.layout.rim(s.mouse.x)) return
        const part = s.build.hover(s.mouse.x, s.mouse.y)
        if (part) return grab(e, { type: 'build', part })
        return
      }
      if (s.look?.source === 'compare') return
      if (s.look)
        return grab(e, {
          type: 'look',
          inside: deps.lens.insideParticle(),
          cloud: !!deps.lens.overCloud(),
          part: deps.lens.aimPart(),
        })
      if (s.reading) {
        const hit = deps.boomEvent.overEvent()
        deps.boomEvent.readTrack(hit)
        return grab(e, { type: 'rotate', hit })
      }
      const obj = deps.chamberStage.locate()
      if (obj) return grab(e, { type: 'move', obj, key: obj.id })
      grab(e, { type: 'rotate' })
    })

    window.addEventListener('pointermove', pointerMove)
    window.addEventListener('pointerup', pointerUp)

    s.canvas.addEventListener('pointerleave', () => {
      if (s.drag) return
      if (s.look) {
        s.mouse.x = -1000
        deps.lens.focusCursor()
        return
      }
      s.mouse.x = -1000
      if (s.build) s.hooks.invalidate()
      deps.chamberStage.highlight(null)
      if (s.hoveredTrack) {
        s.hoveredTrack = undefined
        s.canvas.style.cursor = 'grab'
        s.hooks.invalidate()
      }
      if (s.reading) deps.boomEvent.readTrack(null)
    })

    const cancelPointer = (e: PointerEvent) => {
      if (s.drag?.id === e.pointerId) cancelDrag()
    }
    const cancelHold = () => {
      if (s.drag) cancelDrag()
      if (s.look || s.reading?.laws?.active) {
        s.mouse.x = -1000
        deps.lens.glowCloud(false)
      }
    }
    window.addEventListener('pointercancel', cancelPointer)
    window.addEventListener('lostpointercapture', cancelPointer)
    window.addEventListener('blur', cancelHold)
    window.addEventListener('pagehide', cancelHold)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) cancelHold()
    })

    s.canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault()
      if (s.look || s.busy() || s.reading || !s.ready || s.drag || s.dialog.open) return
      coords(e)
      if (s.build) {
        const pair = s.build.pairAt(s.mouse.x, s.mouse.y)
        if (pair) deps.synth.showForms(pair)
        return
      }
      const item = deps.chamberStage.locate()
      if (item) {
        dropParticle(false)
        deps.chamberStage.unstage(item)
      }
    })

    s.canvas.addEventListener('dblclick', () => {
      if (s.build || s.look || s.busy() || s.reading) return
      if (s.actors.length) deps.chamberStage.face(s.anchor)
    })

    document.addEventListener('keydown', keyDown)
  }

  return {
    grab,
    dropPreview,
    clearDrag,
    cancelDrag,
    bindTile,
    install,
  }
}

export type InputController = ReturnType<typeof createInput>
