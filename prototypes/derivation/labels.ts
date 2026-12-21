import * as T from 'three'

// Hit areas and labels use the same camera projection.
export function lettering(group: T.Group, width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width * 2
  canvas.height = height * 2
  const g = canvas.getContext('2d')!
  g.scale(2, 2)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.minFilter = T.LinearFilter
  map.generateMipmaps = false
  const material = new T.MeshBasicMaterial({
    map,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    toneMapped: false,
  })
  const plane = new T.Mesh(new T.PlaneGeometry(1, 1).translate(0.5, -0.5, 0), material)
  plane.layers.set(1)
  plane.renderOrder = 600
  group.add(plane)
  function line(text: string, x: number, y: number, font: string, color: string) {
    g.font = font
    g.fillStyle = color
    g.shadowColor = '#030202'
    g.shadowBlur = 9
    g.fillText(text, x, y)
    g.shadowBlur = 0
    return g.measureText(text).width
  }
  function clear() {
    g.clearRect(0, 0, width, height)
  }
  function update() {
    map.needsUpdate = true
  }
  function place(
    camera: T.PerspectiveCamera,
    x: number,
    y: number,
    w: number,
    h: number,
    d: number,
  ) {
    const k = camera.projectionMatrix.elements
    plane.quaternion.copy(camera.quaternion)
    plane.position
      .set((((2 * x) / w - 1 + k[8]) * d) / k[0], ((1 - (2 * y) / h + k[9]) * d) / k[5], -d)
      .applyQuaternion(camera.quaternion)
      .add(camera.position)
    const unit = (2 * d) / (h * k[5])
    plane.scale.set(width * unit, height * unit, 1)
  }
  return { g, plane, line, clear, update, place }
}
