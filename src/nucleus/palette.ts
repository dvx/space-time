import * as T from 'three'
import type { Textures } from '@render/orbits'
import { makeModel, formula, type ParticleModel } from '@render/nucleus'
import { phaseMaterial } from '@render/phase'
import { identity } from '@game/reactions'
import { parts, top } from '@logic/formula'
import { particleName } from '@game/particle-names'
import { metaparticle } from './spin/metaparticle'
import type { Change, Experiment } from './scopes'
import { experimentId, trackColor, trackRows } from './tracks'
import { element } from './dom'
import './palette.css'

// The same placeholder has the same colour throughout a law.
const placeholders: Record<string, number> = { X: 0x9ddfef, Y: 0xffbb78, Z: 0xdb9eff }
type Cube = ReturnType<typeof metaparticle>
export function markPlaceholders(model: ParticleModel, key: string, cubes: Cube[], path = '') {
  if (key in placeholders) {
    const atom = model.region(path)
    if (!atom) return
    for (const child of atom.g.children) child.visible = false
    const cube = metaparticle(placeholders[key])
    cubes.push(cube)
    const { root } = cube
    root.scale.setScalar(atom.r)
    root.traverse((o) => o.layers.set(1))
    atom.g.add(root)
    return
  }
  parts(key).forEach((child, i) =>
    markPlaceholders(model, child, cubes, path + (key.endsWith('~') ? 's' : i)),
  )
}

function category(key: string) {
  const body = key.replace(/~+$/, '')
  const shells = key.length - body.length
  if (shells === 1) return '反転'
  if (shells > 1) return shells === 2 ? '二重反転' : '多重反転'
  if (body.length === 1) return '単粒子'
  const categories: Record<string, string> = { '&': '結合', '|': '重ね合わせ', '>': '共鳴' }
  return categories[top(body) ?? ''] ?? ''
}
function labelRow(b: HTMLButtonElement, key: string, virtual: boolean) {
  const name = particleName(key)
  const title = document.createElement('span')
  title.className = 'eu-check-label'
  title.textContent = name
  const jp = document.createElement('span')
  jp.className = 'eu-check-jp'
  jp.lang = 'ja'
  jp.textContent = category(key)
  b.classList.add('eu-check-row')
  b.append(title, jp)
  const describe = virtual ? 'Inspect virtual ' : 'Inspect '
  b.setAttribute('aria-label', describe + name + ' · ' + formula(key))
}

const size = 196
const batch = 6

export function makePalette(
  fx: Textures,
  bind: (button: HTMLButtonElement, key: string, target: boolean) => void,
) {
  // One strip of WebGL viewports feeds the visible 2D controls.
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(48, 1, 0.001, 10)
  camera.layers.set(1)
  const renderer = new T.WebGLRenderer({ antialias: true })
  renderer.setSize(size * batch, size, false)
  renderer.setScissorTest(true)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  // Reuse one offscreen viewport to phase the entire virtual particle.
  const signal = new T.WebGLRenderTarget(size, size, {
    depthBuffer: false,
    colorSpace: T.SRGBColorSpace,
  })
  const filter = new T.Scene()
  const ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
  filter.add(new T.Mesh(new T.PlaneGeometry(2, 2), phaseMaterial(signal.texture, true)))

  const models = new Map<string, ReturnType<typeof create>>()
  function create(key: string) {
    const model = makeModel(key, fx)
    const cubes: Cube[] = []
    const scale = 0.1 / model.radius
    model.open(1)
    if (/[XYZ]/.test(key)) markPlaceholders(model, key, cubes)
    model.root.scale.setScalar(scale)
    const fit = key.length === 1 ? 0.365 : 0.389
    const eye = new T.Vector3(
      model.offset.x * scale,
      model.offset.y * scale,
      (0.05 * camera.projectionMatrix.elements[5]) / fit,
    )
    return { model, cubes, eye }
  }

  function render(id: string, x: number, t: number) {
    const virtual = id.startsWith('?')
    let view = models.get(id)
    if (!view) {
      view = create(virtual ? id.slice(1) : id)
      models.set(id, view)
    }
    const { model, eye, cubes } = view
    camera.position.copy(eye)
    camera.updateMatrixWorld()
    scene.add(model.root)
    for (const cube of cubes) cube.animate(t)
    model.root.updateMatrixWorld()
    model.animate(camera, t)
    renderer.setViewport(x, 0, size, size)
    renderer.setScissor(x, 0, size, size)
    if (virtual && !reduced.matches) {
      renderer.setRenderTarget(signal)
      renderer.render(scene, camera)
      renderer.setRenderTarget(null)
      renderer.render(filter, ortho)
    } else renderer.render(scene, camera)
    scene.remove(model.root)
  }

  const icons = new Map<HTMLCanvasElement, boolean>()
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const canvas = entry.target as HTMLCanvasElement
      if (icons.has(canvas)) icons.set(canvas, entry.isIntersecting)
    }
    if (reduced.matches) draw(0)
  })
  reduced.addEventListener('change', () => draw(0))

  function draw(t: number) {
    if (!icons.size) return
    const dialog = !reduced.matches && document.querySelector('dialog[open]')
    const groups = new Map<string, HTMLCanvasElement[]>()
    for (const [canvas, visible] of icons) {
      if (!canvas.isConnected) {
        observer.unobserve(canvas)
        icons.delete(canvas)
        continue
      }
      const id = canvas.dataset.particle!
      if (!groups.has(id)) groups.set(id, [])
      if (visible && (!dialog || dialog.contains(canvas))) groups.get(id)!.push(canvas)
    }
    // Scrolling or covering a control pauses its model. Removal releases it.
    for (const [id, view] of models) {
      if (groups.has(id)) continue
      view.model.dispose()
      models.delete(id)
    }
    // Repeated particles in a diagram share a single render for this frame.
    const jobs = [...groups].filter(([, targets]) => targets.length)
    for (let start = 0; start < jobs.length; start += batch) {
      const row = jobs.slice(start, start + batch)
      row.forEach(([id], i) => render(id, i * size, t))
      row.forEach(([, targets], i) => {
        for (const canvas of targets) {
          canvas
            .getContext('2d')
            ?.drawImage(renderer.domElement, i * size, 0, size, size, 0, 0, size, size)
        }
      })
    }
  }

  let lastDraw = 0
  function animate(now: number) {
    if (now - lastDraw < 1000 / 30) return
    lastDraw = now
    draw(now * 0.001)
  }

  function icon(key: string, virtual = false) {
    const node = document.createElement('canvas')
    node.width = node.height = size
    node.dataset.particle = (virtual ? '?' : '') + key
    node.setAttribute('role', 'img')
    node.setAttribute('aria-label', formula(key))
    icons.set(node, false)
    observer.observe(node)
    return node
  }

  function tile(key: string, target = false, made = false, virtual = false) {
    const b = document.createElement('button')
    b.type = 'button'
    b.className = 'tile' + (made ? ' made' : '')
    if (target) b.setAttribute('aria-label', 'Target ' + particleName(key) + ' · ' + formula(key))
    b.dataset.key = key
    b.append(icon(key, virtual))
    if (!target) labelRow(b, key, virtual)
    bind(b, b.dataset.key, target)
    return b
  }
  function populate(
    strip: HTMLElement,
    proof: Experiment,
    grouped: boolean,
    change: Change | undefined,
    visit: (id: number) => void,
  ) {
    const old = new Map(
      [...strip.querySelectorAll<HTMLButtonElement>(':scope > button[data-sample]')].map((b) => [
        b.dataset.sample!,
        b,
      ]),
    )
    const current = proof.current()
    const inserted = change?.node && identity(change.node)
    const rows: HTMLElement[] = []
    let destination: HTMLElement | undefined
    strip.classList.toggle('byExperiment', grouped)
    for (const frame of grouped ? trackRows(proof.tracks[0]) : [current]) {
      const parent = grouped && frame.parent !== null ? proof.tracks[frame.parent] : undefined
      const available = !grouped || proof.frames.includes(frame)
      if (grouped) {
        const heading = element('button', experimentId(frame.id), 'experimentHeading')
        heading.type = 'button'
        heading.onclick = () => visit(frame.id)
        heading.style.color = trackColor(frame)
        heading.toggleAttribute('data-locked', !available)
        if (frame === current) {
          heading.setAttribute('aria-current', 'true')
          destination ??= heading
        }
        rows.push(heading)
      }
      for (const [id, n] of frame.samples) {
        // A child inherits its parent's objects. Independently obtained
        // copies can share a formula, even after the experiment closes.
        if (parent?.samples.get(id) === n) continue
        const local = frame.id + '/' + id
        const b =
          old.get(local) ?? tile(n.f, false, !['pr', 'ass'].includes(n.rule), n.rule === 'ass')
        const locked = !available || current.samples.get(id) !== n
        b.dataset.sample = local
        b.toggleAttribute('data-locked', locked)
        b.inert = b.disabled = locked
        if (locked) delete b.dataset.key
        else b.dataset.key = id
        b.classList.toggle('new', !locked && id === inserted && !change?.duplicate)
        if (!locked && id === inserted) destination = b
        rows.push(b)
      }
    }
    strip.replaceChildren(...rows)
    if (!grouped && !change?.duplicate) {
      if (!change || change.focused || inserted) strip.scrollTop = strip.scrollHeight
    } else if (!change || change.focused || inserted)
      destination?.scrollIntoView({ block: 'nearest' })
  }
  return { tile, icon, animate, populate }
}
