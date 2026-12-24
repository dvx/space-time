// The three paths are in vessel coordinates. The count of loaded particles
// determines which channels light up. The vessel hides the far arc.
import * as T from 'three'
import { fadeBehindColumn } from './beam'
import { pos, tint, approach, spacing, type Textures } from '@render/orbits'
export interface Placement {
  key: string
  angle: number
  lane: number
}
const glow = {
  transparent: true,
  depthWrite: false,
  depthTest: true,
  toneMapped: false,
  blending: T.AdditiveBlending,
}
const muted = 0x78acc5
export function makeGuides(scene: T.Scene, fx: Textures) {
  const root = new T.Group(),
    route = new T.Group()
  scene.add(root)
  root.add(route)
  const m = new T.Matrix4()
  const bead = new T.SphereGeometry(0.0026, 6, 5)
  const lanes = [1, 0, -1].map((lane) => {
    const points = Array.from({ length: 720 }, (_, j) => pos((j * Math.PI) / 360, lane * spacing))
    const geometry = new T.BufferGeometry().setFromPoints(points)
    const line = new T.LineLoop(
      geometry,
      new T.LineBasicMaterial({ ...glow, color: muted, opacity: 0.19 }),
    )
    const dots = new T.InstancedMesh(
      bead,
      new T.MeshBasicMaterial({ ...glow, color: muted, opacity: 0.52 }),
      360,
    )
    for (let i = 0; i < 360; i++) dots.setMatrixAt(i, m.makeTranslation(...points[2 * i].toArray()))
    root.add(line, dots)
    return { lane, line, dots }
  })
  function marker(map: T.Texture, size: number, color: T.ColorRepresentation) {
    const g = new T.Sprite(new T.SpriteMaterial({ ...glow, map, color }))
    g.scale.setScalar(size)
    route.add(g)
    return g
  }
  const flash = marker(fx.glint, 0.17, 0xd6f7ff)
  flash.scale.y = 0.09
  const ghost = marker(fx.aura, 0.12, 0xffffff)
  const head = new T.ConeGeometry(0.007, 0.023, 10)
  const shaft = new T.Object3D(),
    up = new T.Vector3(0, 1, 0)
  const trails = Array.from({ length: 2 }, () => {
    const points = new T.InstancedMesh(bead, new T.MeshBasicMaterial(glow), 128)
    const tips = new T.InstancedMesh(head, new T.MeshBasicMaterial(glow), 5)
    points.frustumCulled = tips.frustumCulled = false
    route.add(points, tips)
    return { points, tips }
  })
  function path(i: number, key: string, sample: (u: number) => T.Vector3) {
    const { points, tips } = trails[i]
    points.visible = tips.visible = true
    points.material.color.set(tint(key))
    tips.material.color.set(tint(key))
    const len = sample(0).distanceTo(sample(1))
    const count = (points.count = Math.min(128, Math.ceil(len / 0.028)))
    const n = (tips.count = Math.max(1, Math.min(4, Math.floor(len / 0.27))))
    for (let j = 0; j < count; j++) {
      const u = (j + 0.5) / count
      const scale = 1.18
      points.setMatrixAt(j, m.makeScale(scale, scale, scale).setPosition(sample(u)))
    }
    for (let j = 0; j < n; j++) {
      const u = (j + 0.54) / n
      shaft.position.copy(sample(u))
      shaft.quaternion.setFromUnitVectors(
        up,
        sample(u + 0.001)
          .sub(shaft.position)
          .normalize(),
      )
      shaft.updateMatrix()
      tips.setMatrixAt(j, shaft.matrix)
    }
    points.instanceMatrix.needsUpdate = tips.instanceMatrix.needsUpdate = true
  }
  // Track count follows the gesture. Keep the incoming sample, guide dots
  // and the existing sample at the same height throughout the split.
  let showRings = true
  let fadeAt: number | null = null
  let receiving: number | null = null,
    tracks: Placement[] = [],
    impact: number | null = null,
    ghostIndex = -1
  let transition: { at: number; start: number[] } | null = null
  let y = [0, 0]
  function show(
    items: Placement[] = [],
    target: number | null = null,
    preview = -1,
    dropLane: number | null = null,
  ) {
    receiving = dropLane
    if (items.length !== tracks.length) {
      const start =
        items.length === 1 && tracks.length === 2
          ? [y[tracks[1].key === items[0].key ? 1 : 0], 0]
          : [y[0], 0]
      transition = items.length && tracks.length ? { at: performance.now(), start } : null
    }
    tracks = items
    impact = target
    ghostIndex = preview
    if (!transition) y = [items[0]?.lane || 0, items[1]?.lane || 0]
    render()
  }
  function animate(now: number, still: boolean) {
    if (fadeAt !== null) {
      const fade = still ? 1 : T.MathUtils.smoothstep(now - fadeAt, 0, 380)
      if (fade === 1) {
        fadeAt = null
        showRings = false
      }
      render()
      for (const { line, dots } of lanes) {
        line.material.opacity *= 1 - fade
        dots.material.opacity *= 1 - fade
      }
      return true
    }
    if (!transition || !root.visible) return false
    const t = still ? 1 : T.MathUtils.smoothstep(now - transition.at, 0, 240)
    y = transition.start.map((from, i) => T.MathUtils.lerp(from, tracks[i]?.lane || 0, t))
    if (t >= 1) transition = null
    render()
    return true
  }
  function render() {
    const items = tracks,
      target = impact,
      preview = ghostIndex
    root.visible = true
    route.visible = true
    const b = items.length === 2
    for (const { lane, line, dots } of lanes) {
      const o = items.find((s) => s.lane === lane)
      const entry = lane === receiving
      line.visible = dots.visible = showRings && (entry || (b ? lane !== 0 : lane === 0))
      line.position.y = dots.position.y =
        entry && lane === 0 ? 0 : (y[lane < 0 ? 1 : 0] - lane) * spacing
      const c = entry ? (preview >= 0 ? 0xa2faff : muted) : o ? tint(o.key) : muted
      line.material.color.set(c)
      dots.material.color.set(c)
      line.material.opacity = entry ? (preview >= 0 ? 0.61 : 0.32) : o ? 0.35 : 0.16
      dots.material.opacity = entry ? 0.85 : o ? 0.81 : 0.38
    }
    flash.visible = target != null
    ghost.visible = preview >= 0
    if (ghost.visible) {
      const o = items[preview]
      pos(o.angle, y[preview] * spacing, ghost.position)
      ghost.material.color.set(tint(o.key))
    }
    for (const { points, tips } of trails) points.visible = tips.visible = false
    if (target == null) return
    items.forEach((o, i) => {
      const entry = { angle: o.angle, lane: y[i] }
      path(i, o.key, (u) => approach(entry, target, u))
    })
    pos(target, 0, flash.position)
  }
  fadeBehindColumn(root)
  show()
  return {
    rings(visible: boolean) {
      fadeAt = null
      showRings = visible
      render()
    },
    finish(still: boolean) {
      if (!showRings) return
      fadeAt = performance.now()
      if (still) animate(fadeAt, true)
    },
    show,
    animate,
    get destination() {
      return root.visible && route.visible && ghost.visible ? ghost.position : null
    },
    height(lane: number) {
      return transition ? y[lane < 0 ? 1 : 0] : lane
    },
    hide() {
      root.visible = false
      transition = null
    },
    launch() {
      if (transition) animate(0, true)
      route.visible = false
    },
  }
}
