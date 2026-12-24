import * as T from 'three'
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js'
import type { Textures } from '@render/orbits'
import type { ParticleModel } from '@render/nucleus'
import { phaseMaterial } from '@render/phase'
import { identity } from '@game/reactions'
import { parts } from '@logic/formula'
import { particleName } from '@game/particle-names'
import { metaparticle, patternSlots, placeholders } from '../substitution/metaparticle'
import { localSamples, type Change, type Experiment } from '../scopes'
import { experimentId, trackColor, trackRows } from '../chamber/tracks'
import type { TrayItem } from '../synth/carousel'
import type { ConsoleLayout } from '../synth/workbench'
import { createModelView, placeModel } from '../synth/model-view'
import { element } from './dom'
import { tutorialText } from '../tutorial'
import './palette.css'

// Describe the metaparticles in rule diagrams using the same terms as the guide.
function iconLabel(key: string): string {
  if (key === '~') return 'Invert'
  if (!/[XYZ]/.test(key)) return particleName(key)
  if (key in placeholders) return placeholders[key].name
  const [left, right] = parts(key)
  if (key.endsWith('~~')) return iconLabel(key.slice(0, -2)) + ' with two shells'
  if (key.endsWith('~')) return iconLabel(left) + ' with one shell'
  if (key.endsWith('>')) return iconLabel(right) + ' orbiting ' + iconLabel(left)
  const form = key.endsWith('&') ? 'Bond' : 'Superposition'
  return form + ' of ' + iconLabel(left) + ' and ' + iconLabel(right)
}

type Cloud = ReturnType<typeof metaparticle>
export function markPlaceholders(model: ParticleModel, key: string, clouds: Cloud[]) {
  for (const { part } of patternSlots(model, key)) clouds.push(metaparticle(part))
}

const size = 196
const batch = 6

// The live scene converts each mote to sRGB before adding its light. Three
// skips this step for render targets. Converting the sum instead would
// brighten faint halos and change the hue of overlapping motes.
const previewColor: T.Material['onBeforeCompile'] = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <colorspace_fragment>',
    'gl_FragColor = sRGBTransferOETF(gl_FragColor);',
  )
}

export function makePalette(
  fx: Textures,
  bind: (button: HTMLButtonElement, key: string, target: boolean) => void,
) {
  // One strip of WebGL viewports feeds the visible 2D controls.
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(48, 1, 0.001, 10)
  camera.layers.set(1)
  const renderer = new T.WebGLRenderer({ alpha: true })
  renderer.setSize(size * batch, size, false)
  renderer.setScissorTest(true)
  const image = () => new T.WebGLRenderTarget(size, size, { depthBuffer: false })
  const signal = image()
  const phase = new FullScreenQuad(phaseMaterial(signal.texture, true))

  // Finish every preview in the same color space, with premultiplied alpha
  // derived from the light. Empty space between motes stays transparent on
  // the chamber, on the drafting grid and in diagrams.
  const source = { value: null as T.Texture | null }
  const preview = new FullScreenQuad(
    new T.ShaderMaterial({
      uniforms: { source },
      blending: T.NoBlending,
      depthTest: false,
      depthWrite: false,
      vertexShader: `
        varying vec2 coord;
        void main() {
          coord = uv;
          gl_Position = vec4(position.xy, 0., 1.);
        }`,
      fragmentShader: `
        uniform sampler2D source;
        varying vec2 coord;
        void main() {
          float edge = 1. - smoothstep(0.78, 1., length(2. * coord - 1.));
          vec3 light = texture2D(source, coord).rgb * edge;
          gl_FragColor = vec4(light, max(max(light.r, light.g), light.b));
        }`,
    }),
  )

  const models = new Map<string, ReturnType<typeof create>>()
  function create(key: string) {
    const item = createModelView(scene, fx, key)
    const clouds: Cloud[] = []
    if (/[XYZ]/.test(key)) markPlaceholders(item.model, key, clouds)
    const fit = key.length === 1 ? 0.365 : 0.389
    const dust: T.PointsMaterial[] = []
    item.model.root.traverse((o) => {
      if ('material' in o && o.material instanceof T.Material) o.material.onBeforeCompile = previewColor
      if (o instanceof T.Points && o.material instanceof T.PointsMaterial) dust.push(o.material)
    })
    return { item, clouds, fit, dust, frame: image(), updated: -Infinity, gpu: null as T.WebGLRenderer | null }
  }

  function render(id: string, t: number, gpu: T.WebGLRenderer) {
    const virtual = id.startsWith('?')
    let view = models.get(id)
    if (!view) {
      view = create(virtual ? id.slice(1) : id)
      models.set(id, view)
    }
    const { item, fit, frame, clouds, dust } = view
    // Reuse a fixed-resolution image for every occurrence of this preview
    // while the drawer moves independently at the display frame rate.
    if (view.gpu !== gpu || t - view.updated >= 1 / 30) {
      const root = item.model.root
      if (!root.parent) scene.add(root)
      for (const cloud of clouds) cloud.animate(t)
      const depth = (0.05 * camera.projectionMatrix.elements[5]) / fit
      placeModel(item, camera, size, size, size / 2, size / 2, size * fit, depth, t)
      // Three scales points against the full drawing buffer even offscreen.
      for (const mat of dust) mat.size *= size / gpu.domElement.height
      const dest = gpu.getRenderTarget()
      gpu.setRenderTarget(virtual ? signal : frame)
      gpu.render(scene, camera)
      scene.remove(root)
      if (virtual) {
        gpu.setRenderTarget(frame)
        phase.render(gpu)
      }
      gpu.setRenderTarget(dest)
      view.updated = t
      view.gpu = gpu
    }
    source.value = frame.texture
    preview.render(gpu)
  }

  // Keep the moving drawer on the GPU. The chamber and drawer share the
  // same particles and camera, but only static DOM icons need a canvas copy.
  const trayIds = new Set<string>()
  function drawTray(
    gpu: T.WebGLRenderer,
    strip: T.WebGLRenderTarget,
    items: TrayItem[],
    layout: ConsoleLayout,
    now: number,
  ) {
    const { width, bleed, drawer, center, top, unit } = layout
    const span = width + 2 * bleed
    const scale = Math.min(2, 1.75 / unit, gpu.capabilities.maxTextureSize / span)
    strip.setSize(Math.round(span * scale), Math.round(drawer * scale))
    const previous = gpu.getRenderTarget()
    strip.scissorTest = false
    gpu.setRenderTarget(strip)
    const alpha = gpu.getClearAlpha()
    gpu.setClearAlpha(0)
    gpu.clear()
    gpu.setClearAlpha(alpha)
    strip.scissorTest = true
    trayIds.clear()
    for (const { section, f, slot } of items) {
      const id = (section.virtual?.has(f) ? '?' : '') + f
      trayIds.add(id)
      const d = Math.round(
        (section.kind === 'target' ? layout.targetSize : layout.pickSize) * scale,
      )
      const x = Math.round((span / 2 + slot.x) * scale - d / 2)
      const y = Math.round((drawer - (center - top) - slot.y) * scale - d / 2)
      strip.viewport.set(x, y, d, d)
      strip.scissor.copy(strip.viewport)
      if (x >= strip.width || x + d <= 0) continue
      gpu.setRenderTarget(strip)
      render(id, now * 0.001, gpu)
    }
    gpu.setRenderTarget(previous)
  }

  const icons = new Map<HTMLCanvasElement, boolean>()
  const observer = new IntersectionObserver((entries) => {
    let redraw = false
    for (const entry of entries) {
      const canvas = entry.target as HTMLCanvasElement
      if (!icons.has(canvas)) continue
      const visible = entry.isIntersecting
      icons.set(canvas, visible)
      redraw ||= visible
    }
    if (redraw) draw(performance.now() * 0.001)
  })

  function draw(t: number) {
    const dialog = document.querySelector('dialog[open]:not(.dialogue)')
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
      if (groups.has(id) || trayIds.has(id)) continue
      view.item.model.dispose()
      view.frame.dispose()
      models.delete(id)
    }
    // Repeated particles in a diagram share a single render for this frame.
    const jobs = [...groups].filter(([, targets]) => targets.length)
    for (let start = 0; start < jobs.length; start += batch) {
      const row = jobs.slice(start, start + batch)
      row.forEach(([id], i) => {
        renderer.setViewport(i * size, 0, size, size)
        renderer.setScissor(i * size, 0, size, size)
        render(id, t, renderer)
      })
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
  function animate(now: number, busy = false) {
    // A busy chamber can keep its fence pending indefinitely. Slow the
    // shared icon strip down without starving newly visible controls.
    if (now - lastDraw < 1000 / (busy ? 12 : 30)) return
    lastDraw = now
    draw(now * 0.001)
  }

  function icon(key: string, virtual = false) {
    const node = document.createElement('canvas')
    node.width = node.height = size
    node.getContext('2d')!.globalCompositeOperation = 'copy'
    node.dataset.particle = (virtual ? '?' : '') + key
    node.setAttribute('role', 'img')
    node.setAttribute('aria-label', (virtual ? 'Virtual ' : '') + iconLabel(key))
    icons.set(node, false)
    observer.observe(node)
    return node
  }

  // One picker for the collection and the Synth. Callers supply only the
  // interaction (inspect/stage a sample or add a part to a model).
  function picker(key: string, virtual = false, drawer = false) {
    const tool = key === '~'
    const name = iconLabel(key)
    const button = element('button', null, 'particlePick')
    button.type = 'button'
    button.dataset.reticle = 'particle'
    if (tool) button.dataset.tool = key
    const particle = drawer ? element('i', null, 'trayParticle') : icon(key, virtual)
    particle.setAttribute('aria-hidden', 'true')
    button.append(particle, element('span', name))
    return button
  }
  function tile(key: string, virtual: boolean) {
    const b = picker(key, virtual)
    b.classList.add('tile')
    b.dataset.key = key
    const action = virtual ? 'Inspect virtual ' : 'Inspect '
    b.setAttribute('aria-label', action + particleName(key))
    bind(b, key, false)
    return b
  }
  function populate(
    strip: HTMLElement,
    proof: Experiment,
    grouped: boolean,
    change: Change | undefined,
    visit: (id: number) => void,
    nextTrack?: number,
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
      if (grouped) {
        const code = experimentId(frame.id)
        const name = tutorialText('tracks', frame.assumption ? 'alternate' : 'original')
        const heading = element('button', code, 'experimentHeading')
        heading.type = 'button'
        heading.dataset.track = String(frame.id)
        heading.onclick = () => visit(frame.id)
        heading.style.color = trackColor(frame)
        heading.toggleAttribute('data-next', frame.id === nextTrack)
        const track = frame.assumption ? code + ' · ' + particleName(frame.assumption.f) : code
        const action = tutorialText('tracks', frame === current ? 'active' : 'visit', { track })
        heading.setAttribute('aria-label', name + ' · ' + action)
        if (frame === current) {
          heading.setAttribute('aria-current', 'true')
          destination ??= heading
        }
        rows.push(heading)
        // A different branch can be visited, but its samples can't be staged here.
        if (!proof.frames.includes(frame)) continue
      }
      for (const [id, n] of grouped ? localSamples(proof, frame) : frame.samples) {
        if (current.samples.get(id) !== n) continue
        const local = frame.id + '/' + id
        const b = old.get(local) ?? tile(n.f, n.deps.length > 0)
        b.dataset.sample = local
        b.dataset.key = id
        b.classList.toggle('new', id === inserted && !change?.duplicate)
        if (id === inserted) destination = b
        rows.push(b)
      }
    }
    strip.replaceChildren(...rows)
    if (!grouped && !change?.duplicate) {
      if (!change || change.focused || inserted) strip.scrollTop = strip.scrollHeight
    } else if (!change || change.focused || inserted)
      destination?.scrollIntoView({ block: 'nearest' })
  }
  return { picker, icon, animate, populate, drawTray, releaseTray: () => trayIds.clear() }
}
