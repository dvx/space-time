import { EdgesGeometry, Euler, Matrix4, SphereGeometry, Vector3 } from 'three'

const radius = 268
const frame = 640
const tau = 2 * Math.PI
const tilt = new Matrix4().makeRotationFromEuler(new Euler(0.32, 0, -0.24, 'ZXY'))

export function createPlanet(host: HTMLElement) {
  const canvas = document.createElement('canvas')
  canvas.className = 'map-planet'
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.cssText = 'position:absolute;inset:29%;width:42%;height:42%;pointer-events:none'
  canvas.width = canvas.height = frame * 2
  const ctx = canvas.getContext('2d')!
  ctx.setTransform(2, 0, 0, 2, frame, frame)
  host.append(canvas)

  // Cull the far hemisphere to keep the graticule visible behind the wiring.
  const sphere = new SphereGeometry(radius, 48, 24)
  const grid = new EdgesGeometry(sphere, 0.5)
  const lines = grid.getAttribute('position')
  const attitude = new Matrix4()
  const a = new Vector3()
  const b = new Vector3()
  const sun = ctx.createLinearGradient(-154, -212, 154, 212)
  sun.addColorStop(0, '#ffd297')
  sun.addColorStop(0.18, '#ff7d30')
  sun.addColorStop(0.6, '#cf410f')
  sun.addColorStop(1, '#943219')
  const disc = new Path2D()
  disc.arc(0, 0, radius, 0, tau)
  const start = performance.now()
  let last = -Infinity
  let request = 0
  function draw(now: number) {
    request = requestAnimationFrame(draw)
    if (now - last < 1000 / 25) return
    last = now
    const spin = (now - start) * 0.000014
    attitude.makeRotationY(spin).premultiply(tilt)
    ctx.clearRect(-frame / 2, -frame / 2, frame, frame)
    ctx.beginPath()
    for (let i = 0; i < lines.count; i += 2) {
      a.fromBufferAttribute(lines, i).applyMatrix4(attitude)
      b.fromBufferAttribute(lines, i + 1).applyMatrix4(attitude)
      if (a.z + b.z < 0) continue
      ctx.moveTo(a.x, -a.y)
      ctx.lineTo(b.x, -b.y)
    }
    ctx.strokeStyle = sun
    ctx.globalAlpha = 0.57
    ctx.lineWidth = 0.72
    ctx.stroke()
    ctx.globalAlpha = 1
    ctx.lineWidth = 1.4
    ctx.stroke(disc)
  }
  draw(start)
  return () => {
    cancelAnimationFrame(request)
    sphere.dispose()
    grid.dispose()
    canvas.remove()
  }
}
