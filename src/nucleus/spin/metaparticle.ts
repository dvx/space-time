import * as T from 'three'

// The placeholder is separate from particle models and formula keys.
export function metaparticle(color = 0x9ddfef) {
  const root = new T.Group()
  const side = 2 / Math.sqrt(3)
  const shape = new T.BoxGeometry(side, side, side)
  const edges = new T.EdgesGeometry(shape)
  // Shade the faces without adding any lights to the surrounding field.
  const { normal } = shape.attributes
  const tint = new T.BufferAttribute(new Float32Array(normal.count * 3), 3)
  for (let i = 0; i < normal.count; i++) {
    const light = 0.46 + normal.getY(i) * 0.36 + normal.getZ(i) * 0.2 - normal.getX(i) * 0.22
    tint.setXYZ(i, light, light, light)
  }
  shape.setAttribute('color', tint)
  const face = new T.MeshBasicMaterial({
    color,
    vertexColors: true,
    transparent: true,
    opacity: 0.31,
    depthWrite: false,
  })
  const line = new T.LineBasicMaterial({
    color,
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
  })
  const box = new T.Mesh(shape, face)
  box.add(new T.LineSegments(edges, line))
  root.add(box)
  function animate(t: number) {
    box.rotation.set(0.38 + 0.04 * Math.sin(t * 0.5), -0.6 + 0.15 * Math.sin(t * 0.35), 0)
  }
  animate(0)
  function dispose() {
    root.removeFromParent()
    shape.dispose()
    edges.dispose()
    face.dispose()
    line.dispose()
  }
  return { root, animate, dispose }
}
