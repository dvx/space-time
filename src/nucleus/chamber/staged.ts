import * as T from 'three'
import type { Formula } from '@logic/formula'
import { makeModel } from '@render/nucleus'
import { phase } from '@render/phase'
import type { Textures } from '@render/orbits'

export function stagedParticle(key: Formula, fx: Textures, virtual = false) {
  const ball = new T.Group()
  const model = makeModel(key, fx)
  model.open(1)
  // The actor sets the outer radius and moves to layer 1 during inspection.
  model.root.scale.setScalar(1 / model.radius)
  model.root.traverse((node) => node.layers.set(0))
  if (virtual) phase(model.root)
  ball.add(model.root)

  ball.userData.highlight = (on: boolean) => {
    model.illuminate(on ? { g: model.root } : null)
    model.root.scale.setScalar((on ? 1.22 : 1) / model.radius)
  }
  ball.userData.animate = (eye: T.PerspectiveCamera, timeSeconds: number) => {
    if (!ball.visible) return
    // Plasma point sizes depend on the current rail and camera transforms.
    ball.updateWorldMatrix(true, true)
    model.animate(eye, timeSeconds)
  }
  ball.userData.dispose = () => {
    ball.removeFromParent()
    model.dispose()
  }
  return ball
}
