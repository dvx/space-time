import * as T from 'three'
import { tint, type Textures } from '@render/orbits'
import { emission } from '@render/plasma'
import type { Point } from './model-view'

// Sample by distance so an idle hand sheds no particles.
export function trail(f: string) {
  return {
    palette: Array.from(new Set(f || 'X'), (key) => new T.Color(tint(key))),
    remainder: 0,
  }
}

type Trail = ReturnType<typeof trail>

function cloud(root: T.Group, map: T.Texture, count: number, size: number) {
  const geo = new T.BufferGeometry()
  const position = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(
    T.DynamicDrawUsage,
  )
  const color = new T.BufferAttribute(new Float32Array(count * 4), 4).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position', position)
  geo.setAttribute('color', color)
  const material = new T.PointsMaterial({
    map,
    size,
    sizeAttenuation: false,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    blending: T.AdditiveBlending,
  })
  const points = new T.Points(geo, material)
  points.layers.set(1)
  points.frustumCulled = false
  root.add(points)
  const motes = Array.from({ length: count }, () => ({
    x: 0,
    y: 0,
    dx: 0,
    dy: 0,
    start: 0,
    life: 0,
    tint: new T.Color(),
    alpha: 0,
  }))
  let index = 0
  function next() {
    const mote = motes[index]
    index = (index + 1) % count
    return mote
  }
  function draw(now: number) {
    let n = 0
    for (const m of motes) {
      if (!m.life) continue
      const t = Math.max(0, now - m.start) / m.life
      if (t >= 1) {
        m.life = 0
        continue
      }
      const spread = t * (2 - t)
      const alpha = m.alpha * (1 - t) ** 1.7 * (0.85 + 0.15 * Math.sin(14 * t + m.x))
      position.setXYZ(n, m.x + m.dx * spread, m.y + m.dy * spread + 5 * t * t, 0)
      color.setXYZW(n++, m.tint.r, m.tint.g, m.tint.b, alpha)
    }
    geo.setDrawRange(0, n)
    points.visible = n > 0
    if (n) position.needsUpdate = color.needsUpdate = true
    return points.visible
  }
  function clear() {
    for (const m of motes) m.life = 0
    points.visible = false
  }
  return {
    next,
    draw,
    clear,
    dispose() {
      geo.dispose()
      material.dispose()
    },
  }
}

export function transferSparks(scene: T.Scene, fx: Textures) {
  const root = new T.Group()
  scene.add(root)
  const dust = cloud(root, fx.aura, 240, 7)
  const stars = cloud(root, fx.glint, 48, 16)
  const white = new T.Color(0xffffff)
  let active = false
  let flash: { body: T.Group; start: number } | undefined
  function emit(path: Trail, x: number, y: number, now: number, burst = 0) {
    active = true
    const star = Math.random() < 0.15
    const m = (star ? stars : dust).next()
    const angle = Math.random() * 2 * Math.PI
    const dx = Math.cos(angle),
      dy = Math.sin(angle)
    const spread = Math.random() ** 2 * (burst || 8)
    const speed = burst ? burst * (1 + Math.random() * 2) : 3 + Math.random() * 12
    m.x = x + dx * spread
    m.y = y + dy * spread
    m.dx = dx * speed
    m.dy = dy * speed
    m.start = now
    m.life = 180 + Math.random() * (burst ? 210 : 140)
    m.alpha = 0.55 + Math.random() * 0.8
    const hue = path.palette[Math.floor(Math.random() * path.palette.length)]
    m.tint.copy(hue).lerp(white, star ? 0.28 : 0.09)
  }
  function follow(path: Trail, from: Point, to: Point, now: number) {
    const dx = to.x - from.x,
      dy = to.y - from.y
    const length = Math.hypot(dx, dy)
    const stride = Math.max(3, length / 48)
    for (let d = stride - path.remainder; d <= length; d += stride) {
      emit(path, from.x + (dx * d) / length, from.y + (dy * d) / length, now)
    }
    path.remainder = (length + path.remainder) % 3
  }
  function clearFlash() {
    if (!flash) return
    flash.body.removeFromParent()
    for (const s of flash.body.children) if (s instanceof T.Sprite) s.material.dispose()
    flash = undefined
  }
  function poof(path: Trail, at: Point, size: number) {
    const start = performance.now()
    const radius = T.MathUtils.clamp(size * 0.55, 9, 19)
    for (let i = 0; i < 42; i++) emit(path, at.x, at.y, start, radius)
    clearFlash()
    const { body } = emission(root, fx, path.palette.at(-1)!, radius)
    body.position.set(at.x, at.y, 0)
    body.traverse((o) => o.layers.set(1))
    flash = { body, start }
  }
  function draw(eye: T.PerspectiveCamera, w: number, h: number, now: number) {
    if (!active) return false
    // Keep the wake in pointer coordinates as the chamber camera turns.
    const depth = 0.51,
      unit = (2 * depth) / (h * eye.projectionMatrix.elements[5])
    root.position.set(-w * 0.5 * unit, h * 0.5 * unit, -depth).applyMatrix4(eye.matrixWorld)
    root.quaternion.copy(eye.quaternion)
    root.scale.set(unit, -unit, unit)
    if (flash) {
      const age = Math.max(0, now - flash.start) / 185
      if (age >= 1) clearFlash()
      else {
        flash.body.scale.setScalar(1 + age)
        for (const s of flash.body.children)
          if (s instanceof T.Sprite) {
            s.userData.initial ??= s.material.opacity
            s.material.opacity = s.userData.initial * (1 - age) ** 3
          }
      }
    }
    const glowing = dust.draw(now),
      sparkling = stars.draw(now)
    active = glowing || sparkling || !!flash
    return active
  }
  function clear() {
    clearFlash()
    dust.clear()
    stars.clear()
    active = false
  }
  function dispose() {
    clear()
    root.removeFromParent()
    dust.dispose()
    stars.dispose()
  }
  clear()
  return { draw, follow, poof, clear, dispose }
}
