export const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))

// The drawer and detector both step through a list. Treat a wheel notch as
// one step and accumulate small trackpad movements within a gesture.
export class Wheel {
  private until = 0
  private last = 0
  private roll = 0

  clear() {
    this.until = 0
    this.roll = 0
  }

  hold() {
    this.roll = 0
    this.until = performance.now() + 165
  }

  step(e: WheelEvent): -1 | 0 | 1 {
    const now = performance.now()
    if (now < this.until) {
      // Suppress momentum carried across a dialog or a change of view.
      this.hold()
      return 0
    }
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
    if (now - this.last > 125 || this.roll * delta < 0) this.roll = 0
    this.last = now
    const threshold = 48
    this.roll += e.deltaMode === WheelEvent.DOM_DELTA_PIXEL ? delta : delta * threshold
    if (Math.abs(this.roll) < threshold) return 0
    const direction = this.roll < 0 ? -1 : 1
    this.roll = 0
    return direction
  }
}
