import * as T from 'three'
import { makeModel, type ParticleModel } from '@render/nucleus'
import type { WorkbenchTextures } from './workbench'

export type Point = { x: number; y: number }
export interface PlacedModel extends Point {
  model: ParticleModel
  f: string
  r: number
  start: number
  before: ReturnType<ParticleModel['positions']>
}
export function particleFit(model: ParticleModel) {
  return model.compound ? 0.425 : 0.365
}

export function createModelView(
  scene: T.Scene,
  fx: WorkbenchTextures,
  f: string,
  wildcardPath?: string,
): PlacedModel {
  const model = makeModel(f, fx, wildcardPath)
  if (f === '~')
    model.root.traverse((o) => {
      if (o instanceof T.Points && o.material instanceof T.PointsMaterial)
        o.material.color.setScalar(5.5)
    })
  model.open(1)
  scene.add(model.root)
  return { f, model, x: 0, y: 0, r: 0, start: 0, before: null }
}
export function placeModel(
  item: PlacedModel,
  eye: T.Camera,
  w: number,
  h: number,
  x: number,
  y: number,
  r: number,
  depth: number,
  t: number,
) {
  const { model } = item,
    root = model.root
  const unit = (2 * depth) / (h * eye.projectionMatrix.elements[5])
  root.scale.setScalar((r * unit) / model.radius)
  root.position
    .set((x - w * 0.5) * unit, (h * 0.5 - y) * unit, -depth)
    .applyMatrix4(eye.matrixWorld)
  root.quaternion.copy(eye.quaternion)
  root.updateMatrixWorld(true)
  model.animate(eye, t)
  Object.assign(item, { x, y, r })
}
