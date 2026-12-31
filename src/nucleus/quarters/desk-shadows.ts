import * as T from 'three'
import stripShadows from './strip-shadows.glsl?raw'

interface DeskCylinder {
  object: T.Group
  foot?: number
  radius: number
  height: number
}

// RectAreaLight has no shadow map. Clip each strip before Three evaluates
// its contribution and soften the contact around each object's foot.
export function propShadows(panels: T.MeshStandardMaterial[], props: DeskCylinder[]) {
  const cylinders = props.map(() => new T.Vector4())
  const feet = new Float32Array(props.length)
  const transforms = props.map(() => new T.Matrix4())
  const shade: T.Material['onBeforeCompile'] = (shader) => {
    shader.uniforms.deskCylinders = { value: cylinders }
    shader.uniforms.deskFeet = { value: feet }
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <lights_pars_begin>', '#include <lights_pars_begin>\n' + stripShadows)
      .replace(
        '#include <lights_fragment_begin>',
        T.ShaderChunk.lights_fragment_begin.replace(
          'rectAreaLight = rectAreaLights[ i ];',
          'rectAreaLight = visibleStrip(rectAreaLights[ i ], geometryPosition);',
        ),
      )
      .replace(
        '#include <opaque_fragment>',
        'outgoingLight *= deskContact(geometryPosition);\n#include <opaque_fragment>',
      )
  }
  for (const panel of panels) {
    panel.defines.DESK_CYLINDERS = props.length
    panel.onBeforeCompile = shade
  }

  // The props are direct children of the desk. Only changes to their pose
  // or visibility require a fresh window shadow map.
  function update() {
    let changed = false
    for (let i = 0; i < props.length; i++) {
      const { object, radius, foot = radius, height } = props[i]
      const { position, scale } = object
      const visible = object.visible && object.parent !== null && scale.x > 0
      const wasVisible = feet[i] > 0
      if (!visible && !wasVisible) continue
      object.updateMatrix()
      if (visible === wasVisible && transforms[i].equals(object.matrix)) continue
      transforms[i].copy(object.matrix)
      cylinders[i].set(position.x, position.z, visible ? radius * scale.x : 0, height * scale.y)
      feet[i] = visible ? foot * scale.x : 0
      changed = true
    }
    return changed
  }
  update()
  return update
}

// The flat items share one static contact map.
export function deskShadows(book: T.Group, sheets: number[][], pad: T.Group) {
  const canvas = document.createElement('canvas')
  canvas.width = 1536
  canvas.height = 512
  const ink = canvas.getContext('2d')!
  ink.translate(canvas.width / 2, canvas.height / 2)
  ink.scale(1000, 1000)
  ink.translate(0, -0.303)
  ink.filter = 'blur(3px)'
  ink.fillStyle = '#0006'
  for (const [x, z, angle] of sheets) {
    ink.save()
    ink.translate(x, z)
    ink.rotate(-angle)
    ink.fillRect(-0.1585, -0.112, 0.317, 0.224)
    ink.restore()
  }
  ink.filter = 'blur(6px)'
  ink.fillStyle = '#000c'
  ink.save()
  ink.translate(pad.position.x, pad.position.z)
  ink.rotate(-pad.rotation.y)
  ink.fillRect(-0.11, -0.072, 0.22, 0.144)
  ink.restore()
  ink.fillStyle = '#0008'
  ink.translate(book.position.x, book.position.z)
  ink.rotate(-book.rotation.y)
  ink.fillRect(-0.151, -0.107, 0.302, 0.214)
  const map = new T.CanvasTexture(canvas)
  const shade = new T.Mesh(
    new T.PlaneGeometry(canvas.width / 1000, canvas.height / 1000),
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
    }),
  )
  shade.position.set(0, 0.0002, 0.303)
  shade.rotation.x = -Math.PI / 2
  shade.layers.enable(1)
  return shade
}
