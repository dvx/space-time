import type { Textures } from '@render/orbits'
import * as T from 'three'
import { LightningStrike } from '../../vendor/LightningStrike.js'

// A strike runs from corner to corner along a tile seam. Instance the original
// wire and its two glows so the entire opening wave takes three draw calls.
export function seamArcs(bed: T.Group, fx: Textures, tileCount: number) {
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
  const plane = new T.PlaneGeometry()
  function batch(geometry: T.BufferGeometry, color: number, opacity: number, map?: T.Texture) {
    const material = new T.MeshBasicMaterial({
      color,
      opacity,
      map: map ?? null,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      side: T.DoubleSide,
    })
    material.forceSinglePass = true
    const mesh = new T.InstancedMesh(geometry, material, tileCount * 3 + 4)
    mesh.frustumCulled = false
    mesh.renderOrder = 1
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    bed.add(mesh)
    return mesh
  }
  const wire = batch(line, 0xc2d4ff, 0.75)
  const glow = batch(plane, 0x7896f7, 0.2, fx.aura)
  const glint = batch(plane, 0xc7d9ff, 0.6, fx.star)
  const batches = [wire, glow, glint]
  const matrix = new T.Matrix4(),
    scale = new T.Vector3(),
    ink = new T.Color()
  const smooth = T.MathUtils.smoothstep
  let count = 0
  function edge(x: number, y: number, size: number, corner: number, power: number) {
    if (power <= 0) return
    const angle = (corner * Math.PI) / 3
    const a = x + Math.cos(angle) * size,
      b = y + Math.sin(angle) * size
    const heading = angle + (2 * Math.PI) / 3
    const dx = Math.cos(heading) * size,
      dy = Math.sin(heading) * size
    const unit = size / 42
    matrix
      .makeRotationZ(heading)
      .scale(scale.set(unit, unit, 0.032))
      .setPosition(a, b, 0.4)
    wire.setMatrixAt(count, matrix)
    matrix.makeScale(91 * unit, 91 * unit, 1).setPosition(a + dx / 2, b + dy / 2, 0.4)
    glow.setMatrixAt(count, matrix)
    matrix.makeScale(19 * unit, 19 * unit, 1).setPosition(a + dx, b + dy, 0.4)
    glint.setMatrixAt(count, matrix)
    ink.setScalar(power).convertSRGBToLinear()
    for (const mesh of batches) mesh.setColorAt(count, ink)
    count++
  }

  // The fast opening wave lights one seam as the front reaches a tile.
  function opening(x: number, y: number, size: number, seed: number, distance: number) {
    const pulse = smooth(distance, -0.055, 0.02) * (1 - smooth(distance, 0.02, 0.15))
    edge(x, y, size, Math.floor(seed * 6), 0.57 * pulse)
  }
  // The slower falls get a short chase around the rim before release.
  function breakaway(x: number, y: number, size: number, seed: number, msUntilFall: number) {
    if (msUntilFall > 340 || msUntilFall < -156) return
    const corner = Math.floor(seed * 6)
    for (let i = 0; i < 3; i++) {
      const t = 340 - msUntilFall - 78 * i
      const pulse = smooth(t, 0, 48) * (1 - smooth(t, 108, 340))
      edge(x, y, size, corner + i, pulse)
    }
  }

  // Occasional independent arcs skate across the fixed outer banks.
  let next = 0,
    start = 0,
    col = 0,
    row = 0,
    corner = 0,
    direction = 1,
    length = 0
  function ambient(now: number, w: number, h: number, step: number) {
    if (!next) next = now + 1200 + Math.random() * 1100
    if (now >= next) {
      start = now
      next = now + 4200 + Math.random() * 4600
      const side = Math.random() < 0.5 ? -1 : 1
      col = side * Math.round((w * (0.29 + 0.09 * Math.random())) / (1.5 * step))
      row = Math.round(((Math.random() - 0.5) * h * 0.33) / (Math.sqrt(3) * step))
      length = 2 + Math.floor(3 * Math.random())
      corner = Math.floor(6 * Math.random())
      direction = Math.random() < 0.5 ? -1 : 1
    }
    if (!start || now - start > 800) return
    const x = col * 1.5 * step,
      y = (row + (col & 1) * 0.5) * Math.sqrt(3) * step
    for (let i = 0; i < length; i++) {
      const t = now - start - i * 78
      const live = smooth(t, 0, 48) * (1 - smooth(t, 74, 550))
      edge(x, y, step, corner + direction * i, live * (0.8 + 0.2 * Math.sin(t * 0.041)))
    }
  }
  function draw(now: number) {
    if (count) line.update(now * 0.001)
    for (const mesh of batches) {
      mesh.count = count
      if (!count) continue
      mesh.instanceMatrix.needsUpdate = true
      mesh.instanceColor!.needsUpdate = true
    }
    count = 0
  }
  function dispose() {
    for (const mesh of batches) {
      mesh.removeFromParent()
      mesh.material.dispose()
      mesh.dispose()
    }
    line.dispose()
    plane.dispose()
  }
  return { opening, breakaway, ambient, draw, dispose }
}
