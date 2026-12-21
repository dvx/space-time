export const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))

// Absorb trailing trackpad momentum when the camera returns to the chamber.
export class Wheel {
  private until = 0
  clear() {
    this.until = 0
  }
  hold() {
    this.until = performance.now() + 165
  }
  zoom(now: number, dy: number) {
    if (now < this.until) {
      this.until = now + 165
      return 0
    }
    return clamp(-dy / 510, -0.215, 0.215)
  }
}
