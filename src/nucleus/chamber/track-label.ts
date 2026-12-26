import * as T from 'three'
import { wrap } from '@game/reactions'
import { pos } from '@render/orbits'
import { bend, type Frame } from '../scopes'

// Follow the near arc, staying between the fork and its return.
function bearing(frame: Frame, az: number) {
  const desired = az + 0.17
  if (frame.parent === null) return desired
  const start = frame.start + bend
  const end = frame.end === null ? Math.max(frame.start + 140, frame.head) + 80 : frame.end - bend
  const mid = T.MathUtils.degToRad((start + end) / 2)
  const reach = T.MathUtils.degToRad(Math.max(0, (end - start) / 2 - 1))
  return mid + T.MathUtils.clamp(wrap(desired - mid), -reach, reach)
}

export function trackLabel(id: string) {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  const font = '64px Share, monospace'
  ctx.font = font
  canvas.width = Math.max(240, Math.ceil(ctx.measureText(id).width + 48))
  canvas.height = 88
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = font
  ctx.shadowColor = '#000'
  ctx.shadowBlur = 10
  ctx.fillStyle = '#fff'
  ctx.fillText(id, canvas.width / 2, canvas.height / 2)
  const map = new T.CanvasTexture(canvas)
  const material = new T.SpriteMaterial({ map, depthWrite: false, toneMapped: false })
  const sprite = new T.Sprite(material)
  const center = new T.Vector3()
  let halfWidth = 0,
    halfHeight = 0
  function place(
    camera: T.PerspectiveCamera,
    frame: Frame,
    az: number,
    height: number,
    dr: number,
    gap: number,
    color: string,
    highlighted: boolean,
    available: boolean,
  ) {
    pos(bearing(frame, az), height, sprite.position, 0.15, dr)
    const depth = -center.copy(sprite.position).applyMatrix4(camera.matrixWorldInverse).z
    const fade = 1 - T.MathUtils.smoothstep(depth, 2, 2.45)
    sprite.visible = fade > 0
    if (!sprite.visible) return
    material.color.set(highlighted ? '#e8fcff' : color)
    material.opacity = fade * (highlighted || available ? 1 : 0.74)
    const unit = (2 * depth) / (innerHeight * camera.projectionMatrix.elements[5])
    const scale = Math.min(unit / 4, (gap / canvas.height) * 0.74)
    sprite.scale.set(canvas.width * scale, canvas.height * scale, 1)
    sprite.position.y += sprite.scale.y * 0.62
    center.copy(sprite.position).project(camera)
    center.x = ((center.x + 1) * innerWidth) / 2
    center.y = ((1 - center.y) * innerHeight) / 2
    halfWidth = sprite.scale.x / (2 * unit)
    halfHeight = sprite.scale.y / (2 * unit)
  }
  function hit(x: number, y: number) {
    return (
      sprite.visible && Math.abs(x - center.x) <= halfWidth && Math.abs(y - center.y) <= halfHeight
    )
  }
  function dispose() {
    sprite.removeFromParent()
    material.dispose()
    map.dispose()
  }
  return { sprite, place, hit, dispose }
}
