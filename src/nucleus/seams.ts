import type { Textures } from '@render/orbits'
import * as T from 'three'
import { LightningStrike } from '../vendor/LightningStrike.js'

// Three.js's voltaic arcs travel along real edges of the Synth tile lattice.
// The joint glows share the soft falloff used by the chamber's particle trails.
export function seamArcs(bed: T.Group, fx: Textures) {
  const root = new T.Group()
  root.visible = false
  bed.add(root)
  const blend = {
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  }
  const arcs = Array.from({ length: 4 }, () => {
    const line = new LightningStrike({
      sourceOffset: new T.Vector3(),
      destOffset: new T.Vector3(42, 0, 0),
      maxIterations: 5,
      maxSubrayRecursion: 0,
      ramification: 0,
      straightness: 0.93,
      roughness: 0.82,
      timeScale: 2.8,
      radius0: 0.7,
      radius1: 0.44,
      minRadius: 0.15,
    })
    const wire = new T.Mesh(
      line,
      new T.MeshBasicMaterial({ ...blend, color: 0xc2d4ff, side: T.DoubleSide }),
    )
    wire.frustumCulled = false
    const glow = new T.Sprite(new T.SpriteMaterial({ ...blend, map: fx.aura, color: 0x7896f7 }))
    const glint = new T.Sprite(new T.SpriteMaterial({ ...blend, map: fx.star, color: 0xc7d9ff }))
    glow.scale.setScalar(91)
    glint.scale.setScalar(19)
    root.add(wire, glow, glint)
    return { line, wire, glow, glint }
  })
  let next: number | null = null,
    start: number | null = null,
    count = 0
  function trace(w: number, h: number, step: number) {
    // Choose a tile on either side of the magnetic field, clear of the tray.
    const side = Math.random() < 0.5 ? -1 : 1
    const col = side * Math.round((w * (0.265 + 0.102 * Math.random())) / (1.5 * step))
    const row = Math.round(((Math.random() - 0.5) * h * 0.33) / (Math.sqrt(3) * step))
    root.position.set(col * 1.5 * step, (row + (col & 1) * 0.5) * Math.sqrt(3) * step, 0.4)
    root.scale.set(step / 42, step / 42, 0.032)
    count = 2 + Math.floor(3 * Math.random())
    const a = Math.floor(6 * Math.random()),
      sign = Math.random() < 0.5 ? -1 : 1
    const corner = (n: number, p: T.Vector3) => {
      const t = ((a + sign * n) * Math.PI) / 3
      return p.set(42 * Math.cos(t), 42 * Math.sin(t), 0)
    }
    for (const [i, { line, glow, glint }] of arcs.entries()) {
      const { sourceOffset, destOffset } = line.rayParameters
      corner(i, sourceOffset)
      corner(i + 1, destOffset)
      glow.position.lerpVectors(sourceOffset, destOffset, 0.5)
      glint.position.copy(destOffset)
    }
  }
  function draw(now: number, w: number, h: number, step: number, quiet: boolean) {
    root.visible = false
    if (quiet) {
      start = next = null
      return
    }
    next ??= now + 1450 + Math.random() * 1300
    if (start === null) {
      if (now < next) return
      trace(w, h, step)
      start = now
    }
    const age = now - start
    if (age > 560 + count * 78) {
      start = null
      next = now + 5300 + Math.random() * 5800
      return
    }
    root.visible = true
    for (const [i, { line, wire, glow, glint }] of arcs.entries()) {
      const t = age - i * 78
      wire.visible = glow.visible = glint.visible = i < count && t >= 0 && t < 560
      if (!wire.visible) continue
      const live = T.MathUtils.smoothstep(t, 0, 48) * (1 - T.MathUtils.smoothstep(t, 74, 550))
      line.update(now * 0.001)
      wire.material.opacity = 0.57 * live * (0.8 + 0.2 * Math.sin(t * 0.041))
      glow.material.opacity = 0.16 * live
      glint.material.opacity = 0.47 * live
    }
  }
  function dispose() {
    root.removeFromParent()
    for (const { line, wire, glow, glint } of arcs) {
      line.dispose()
      for (const mesh of [wire, glow, glint]) mesh.material.dispose()
    }
  }
  return { draw, dispose }
}
