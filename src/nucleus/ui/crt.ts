import { MathUtils, Vector3 } from 'three'

// Horizontal deflection produces a bright line before the vertical scan opens.
// The Synth samples this per frame. The station samples it into DOM keyframes.
export const warmupMs = 360
export function tubeDrive(voltage: number, output = new Vector3()) {
  return output.set(
    MathUtils.smoothstep(voltage, 0.09, 0.47),
    MathUtils.smoothstep(voltage, 0.41, 1),
    voltage,
  )
}
