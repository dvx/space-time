import * as T from 'three'
import type { Textures } from '@render/orbits'
import { makeModel, formula } from '@render/nucleus'
import { phaseMaterial } from '@render/phase'
import { top } from '@logic/formula'
import { particleName } from '@game/particle-names'

function category(key: string) {
  const body = key.replace(/~+$/, '')
  const shells = key.length - body.length
  if (shells === 1) return '反転'
  if (shells > 1) return shells === 2 ? '二重反転' : '多重反転'
  if (body.length === 1) return '単粒子'
  const categories: Record<string, string> = { '&': '結合', '|': '重ね合わせ', '>': '共鳴' }
  return categories[top(body) ?? ''] ?? ''
}
function labelRow(b: HTMLButtonElement, key: string, virtual: boolean, made: boolean) {
  const name = particleName(key)
  const title = document.createElement('span')
  title.className = 'eu-check-label'
  title.textContent = name
  const jp = document.createElement('span')
  jp.className = 'eu-check-jp'
  jp.lang = 'ja'
  jp.textContent = category(key)
  if (virtual) {
    const state = document.createElement('small')
    state.textContent = made ? 'Virtual product' : 'Virtual'
    title.append(state)
  }
  b.classList.add('eu-check-row')
  b.append(title, jp)
  b.setAttribute(
    'aria-label',
    'Inspect ' + (virtual ? 'virtual ' : '') + name + ' · ' + formula(key),
  )
}

// Render each icon once from its actual nuclear model, including negation.
export function makePalette(
  fx: Textures,
  bind: (button: HTMLButtonElement, key: string, target: boolean) => void,
) {
  const thumbnails = new Map<string, string>(),
    scene = new T.Scene()
  const camera = new T.PerspectiveCamera(48, 1, 0.001, 10)
  camera.layers.set(1)
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: false })
  renderer.setSize(196, 196, false)
  function image(key: string) {
    const tag = key
    const stored = thumbnails.get(tag)
    if (stored) return stored
    const model = makeModel(key, fx)
    const scale = 0.1 / model.radius
    model.open(1)
    model.root.scale.setScalar(scale)
    scene.add(model.root)
    const fit = key.length === 1 ? 0.365 : 0.389
    camera.position.set(
      model.offset.x * scale,
      model.offset.y * scale,
      (0.05 * camera.projectionMatrix.elements[5]) / fit,
    )
    camera.updateMatrixWorld()
    model.root.updateMatrixWorld()
    model.animate(camera, 1)
    renderer.render(scene, camera)
    const result = renderer.domElement.toDataURL()
    thumbnails.set(tag, result)
    model.dispose()
    return result
  }
  // A single shared WebGL pass shades only the onscreen virtual tiles. Each
  // source texture is a still of the same 3D model used by the chamber.
  const icons = new T.Scene(),
    view = new T.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0, 2)
  view.position.z = 1
  const cache = new Map<
      string,
      { sprite: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>; img: HTMLImageElement }
    >(),
    square = new T.PlaneGeometry(2, 2)
  let lastDraw = 0
  function animate(now: number) {
    if (now - lastDraw < 35) return
    lastDraw = now
    const visible = document.querySelector('dialog[open]') || document.getElementById('palette')
    if (!visible) return
    const bounds = visible.getBoundingClientRect()
    for (const tile of visible.querySelectorAll<HTMLCanvasElement>('canvas[data-virtual]')) {
      const r = tile.getBoundingClientRect()
      if (!r.width || r.bottom < bounds.top || r.top > bounds.bottom) continue
      const cached = cache.get(tile.dataset.virtual!)
      if (!cached?.img.complete) continue
      const { sprite } = cached
      icons.add(sprite)
      renderer.render(icons, view)
      icons.remove(sprite)
      tile.getContext('2d')?.drawImage(renderer.domElement, 0, 0, tile.width, tile.height)
    }
  }
  function liveImage(key: string) {
    const node = document.createElement('canvas')
    node.width = node.height = 112
    node.dataset.virtual = key
    if (!cache.has(key)) {
      const img = new Image(),
        map = new T.Texture(img)
      img.onload = () => {
        map.needsUpdate = true
      }
      img.src = image(key)
      map.colorSpace = T.SRGBColorSpace
      const sprite = new T.Mesh(square, phaseMaterial(map, true))
      sprite.frustumCulled = false
      cache.set(key, { img, sprite })
    }
    const { img } = cache.get(key)!
    if (img.complete) node.getContext('2d')?.drawImage(img, 0, 0, 112, 112)
    return node
  }
  function tile(key: string, target = false, made = false, virtual = false) {
    const b = document.createElement('button')
    const live = virtual && !matchMedia('(prefers-reduced-motion: reduce)').matches
    const img = live ? liveImage(key) : new Image()
    b.type = 'button'
    b.className = 'tile' + (made ? ' made' : '') + (virtual ? ' virtual' : '')
    if (target) b.setAttribute('aria-label', 'Target ' + particleName(key) + ' · ' + formula(key))
    b.dataset.key = (virtual ? '?' : '') + key
    if (img instanceof HTMLImageElement) {
      img.src = image(key)
      img.alt = ''
    }
    img.draggable = false
    b.append(img)
    if (!target) labelRow(b, key, virtual, made)
    bind(b, b.dataset.key, target)
    return b
  }
  return { tile, image, animate }
}
