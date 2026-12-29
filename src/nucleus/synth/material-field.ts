import * as T from 'three'
import { materialShape, type Material } from '../boom/boom'
import { createModelView, placeModel } from './model-view'
import type { WorkbenchTextures } from './workbench'

export const synthRadius = (w: number, h: number) => Math.min(h * 0.151, w * 0.113)
export const forkCloudScale = 0.78

// The outer model belongs to BOOM. Only its empty region accepts Synth edits.
export function materialField(scene: T.Scene, fx: WorkbenchTextures, material: Material) {
  const { key, wildcardPath } = materialShape(material.fork)
  const frame = createModelView(scene, fx, key, wildcardPath)
  const cloud = frame.model.region(wildcardPath)!
  const orbit = frame.model.region('')!
  const center = new T.Vector3()
  const field = { x: 0, y: 0, radius: 0 }

  function draw(
    eye: T.Camera,
    w: number,
    h: number,
    size: number,
    depth: number,
    t: number,
    empty: boolean,
    reveal: number,
  ) {
    frame.model.root.visible = reveal > 0
    if (!reveal) return
    size *= reveal
    const radius = material.fork ? (size * 1.25 * frame.model.radius) / orbit.r : size
    cloud.g.visible = empty
    placeModel(frame, eye, w, h, w / 2, h * 0.391, radius, depth, t)
    // Match the visible region even if the fixed half contains a larger structure.
    cloud.g.getWorldPosition(center).applyMatrix4(eye.matrixWorldInverse)
    const distance = -center.z
    center.applyMatrix4(eye.projectionMatrix)
    field.x = ((1 + center.x) * w) / 2
    field.y = ((1 - center.y) * h) / 2
    field.radius = size * (material.fork ? forkCloudScale : 1)
    const drawnRadius =
      (cloud.r *
        cloud.g.parent!.matrixWorld.getMaxScaleOnAxis() *
        h *
        eye.projectionMatrix.elements[5]) /
      (2 * distance)
    cloud.g.scale.setScalar(field.radius / drawnRadius)
    cloud.g.updateMatrixWorld(true)
    return field
  }

  function accepts(x: number, y: number) {
    return Math.hypot(x - field.x, y - field.y) <= field.radius
  }
  function contains(x: number, y: number) {
    return Math.hypot(x - frame.x, y - frame.y) <= frame.r + 15
  }
  return { draw, accepts, contains, dispose: frame.model.dispose }
}
