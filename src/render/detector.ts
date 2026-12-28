import * as T from 'three'
import { planEvent, type DetectorProduct } from './detector-layout'
import { addSprite, buildChamberBands, buildVeil, clamp, hue, smooth } from './detector-shell'
import {
  buildTrackSystem,
  gateHit,
  isEndpoint,
  type DetectorGate,
  type DetectorHit,
} from './detector-tracks'
import { dissolve } from './dissolve'
import type { assets } from './orbits'
import { wormhole } from './wormhole'

export type { DetectorGate, DetectorHit, DetectorProduct }
export { gateHit, isEndpoint }

interface DetectorFrame {
  t: number
  orbit: T.Quaternion
  w: number
  h: number
  hover?: DetectorHit | null
  origin?: { x: number; y: number } | null
  margin?: number
}

const originPoint = new T.Vector3()

// Hit testing uses the projected detector tracks.
export function makeDetector(
  fx: ReturnType<typeof assets>,
  {
    products = [],
    mode,
    annihilated = false,
    gate,
  }: {
    products?: DetectorProduct[]
    mode: string
    annihilated?: boolean
    gate?: DetectorGate
  },
) {
  // A long lens keeps the near and far rims close to the same size.
  const fov = 14
  const focal = Math.tan((16 * Math.PI) / 180) / Math.tan((fov * Math.PI) / 360)
  const radius = 4.52 * focal
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(fov, 1, 0.05, 24)
  camera.position.z = radius
  camera.updateMatrixWorld()
  const night = hue(0x000204)
  scene.background = night
  // As the camera recedes, dim the still-live vessel behind the expanding event.
  const shutter = new T.Mesh(
    new T.PlaneGeometry(20, 20),
    new T.MeshBasicMaterial({
      color: night,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    }),
  )
  shutter.position.z = -6
  shutter.renderOrder = -100
  camera.add(shutter)
  scene.add(camera)

  const event = new T.Group()
  const bands = new T.Group()
  const jets = new T.Group()
  scene.add(event)
  event.add(bands, jets)

  const solo = mode === 'solo'
  // The center belongs to the return. Keep proof indices intact when other
  // detector products (including editable clouds) follow it in the reading.
  const returnIndex = products.findIndex((p) => !!p.destination)
  const outgoing = products
    .map((p, index) => ({ ...p, index }))
    .filter((p) => p.index !== returnIndex)
  const plan = planEvent(outgoing, solo)

  const fanMesh = buildVeil(plan.jetAxes)
  jets.add(fanMesh)

  const trackSystem = buildTrackSystem({
    event,
    fx,
    plan,
    outgoing,
    solo,
    focal,
    radius,
    gate,
  })
  const { tracks, groups, traces, dots, mesh } = trackSystem

  const portal =
    returnIndex < 0 ? null : wormhole(products[returnIndex].destinationColor ?? '#89c5ee')
  const center = new T.Vector2()
  const centerHit: DetectorHit = { product: returnIndex }
  let hitRadius = 0
  if (portal) {
    // Focus the real inspection camera at the origin. The particle is only
    // revealed in inspection, never superimposed on the wormhole.
    const result = new T.Group()
    result.scale.setScalar(0.031)
    event.add(result)
    groups[returnIndex] = { result }
  }

  const { readout, barrel } = buildChamberBands(plan.signal, tracks)
  bands.add(readout, barrel)

  const markers = groups.flatMap((group) => (group.model ? [group.model] : []))
  const animated =
    !!portal ||
    markers.length > 0 ||
    outgoing.some(({ key, parts, virtual }) => virtual || !key || parts?.includes(''))
  let settled: DetectorFrame | null = null

  function resolve(i: number | null) {
    settled = null
    for (const [j, g] of groups.entries()) {
      if (g?.marker) {
        g.result.visible = j === i
        g.result.quaternion.copy(camera.quaternion)
        g.marker.visible = j !== i
      }
    }
    return i == null ? null : (groups[i]?.result ?? null)
  }

  const burn = annihilated ? dissolve(event, fanMesh, traces, dots, mesh, tracks) : null
  const core = addSprite(event, fx.aura, 0xf4f8ff)
  const haze = addSprite(event, fx.aura, annihilated ? 0xff7226 : solo ? 0xff945b : 0x60aefd)
  const flash = addSprite(event, fx.glint, 0xecfcff)

  const eyeDirection = new T.Vector3()
  const matrix = new T.Matrix4()
  const v = new T.Vector3()
  let focalPixels = 0

  function projectedRadius(node: T.Object3D) {
    v.copy(node.position).applyMatrix4(event.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
    return (node.scale.x * focalPixels) / -v.z
  }

  function update(frame: DetectorFrame) {
    const { orbit, w, h, hover = null, origin = null, margin = 0 } = frame
    const t = clamp(frame.t)
    // Reuse settled tracks and their projected hit areas, never the rendered particles.
    // The orbit mutates in place, so compare against the camera's last copy.
    if (
      t === 1 &&
      settled?.w === w &&
      settled.h === h &&
      settled.margin === frame.margin &&
      settled.hover === frame.hover &&
      camera.quaternion.equals(orbit)
    )
      return
    settled = t === 1 ? frame : null
    const pull = smooth(t / 0.51)
    const dark = smooth(t / 0.166)
    camera.aspect = w / h
    camera.quaternion.copy(orbit)
    eyeDirection.set(0, 0, 1).applyQuaternion(orbit)
    // Pull away once at entry. Dragging only rotates the eye about the event.
    const distance = ((0.98 * focal + (radius - 0.98 * focal) * pull) * h) / (h - margin * pull)
    camera.position.copy(eyeDirection).multiplyScalar(distance)
    camera.updateProjectionMatrix()
    focalPixels = (h * camera.projectionMatrix.elements[5]) / 2
    // Start on the projected impact point.
    camera.projectionMatrix.elements[8] = -(origin?.x || 0) * (1 - pull)
    camera.projectionMatrix.elements[9] = -(origin?.y || 0) * (1 - pull) - (margin * pull) / h
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    camera.updateMatrixWorld(true)
    shutter.visible = !!origin && dark < 1
    shutter.material.opacity = dark
    scene.background = shutter.visible ? null : night
    barrel.material.opacity = 0.43 * smooth(t / 0.47)
    barrel.visible = barrel.material.opacity > 0.001
    event.updateMatrixWorld(true)
    matrix
      .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      .multiply(event.matrixWorld)

    function project(p: T.Vector3, dest: T.Vector2) {
      v.copy(p).applyMatrix4(matrix)
      dest.set((1 + v.x) * w * 0.5, (1 - v.y) * h * 0.5)
    }

    burn?.(t)
    const picking = isEndpoint(hover)
    bands.scale.setScalar(0.44 + 0.56 * smooth(t / 0.53))
    const dim = annihilated ? 1 - 0.66 * smooth((t - 0.44) / 0.39) : 1
    readout.material.opacity = (picking ? 0.61 : 0.91) * smooth((t - 0.145) / 0.38) * dim
    barrel.material.opacity *= picking ? 0.63 : 1
    jets.scale.setScalar(0.012 + 0.988 * smooth(t / (annihilated ? 0.33 : 0.62)))
    fanMesh.material.opacity =
      (picking ? 0.39 : 0.86) * smooth(t / 0.13) * (1 - 0.1 * smooth((t - 0.62) / 0.38))
    const shock = 1 - smooth(t / 0.29)
    core.scale.setScalar(0.042 + shock * 0.17)
    core.material.opacity = 0.98
    haze.scale.setScalar(0.41 + shock * 0.39)
    haze.material.opacity = 0.19 + 0.69 * shock
    flash.scale.set(0.16 + shock * 0.49, 0.12 + shock * 0.26, 1)
    flash.material.opacity = 0.57 + 0.43 * shock
    trackSystem.hideTip()
    if (portal) {
      const opening = smooth(t / 0.53)
      for (const light of [core, haze, flash]) {
        light.visible = opening < 1
        light.material.opacity *= 1 - opening
      }
      project(originPoint, center)
      hitRadius = portal.place(h, bands.scale.x, dark, hover === centerHit)
    }
    if (annihilated) {
      traces.visible = dots.visible = mesh.visible = t < 1
      if (t === 1) return
    }
    trackSystem.updateTracks(t, hover, picking, camera, eyeDirection, project)
  }

  function hit(x: number, y: number): DetectorHit | null {
    if (portal && Math.hypot(x - center.x, y - center.y) <= hitRadius) return centerHit
    return trackSystem.pickTrack(x, y)
  }

  function target(selected: DetectorHit | null) {
    if (!selected) return null
    if (selected === centerHit) return { x: center.x, y: center.y, r: hitRadius, outlineOnly: true }
    return trackSystem.targetTrack(selected, projectedRadius)
  }

  function draw(renderer: T.WebGLRenderer, collapse = 0) {
    for (const model of markers) {
      if (!model.root.parent?.visible) continue
      model.root.updateWorldMatrix(true, true)
      model.animate(camera, performance.now() * 0.001)
    }
    if (portal) portal.draw(renderer, scene, camera, 0, collapse)
    else renderer.render(scene, camera)
  }

  function dispose() {
    portal?.dispose()
    scene.traverse((o) => {
      if (o instanceof T.Mesh || o instanceof T.Line || o instanceof T.Points) o.geometry.dispose()
      if ('material' in o && o.material instanceof T.Material) o.material.dispose()
      if (o instanceof T.InstancedMesh) o.dispose()
    })
    scene.clear()
  }

  return { scene, camera, update, draw, lens: portal?.draw, animated, hit, target, dispose, resolve }
}

