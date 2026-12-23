import * as T from 'three'
import { assets, pos } from '@render/orbits'
import { focusPass } from '@render/focus'
import { installVessel } from '@render/vessel'
import { menuReactions } from './reactions'

const turn = Math.PI * 2

// The close view passes inside the chamber. Mirror the brackets above and
// below both walls and batch them by material, independent of the camera.
function mountRails(scene: T.Scene) {
  const frame = new T.MeshPhongMaterial({ color: 0x2e3d4c, specular: 0x91b6cc, shininess: 55 })
  const housing = new T.MeshPhongMaterial({ color: 0x0a0e14, specular: 0x79808a })
  const edge = new T.MeshPhongMaterial({ color: 0x768592, specular: 0x95b4bb, shininess: 12 })
  const lamp = new T.MeshBasicMaterial({ color: new T.Color(0x8ddbff).multiplyScalar(0.28) })
  const marker = new T.MeshBasicMaterial({ color: new T.Color(0xff5429).multiplyScalar(0.38) })
  const guide = new T.MeshBasicMaterial({ color: 0x122b36 })
  const groups = new Map<T.Material, T.Matrix4[]>()
  const part = new T.Object3D()
  function ring(
    material: T.Material,
    radius: number,
    y: number,
    width: number,
    height: number,
    depth: number,
    tilt = 0,
    count = 36,
  ) {
    const batch = groups.get(material) ?? []
    groups.set(material, batch)
    part.scale.set(width, height, depth)
    for (let i = 0; i < count; i++) {
      const a = (turn * i) / count
      part.position.set(radius * Math.sin(a), y, radius * Math.cos(a))
      part.rotation.set(tilt, a, 0, 'YXZ')
      part.updateMatrix()
      batch.push(part.matrix.clone())
    }
  }
  for (const side of [-1, 1]) {
    const r = 3.25 + side * 1.24
    ring(frame, r - side * 0.09, 0, 0.092, 0.18, 0.107)
    ring(housing, 3.25, 2.076 * side, 0.196, 0.18, 1.86)
    for (const up of [-1, 1]) {
      ring(frame, r, 0.89 * up, 0.15, 1.91, 0.13)
      ring(housing, r - side * 0.061, 0.95 * up, 0.128, 1.81, 0.068)
      ring(housing, r - side * 0.08, 1.29 * up, 0.16, 0.67, 0.21)
      ring(edge, r - side * 0.19, 1.17 * up, 0.092, 0.23, 0.044)
      ring(housing, r - side * 0.192, 1.17 * up, 0.1, 0.176, 0.045)
      ring(frame, r - side * 0.08, 0.625 * up, 0.101, 0.52, 0.08)
      ring(housing, r - side * 0.135, 0.63 * up, 0.067, 0.44, 0.074)
      ring(lamp, r - side * 0.18, 0.63 * up, 0.022, 0.41, 0.014)
      ring(marker, r - side * 0.12, 0.214 * up, 0.08, 0.027, 0.04)
      ring(edge, r - side * 0.09, 0.32 * up, 0.166, 0.049, 0.155)
      ring(housing, r - side * 0.096, 0.19 * up, 0.085, 0.35, 0.057)
      const tilt = -0.74 * up * side
      ring(housing, r - side * 0.16, 1.75 * up, 0.168, 0.97, 0.25, tilt)
      ring(guide, r - side * 0.32, 1.69 * up, 0.033, 0.76, 0.046, tilt)
      ring(lamp, r - side * 0.324, 1.68 * up, 0.031, 0.43, 0.047, tilt)
      ring(guide, r + side * 0.08, 1.028 * up, side < 0 ? 0.08 : 0.2, 0.042, 0.1, 0, 126)
    }
  }
  const box = new T.BoxGeometry()
  for (const [material, matrices] of groups) {
    const mesh = new T.InstancedMesh(box, material, matrices.length)
    matrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix))
    scene.add(mesh)
  }
  for (let i = 0; i < 3; i++) {
    const light = new T.PointLight(0x3f92ff, 1.5, 6)
    pos(3.24 + (i * turn) / 3, 0.35, light.position)
    scene.add(light)
  }
}

export async function followParticle(canvas: HTMLCanvasElement, menu: HTMLElement) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true })
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(55, 1, 0.002, 32)
  const manager = new T.LoadingManager()
  const ready = new Promise<void>((resolve) => {
    manager.onLoad = () => resolve()
  })
  const fx = assets(() => {}, manager)
  const [vessel] = await Promise.all([installVessel(scene, renderer), ready])
  vessel.setMode('normal', 0, true)
  mountRails(scene)

  const reactions = menuReactions(menu, scene, fx)
  const focus = focusPass(renderer, scene, camera)
  const anchor = new T.Vector3()
  const fill = new T.PointLight(0xb2daff, 0.21, 6)
  scene.add(fill)
  let angle = 1.34

  function draw(seconds: number, delta: number) {
    // Track the center of the beam even when its charges orbit one another.
    angle += delta * reactions.speed
    const approach = (1 - Math.cos((seconds * Math.PI) / 12)) / 2
    const lag = 0.484 - 0.21 * approach
    const distance = 4.09 - 0.54 * approach
    pos(angle, 0, anchor)
    camera.position.set(distance * Math.sin(angle - lag), 0.006, distance * Math.cos(angle - lag))
    camera.lookAt(anchor.x, camera.position.y, anchor.z)
    camera.rotateY(0.245 - 0.35 * approach)
    camera.fov = 55 - 6 * approach
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()

    fill.position.copy(camera.position)
    reactions.draw(camera, angle, anchor, seconds, delta, reduced.matches)
    // A fixed depth keeps the focus pass's offscreen targets allocated.
    focus(0.31)
  }

  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let frame = 0,
    elapsed = 0,
    previous = 0
  function animate(now: number) {
    const delta = previous ? (now - previous) / 1000 : 0
    elapsed += delta
    previous = now
    draw(elapsed, delta)
    if (!reduced.matches) frame = requestAnimationFrame(animate)
  }
  function pause() {
    cancelAnimationFrame(frame)
    previous = 0
  }
  function resume() {
    pause()
    if (document.hidden) return
    const width = canvas.clientWidth,
      height = canvas.clientHeight
    if (!width || !height) return
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    frame = requestAnimationFrame(animate)
  }
  const events = new AbortController()
  const { signal } = events
  reduced.addEventListener('change', resume, { signal })
  document.addEventListener('visibilitychange', resume, { signal })
  window.addEventListener('resize', resume, { signal })
  window.addEventListener('pageshow', resume, { signal })
  window.addEventListener(
    'pagehide',
    (event) => {
      pause()
      if (event.persisted) return
      events.abort()
      reactions.dispose()
      vessel.dispose()
      for (const texture of Object.values(fx)) texture.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
    { signal },
  )
  resume()
}
