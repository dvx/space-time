import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { HorizontalBlurShader } from 'three/addons/shaders/HorizontalBlurShader.js'
import { VerticalBlurShader } from 'three/addons/shaders/VerticalBlurShader.js'
import { glassDepth, windowBay } from './window'
import { writingDesk } from './writing-desk'
import { enclosure } from './cabin'
import { createOverview } from './overview'

interface RoomFrame {
  time: number
  dt: number
  cursor: T.Vector2
  pointer: T.Vector2 | undefined
  roll: number
  shake: number
  flash: number
}

// All panes share a plane, so a single soft reflection covers the
// whole bay. Layer 1 sees the room and excludes the window itself.
function windowGlass(geometry: T.BufferGeometry, marks: T.Texture) {
  const pane = new Reflector(geometry, {
    textureWidth: 640,
    textureHeight: 360,
    multisample: 0,
    shader: {
      name: 'Quarters glass',
      uniforms: {
        textureMatrix: { value: null },
        tDiffuse: { value: null },
        color: { value: null },
        marks: { value: null },
      },
      vertexShader: `
        uniform mat4 textureMatrix;
        varying vec4 reflection;
        varying vec2 pane;
        void main() {
          reflection = textureMatrix * vec4(position, 1.0);
          pane = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform sampler2D marks;
        varying vec4 reflection;
        varying vec2 pane;
        void main() {
          vec3 desk = texture2DProj(tDiffuse, reflection).rgb;
          float wear = texture2D(marks, mat2(0.83, -0.55, 0.55, 0.83) * pane + 0.16).r;
          float haze = smoothstep(0.24, 0.64, length(pane - vec2(0.0, 0.38)));
          vec3 tint = vec3(0.005, 0.009, 0.016) * (1.0 + haze * (0.7 + 5.0 * wear));
          gl_FragColor = vec4(desk + 0.5 * tint, 0.17 + 0.02 * haze);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    },
  })
  pane.position.z = glassDepth
  pane.camera.layers.set(1)
  const surface = pane.material as T.ShaderMaterial
  surface.uniforms.marks.value = marks
  surface.transparent = true
  surface.depthWrite = false

  // Filter the cabin capture before the glass adds its tint and surface marks.
  const image = pane.getRenderTarget()
  const scratch = new T.WebGLRenderTarget(image.width, image.height, {
    type: image.texture.type,
    depthBuffer: false,
  })
  const horizontal = new ShaderPass(HorizontalBlurShader)
  const vertical = new ShaderPass(VerticalBlurShader)
  const blurStep = 0.75
  horizontal.uniforms.h.value = blurStep / image.width
  vertical.uniforms.v.value = blurStep / image.height
  for (const pass of [horizontal, vertical]) {
    pass.material.depthTest = false
    pass.material.depthWrite = false
  }
  const capture = pane.onBeforeRender
  pane.onBeforeRender = function (renderer, ...args) {
    capture.call(this, renderer, ...args)
    const previous = renderer.getRenderTarget()
    try {
      horizontal.render(renderer, scratch, image, 0, false)
      vertical.render(renderer, image, scratch, 0, false)
    } finally {
      renderer.setRenderTarget(previous)
    }
  }
  function dispose() {
    horizontal.dispose()
    vertical.dispose()
    scratch.dispose()
    pane.dispose()
  }
  return { glass: pane, dispose }
}

export function createInterior(manager: T.LoadingManager, renderer: T.WebGLRenderer) {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(48, 16 / 9, 0.05, 8)
  const hull = new T.Group()
  scene.add(hull)

  const loader = new T.TextureLoader(manager).setPath('/assets/quarters/')
  function metal(name: string, metalness: number, roughness: number, bump: number) {
    const map = loader.load(name + '_1K-JPG_Color.jpg')
    map.colorSpace = T.SRGBColorSpace
    const normalMap = loader.load(name + '_1K-JPG_NormalGL.jpg')
    const roughnessMap = loader.load(name + '_1K-JPG_Roughness.jpg')
    for (const channel of [map, normalMap, roughnessMap]) {
      channel.wrapS = channel.wrapT = T.RepeatWrapping
      channel.anisotropy = 4
    }
    return new T.MeshStandardMaterial({
      map,
      normalMap,
      roughnessMap,
      metalness,
      roughness,
      normalScale: new T.Vector2(bump, bump),
    })
  }
  const plate = metal('Metal029', 0.22, 1.32, 0.011)
  plate.color.setRGB(2.1, 2.28, 2.7)
  const flange = plate.clone()
  flange.color.setRGB(5.8, 6, 6.8)
  flange.roughnessMap = null
  flange.roughness = 0.53
  const aluminum = metal('Metal050B', 0.83, 2.9, 0.25)
  aluminum.color.setHex(0xb5b9bc)
  const grain = loader.load('dark_wood_diff_1k.jpg')
  grain.colorSpace = T.SRGBColorSpace
  grain.wrapS = grain.wrapT = T.RepeatWrapping
  grain.anisotropy = 4
  grain.rotation = Math.PI / 2
  enclosure(hull, plate, grain)
  const { panes, flareVisibility } = windowBay(hull, plate, aluminum, camera)
  const marks = loader.load('Smear005_1K-JPG_Opacity.jpg')
  marks.wrapS = marks.wrapT = T.RepeatWrapping
  const { glass, dispose: disposeGlass } = windowGlass(panes, marks)
  scene.add(glass)
  const overview = createOverview()
  scene.add(overview.panel, overview.light)
  hull.traverse((part) => {
    if (part instanceof T.Mesh && !part.material.transparent)
      part.castShadow = part.receiveShadow = true
  })

  // Camera motion leaves the shadow map valid. Refresh when props load or move.
  const sun = new T.DirectionalLight(0xc5e1ff, 1.05)
  sun.position.set(2.7, 3.4, -3.2)
  sun.target.position.set(0, 0.14, 0.26)
  sun.castShadow = true
  sun.shadow.camera = new T.OrthographicCamera(-1.25, 1.25, 0.9, -0.9, 2, 8)
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.00015
  sun.shadow.normalBias = 0.00085
  sun.shadow.autoUpdate = false
  sun.shadow.needsUpdate = true
  const bounce = new T.HemisphereLight(0xbeadff, 0xb18c6b, 0.145)
  const skylight = new T.PointLight(0x699fff, 0.085, 2.4)
  skylight.position.set(-0.58, 0.49, 0.54)
  const cabin = new T.PointLight(0xffae73, 0.085, 1.7)
  cabin.position.set(0.45, 0.39, 0.47)
  const wash = new T.PointLight(0x85c8ff, 0.15, 1.45)
  wash.position.set(-0.365, 0.48, -0.48)
  const pulse = new T.PointLight(0xd4eaff, 0, 2)
  pulse.position.set(-0.19, 0.32, glassDepth)
  for (const light of [sun, bounce, skylight, cabin, wash, pulse]) {
    light.layers.enable(1)
    scene.add(light)
  }
  scene.add(sun.target)
  const desk = writingDesk(renderer, manager, flange, aluminum, grain, () => {
    sun.shadow.needsUpdate = true
  })
  scene.add(desk.group)

  // Both the lighting probe and the window render into linear targets. Use
  // the glass buffer for compilation so neither pass gets the screen shaders.
  function compileOffscreen(view: T.Camera) {
    const previous = renderer.getRenderTarget()
    try {
      renderer.setRenderTarget(glass.getRenderTarget())
      return renderer.compileAsync(scene, view)
    } finally {
      renderer.setRenderTarget(previous)
    }
  }

  function compileReflection() {
    return compileOffscreen(glass.camera)
  }

  // Capture the lit cabin once from the desk. Three filters this probe
  // for rough and polished surfaces. Direct light and glass stay live.
  let probe: T.WebGLRenderTarget
  async function bakeLighting() {
    await compileOffscreen(camera)
    const generator = new T.PMREMGenerator(renderer)
    glass.visible = false
    scene.background = new T.Color(0x0a1223)
    probe = generator.fromScene(scene, 0.02, 0.02, 6, {
      size: 128,
      position: new T.Vector3(0, 0.33, 0.38),
    })
    scene.background = null
    glass.visible = true
    scene.environment = probe.texture
    generator.dispose()
  }

  const ray = new T.Raycaster()
  function update({ time, dt, cursor, pointer, roll, shake, flash }: RoomFrame) {
    camera.position.set(
      0.13 + 0.041 * cursor.x + 0.0025 * shake,
      0.34 + 0.019 * cursor.y + 0.004 * shake + 0.0004 * Math.sin(1.25 * time),
      1.18,
    )
    camera.lookAt(0.005, 0.102, 0)
    camera.rotateZ(roll)
    camera.updateMatrixWorld()
    if (pointer) ray.setFromCamera(pointer, camera)
    desk.update(pointer && ray, time, dt)
    overview.update(time)
    pulse.intensity = flash * 0.78
    bounce.intensity = 0.145 + flash * 0.07
  }

  function dispose() {
    desk.dispose()
    probe.dispose()
    overview.dispose()
    sun.shadow.dispose()
    marks.dispose()
    disposeGlass()
    panes.dispose()
    const materials = new Set<T.Material>()
    const meshes = new Set<T.BufferGeometry>()
    scene.traverse((part) => {
      if (!(part instanceof T.Mesh) || part === glass) return
      if (part instanceof T.InstancedMesh) part.dispose()
      meshes.add(part.geometry)
      materials.add(part.material)
    })
    meshes.forEach((mesh) => mesh.dispose())
    const maps = new Set<T.Texture>()
    for (const material of materials) {
      for (const value of Object.values(material)) {
        if (value instanceof T.Texture) maps.add(value)
      }
      material.dispose()
    }
    maps.forEach((map) => map.dispose())
  }

  return { scene, camera, flareVisibility, bakeLighting, compileReflection, update, dispose }
}
