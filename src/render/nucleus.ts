import { layout, symmetry, type Shape } from './particle-layout'
import type { assets } from './orbits'
import * as T from 'three'
import { plasma, shellGold } from './plasma'
import { spirit } from './spirit'

const colors: Record<string, number> = {
  A: 0xff2918,
  B: 0x1288ff,
  C: 0xff9708,
  D: 0x9444ff,
  E: 0x19ffac,
}
Object.assign(colors, { P: colors.A, Q: colors.B, R: colors.E, S: colors.D, T: colors.C })
const neutral = 0xaedbff

// Each atom and gold shell contributes once, including repeated parts.
export function particleTint(key: string) {
  const sum = new T.Color(0)
  const tint = new T.Color()
  let count = 0
  for (const symbol of key) {
    if (symbol === '&' || symbol === '|' || symbol === '>' || symbol === '=') continue
    sum.add(tint.set(symbol === '~' ? shellGold : colors[symbol] ?? neutral))
    count++
  }
  return count ? sum.multiplyScalar(1 / count) : sum.set(neutral)
}

const ease = (t: number) => {
  t = Math.min(1, Math.max(0, t))
  return t * t * (3 - 2 * t)
}
function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}
export interface ParticleRegion {
  g: T.Group
  r: number
  key: string
  path: string
  shell?: boolean
  orbit?: boolean
  cluster?: T.Group
}
interface PickedRegion extends ParticleRegion {
  x: number
  y: number
  radius: number
  edge?: boolean
}
interface PairLayout {
  path: string
  points: { x: number; y: number; unit: number }[]
}
export type ParticleModel = ReturnType<typeof makeModel>
export function makeModel(key: string, tex: ReturnType<typeof assets>, wildcardPath?: string) {
  const field = plasma(tex),
    root = new T.Group(),
    inside = group(root)
  root.name = 'Nucleus ' + key
  const shape = layout(key),
    radius = shape.frame
  const cloud = wildcardPath === undefined ? null : spirit(tex.aura)
  const fit = [0.138, 0.305, 0.36, 0.395][Math.min(shape.levels, 3)]
  const variants: { shut: T.Group; open: T.Group; scale: number; depth: number }[] = [],
    regions: ParticleRegion[] = []
  const anchors = new Map<string, { offset: T.Group; x: number; y: number; r: number }[]>()
  // Store offsets in the parent pair's coordinate system.
  function positions(path: string): PairLayout | null {
    const pair = anchors.get(path)
    if (!pair) return null
    return {
      path,
      points: pair.map(({ offset, x, y, r }) => ({
        x: (offset.position.x + x * offset.scale.x) / r,
        y: (offset.position.y + y * offset.scale.x) / r,
        unit: offset.scale.x / r,
      })),
    }
  }
  function rearrange({ path, points }: PairLayout, t: number) {
    const pair = anchors.get(path)
    if (!pair) return
    for (const [i, { offset, x, y, r }] of pair.entries()) {
      const from = points[i],
        k = 1 - t
      offset.scale.setScalar(t + from.unit * r * k)
      offset.position.set((from.x - x * from.unit) * r * k, (from.y - y * from.unit) * r * k, 0)
    }
  }
  function shell(parent: T.Group, n: Shape, path: string) {
    const g = group(parent)
    field.stream(g, n.r, n.op === '~' ? 'inversion' : 'bond', n.frame)
    regions.push({ g, r: n.r, key: n.key, path, shell: n.op === '~', cluster: parent })
  }
  function orbit(g: T.Group, n: Shape, path: string, cluster: T.Group) {
    field.stream(g, n.orbit!, 'orbit', n.frame)
    regions.push({ g, r: n.orbit!, key: n.key, orbit: true, path, cluster })
  }
  function child(g: T.Group, n: Shape, x: number, y = 0, depth: number, path: string, r: number) {
    const parent = path.slice(0, -1).replace(/s+$/, '')
    if (!anchors.has(parent)) anchors.set(parent, [])
    g = group(g)
    anchors.get(parent)!.push({ offset: g, x, y, r })
    const pivot = group(g, x, y, 0.004)
    const scale = n.size / n.r
    if (n.levels === 0) {
      pivot.scale.setScalar(scale)
      render(pivot, n, depth, path)
      return
    }
    field.wander(pivot, 0.0047, 0.73)
    const shut = group(pivot),
      open = group(pivot)
    const core = Math.min(n.size * 0.51, 0.094)
    if (n.op === '~') field.stream(shut, core + 0.022, 'inversion')
    field.energy(shut, 0, 0, core, n.op === '~' ? 0xffb739 : 0xaedbff)
    regions.push({ g: shut, r: core + 0.022, key: n.key, path })
    variants.push({ shut, open, scale, depth })
    render(open, n, depth, path)
  }
  function render(g: T.Group, n: Shape, depth: number, path = '') {
    if (cloud && path === wildcardPath) {
      cloud.scale.setScalar(n.r * 2)
      g.add(cloud)
      regions.push({ g, r: n.r, key: '', path })
      return
    }
    // Empty fields used by the Synth are visual parts, never samples.
    if (n.key === '~') {
      shell(g, n, path)
      return
    }
    switch (n.op) {
      case '~':
        // The gold layer encloses the whole spatial extent of its operand.
        shell(g, n, path)
        render(group(g), n.inner!, depth, path + 's')
        return
      case '&':
        shell(g, n, path)
        break
      case '|':
        orbit(group(g), n, path, g)
        break
      case '=': {
        const loops = group(g)
        field.stream(loops, n.r, 'symmetry', n.frame)
        regions.push({ g: loops, r: n.r, key: n.key, orbit: true, path, cluster: g })
        break
      }
      case '>':
        orbit(group(g, n.ax, n.ay), n, path, g)
        break
      default:
        field.energy(g, 0, 0, 0.0783, colors[n.op] ?? neutral)
        regions.push({ g, r: n.r, key: n.key, path })
        return
    }
    child(g, n.left!, n.ax!, n.ay, depth + 1, path + '0', n.frame)
    child(g, n.right!, n.bx!, n.by, depth + 1, path + '1', n.frame)
  }
  render(inside, shape, 0)
  root.traverse((m) => m.layers.set(1))
  const offset = new T.Vector2(),
    v = new T.Vector3()
  const step = Math.min(0.226, 0.55 / Math.max(1, shape.levels - 1))
  const start = shape.levels === 2 ? 0.405 : 0.338
  // Check ancestor visibility during a fold.
  function pickable(g: T.Object3D) {
    for (let node: T.Object3D | null = g; node && node !== root; node = node.parent) {
      if (!node.visible || node.userData.pickable === false) return false
    }
    return true
  }
  // Picking and targeting share the live, unfolded regions and their projections.
  const projected = { x: 0, y: 0, radius: 0 }
  function project({ g, r }: ParticleRegion, camera: T.Camera, w: number, h: number) {
    if (!pickable(g)) return false
    const scale = g.matrixWorld.getMaxScaleOnAxis()
    if (scale < 0.000001) return false
    v.setFromMatrixPosition(g.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
    if (v.z >= 0) return false
    projected.radius = (scale * r * h * camera.projectionMatrix.elements[5]) / (-2 * v.z)
    v.applyMatrix4(camera.projectionMatrix)
    projected.x = ((1 + v.x) * w) / 2
    projected.y = ((1 - v.y) * h) / 2
    return true
  }
  function bounds(path: string, camera: T.Camera, w: number, h: number) {
    // Include the satellite beyond its orbit and any visible inner layers.
    let left = Infinity,
      top = Infinity,
      right = -Infinity,
      bottom = -Infinity
    for (const part of regions) {
      if (!part.path.startsWith(path) || !project(part, camera, w, h)) continue
      const { x, y, radius } = projected
      left = Math.min(left, x - radius)
      right = Math.max(right, x + radius)
      top = Math.min(top, y - radius)
      bottom = Math.max(bottom, y + radius)
    }
    if (left === Infinity) return null
    return {
      x: (left + right) / 2,
      y: (top + bottom) / 2,
      r: Math.max(right - left, bottom - top) / 2,
    }
  }
  function pickPart(x: number, y: number, camera: T.Camera, w: number, h: number, synth = false) {
    let best: PickedRegion | null = null,
      score = Infinity
    for (const part of regions) {
      if (!project(part, camera, w, h)) continue
      const { orbit } = part
      const { x: cx, y: cy, radius } = projected
      const distance = Math.hypot(x - cx, y - cy)
      // Expand Synth drop targets.
      const reach = synth ? Math.max(26, radius + 12) : radius + 6
      if (distance > reach) continue
      // Keep the crossover usable for wrapping or editing the whole pair.
      // Empty space above and below the waist should dismiss inspection.
      if (orbit && part.key.endsWith('=')) {
        const u = Math.min(1, Math.abs(x - cx) / radius)
        const height = 2 * symmetry.height * u * Math.sqrt(1 - u * u)
        const margin = Math.max(synth ? 20 : 8, radius * 0.105)
        if (Math.abs(y - cy) > height * radius + margin) continue
      }
      // Prioritize thin shell edges on overlapping targets.
      const rim = orbit ? Math.min(4, radius * 0.05) : 0
      const edge = part.shell && Math.abs(distance - radius * 0.95) < Math.max(4, radius * 0.063)
      let rank = edge
        ? -10 + Math.abs(distance - radius * 0.95)
        : distance <= radius + rim
          ? radius
          : Math.max(w, h) + distance - radius
      if (synth && !edge) {
        const small = radius < 26 && !part.shell && !orbit
        rank = small ? distance : radius + distance * 0.04
        if (!orbit && !part.shell && distance < Math.min(10, radius * 0.7)) rank = -25 + distance
      }
      if (rank < score) {
        best = { ...part, x: cx, y: cy, radius, edge }
        score = rank
      }
    }
    return best
  }
  // A path distinguishes repeated, structurally identical particles.
  function region(path: string) {
    return regions.find((p) => p.path === path && pickable(p.g))
  }
  let lit: T.Object3D | null = null,
    isolated = false
  function illuminate(part?: { g: T.Object3D } | null, isolate = false) {
    const next = part?.g ?? null
    isolate = !!next && isolate
    if (next === lit && isolated === isolate) return
    // Scale brightness using the original hue.
    const tint = (group: T.Object3D, gain: number) =>
      group.traverse((o) => {
        if (o instanceof T.Points && o.material instanceof T.PointsMaterial)
          o.material.color.setScalar(gain)
        if (o instanceof T.Sprite) {
          o.userData.tint ??= o.material.color.clone()
          o.material.color.copy(o.userData.tint).multiplyScalar(Math.min(1, gain))
        }
      })
    if (isolated || isolate) tint(root, isolate ? 0.53 : 1)
    else if (lit) tint(lit, 1)
    lit = next
    isolated = isolate
    if (lit) tint(lit, isolate ? 1.65 : 1.48)
  }
  return {
    root,
    cloud,
    radius,
    compound: shape.levels > 0,
    fit,
    offset,
    pickPart,
    bounds,
    illuminate,
    region,
    positions,
    rearrange,
    open(z: number) {
      const reveal = ease((z - 0.095) / 0.21)
      inside.visible = reveal > 0
      inside.scale.setScalar(reveal)
      for (const { shut, open, scale, depth } of variants) {
        const f = ease((z - start - (depth - 1) * step) / (step * 0.85))
        shut.userData.pickable = f < 0.5
        open.userData.pickable = f >= 0.5
        shut.visible = f < 1
        shut.scale.setScalar(1 - f)
        open.visible = f > 0
        open.scale.setScalar(scale * f)
      }
      return reveal
    },
    animate(camera: T.Camera, t: number, pull?: T.Vector2) {
      field.update(camera, t, pull)
    },
    contains(x: number, y: number, camera: T.Camera, w: number, h: number) {
      return !!pickPart(x, y, camera, w, h)
    },
    dispose() {
      root.removeFromParent()
      root.traverse((m) => {
        if (m instanceof T.Mesh || m instanceof T.Line || m instanceof T.Points)
          m.geometry.dispose()
        if ('material' in m && m.material instanceof T.Material) m.material.dispose()
      })
    },
  }
}
