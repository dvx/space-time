import { BufferGeometry, Vector3 } from 'three'

interface RayParameters {
  sourceOffset: Vector3
  destOffset: Vector3
  maxIterations: number
  maxSubrayRecursion: number
  ramification: number
  subrayPeriod?: number
  subrayDutyCycle?: number
  straightness: number
  roughness: number
  timeScale: number
  radius0: number
  radius1: number
  minRadius: number
}

export class LightningStrike extends BufferGeometry {
  constructor(parameters: RayParameters)
  rayParameters: RayParameters
  currentVertex: number
  update(time: number): void
}
