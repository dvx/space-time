import * as T from 'three'
import { createTimeline } from 'animejs'
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js'
import { particleName } from '@game/particle-names'
import { glow, mist } from '@render/plasma'
import { $ } from '../ui/dom'
import { createModelView, placeModel, type PlacedModel, type Point } from '../synth/model-view'
import { reticle } from '../ui/reticle'
import { trail, transferSparks } from '../synth/transfer-sparks'
import type { WorkbenchTextures } from '../synth/workbench'
import './victory.css'

const mint = 0x66f6b2
const { lerp } = T.MathUtils

// Keep the relative brightness of the core, dust and orbital layers when fading.
function projection(scene: T.Scene, fx: WorkbenchTextures, f: string) {
  const item = createModelView(scene, fx, f)
  const layers: { material: T.Material; opacity: number }[] = []
  item.model.root.traverse((o) => {
    if ('material' in o && o.material instanceof T.Material)
      layers.push({ material: o.material, opacity: o.material.opacity })
  })
  return {
    item,
    fade(alpha: number) {
      for (const { material, opacity } of layers) material.opacity = opacity * alpha
    },
  }
}

export function makeVictory(fx: WorkbenchTextures) {
  const stage = $('stage')
  const scene = new T.Scene()
  const veil = new FullScreenQuad(
    new T.MeshBasicMaterial({
      color: 0x010508,
      transparent: true,
      depthWrite: false,
      depthTest: false,
    }),
  )
  const sparks = transferSparks(scene, fx)
  const burst = new T.Group()
  const halo = mist(burst, fx.aura, mint, 5, 0)
  const glint = mist(burst, fx.glint, 0xbaffde, 5, 0)
  glint.scale.y = 1.2
  const ring = new T.Mesh(
    new T.RingGeometry(0.991, 1, 160),
    new T.MeshBasicMaterial({ ...glow, color: mint }),
  )
  burst.add(ring)
  burst.traverse((o) => o.layers.set(1))
  scene.add(burst)

  let run: ReturnType<typeof sequence> | null = null
  function sequence(
    f: string,
    source: Point,
    target: Point | null,
    draft: PlacedModel | null,
    onMatch: () => void,
    onDone: () => void,
    delay: number,
  ) {
    const ghost = target && projection(scene, fx, f)
    const result = draft ? null : projection(scene, fx, f)
    const path = trail(f)
    const snap = !target ? 130 : draft ? 460 : 735
    const end = snap + (!target ? 310 : draft ? 470 : 565)
    const pose = { aim: 0, flight: 0, strength: 1, light: 1, ripple: 0, dim: 0, frame: 1 }
    // Seek from the chamber's render clock so sound, light and the latch share a frame.
    const timeline = createTimeline({ autoplay: false })
    if (target) {
      timeline.add(pose, { aim: 1, duration: draft ? snap - 65 : 390, ease: 'inOutCubic' }, 65)
      timeline.add(pose, { dim: draft ? 0.12 : 0.55, duration: 280, ease: 'outQuad' }, 0)
    }
    if (result) {
      timeline
        .add(pose, { flight: 0.91, duration: 340, ease: 'inOutQuad' }, 305)
        .add(pose, { flight: 1, duration: 90, ease: 'inQuad' }, snap - 90)
    }
    timeline
      .add(pose, { frame: 0.93, duration: 52, ease: 'outQuad' }, snap)
      .add(pose, { frame: 1, duration: 195, ease: 'outBack' }, snap + 52)
      .add(pose, { light: 0, duration: 285, ease: 'outCubic' }, snap)
      .add(pose, { ripple: 1, duration: end - snap, ease: 'outQuad' }, snap)
      .add(pose, { strength: 0, duration: 205, ease: 'inQuad' }, end - 205)
    if (target) stage.dataset.victory = 'aim'
    return {
      f,
      source,
      target,
      draft,
      ghost,
      result,
      path,
      onMatch,
      onDone,
      timeline,
      pose,
      snap,
      end,
      start: performance.now() + delay,
      matched: false,
    }
  }

  function clear() {
    if (!run) return
    run.timeline.cancel()
    run.ghost?.item.model.dispose()
    run.result?.item.model.dispose()
    run = null
    sparks.clear()
    reticle.select(null)
    delete stage.dataset.victory
    delete stage.dataset.matchedParticle
    stage.style.removeProperty('--match-opacity')
  }

  function draw(
    renderer: T.WebGLRenderer,
    eye: T.PerspectiveCamera,
    w: number,
    h: number,
    now: number,
  ) {
    if (!run) return false
    if (now < run.start) return true
    const { f, draft, source, target, result, ghost, path, snap, end, pose, onDone } = run
    const scale = Math.min(w / 1920, h / 1080)
    const centre = draft ?? { x: w / 2, y: h / 2 }
    const radius = draft?.r || 150 * scale
    const depth = 0.5
    const unit = (2 * depth) / (h * eye.projectionMatrix.elements[5])
    if (!run.matched && now - run.start >= snap) {
      // Always display the frame of contact, even after a slow chamber render.
      run.matched = true
      run.start = now - snap
      if (target) stage.dataset.victory = 'locked'
      if (!draft) stage.dataset.matchedParticle = particleName(f)
      const spray = { palette: [new T.Color(mint)], remainder: 0 }
      sparks.poof(spray, centre, radius)
      for (let i = 0; i < 32; i++) {
        const a = (Math.PI * 2 * i) / 32
        const point = (r: number) => ({
          x: centre.x + r * radius * Math.cos(a),
          y: centre.y + r * radius * Math.sin(a),
        })
        sparks.follow(spray, point(0.93), point(0.98), now)
      }
      run.onMatch()
    }
    const elapsed = now - run.start
    if (elapsed >= end) {
      clear()
      onDone()
      return false
    }
    run.timeline.seek(elapsed, true)
    const { aim, flight, strength, light, ripple } = pose
    if (target && ghost) {
      const x = lerp(target.x, centre.x, aim)
      const y = lerp(target.y, centre.y, aim)
      const r = lerp(56 * scale, radius, aim)
      ghost.item.model.root.visible = !run.matched
      if (!run.matched) {
        placeModel(ghost.item, eye, w, h, x, y, r, depth, now * 0.001)
        ghost.fade(lerp(0.87, 0.27, aim))
      }
      reticle.select({ x, y, r: (r + 10 * scale) * pose.frame, outlineOnly: true })
      stage.style.setProperty('--match-opacity', String(strength))
    }
    if (result) {
      const x = lerp(source.x, centre.x, flight)
      const y = lerp(source.y, centre.y, flight)
      const r = lerp(27 * scale, radius, flight)
      if (result.item.r && flight > 0) sparks.follow(path, result.item, { x, y }, now)
      placeModel(result.item, eye, w, h, x, y, r, depth, now * 0.001)
      result.fade(strength)
    }
    burst.visible = run.matched
    if (run.matched) {
      burst.position
        .set((centre.x - w / 2) * unit, (h / 2 - centre.y) * unit, -depth)
        .applyMatrix4(eye.matrixWorld)
      burst.quaternion.copy(eye.quaternion)
      burst.scale.setScalar(radius * unit)
      halo.material.opacity = light * (target ? 0.43 : 0.25)
      glint.material.opacity = light * 0.83
      ring.scale.setScalar(0.91 + 0.81 * ripple)
      ring.material.opacity = (1 - ripple) * 0.68
    }
    sparks.draw(eye, w, h, now)
    const mask = eye.layers.mask
    const autoClear = renderer.autoClear
    renderer.autoClear = false
    renderer.clearDepth()
    veil.material.opacity = pose.dim * strength
    if (veil.material.opacity > 0) veil.render(renderer)
    eye.layers.set(1)
    renderer.render(scene, eye)
    eye.layers.mask = mask
    renderer.autoClear = autoClear
    return true
  }

  return {
    get active() {
      return !!run
    },
    play(
      f: string,
      source: Point,
      target: Point,
      onMatch: () => void,
      onDone: () => void,
      delay = 0,
    ) {
      clear()
      run = sequence(f, source, target, null, onMatch, onDone, delay)
    },
    matchDraft(
      f: string,
      draft: PlacedModel,
      target: Point | null,
      onMatch: () => void,
      onDone: () => void,
    ) {
      clear()
      run = sequence(f, draft, target, draft, onMatch, onDone, 0)
    },
    draw,
    clear,
  }
}
