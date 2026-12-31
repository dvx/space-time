import * as T from 'three'
import { columns, convection, rows } from './convection'

export function coffeeSteam(renderer: T.WebGLRenderer) {
  const air = convection(renderer)
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    uniforms: { field: { value: air.field } },
    vertexShader: `
      varying vec2 plume;
      void main() {
        plume = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: `
      uniform sampler2D field;
      varying vec2 plume;
      void main() {
        float density = texture2D(field, plume).z;
        float fade = smoothstep(.0, .085, plume.y) * (1. - smoothstep(.24, .94, plume.y));
        fade *= 1. - smoothstep(.35, .5, abs(plume.x - .5));
        float strands = length(vec2(dFdx(density), dFdy(density)));
        gl_FragColor = vec4(.78, .87, .96, (.35 * density + 1.15 * strands) * fade);
      }
    `,
  })
  const width = columns * 0.002
  const height = rows * 0.002
  const steam = new T.Mesh(new T.PlaneGeometry(width, height).translate(0, height / 2, 0), material)
  steam.layers.enable(1)
  steam.renderOrder = 3
  const plane = new T.Plane()
  const hit = new T.Vector3()
  let tracking = false
  function update(ray: T.Raycaster | undefined, dt: number) {
    steam.updateWorldMatrix(true, false)
    plane.setComponents(0, 0, 1, 0).applyMatrix4(steam.matrixWorld)
    air.start.copy(air.end)
    if (ray?.ray.intersectPlane(plane, hit)) {
      steam.worldToLocal(hit)
      air.end.set(columns * (0.5 + hit.x / width), (rows * hit.y) / height)
      if (!tracking) air.start.copy(air.end)
      tracking = true
    } else tracking = false
    air.step(dt)
  }
  return { steam, update, dispose: air.dispose }
}
