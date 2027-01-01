import { $, bindMagneticPull } from './dom'
import { setFullscreen } from './fullscreen'
import type { WebGLRenderer } from 'three'
import { probeAsync } from 'three/src/utils.js'

const overlay = $('loading')
const log = $('loadingLog')
const screen = $('screen')
const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))

overlay.onmousedown = (event) => event.preventDefault()

export function loading() {
  return !overlay.hidden
}

function showStage(message: string) {
  const previous = log.lastElementChild
  if (previous?.textContent === message) return
  previous?.setAttribute('aria-hidden', 'true')
  const line = document.createElement('span')
  line.textContent = message
  log.append(line)
  // Three visible rows and one finishing its fade above them.
  if (log.childElementCount > 4) log.firstElementChild!.remove()
}

// Give each label a paint before starting work that can occupy the main thread.
export async function loadingStage(message: string) {
  showStage(message)
  await frame()
  await frame()
}

export async function chooseDisplayMode() {
  const choice = $('displayChoice')
  const fullScreen = $('fullScreen')
  bindMagneticPull(fullScreen, fullScreen.querySelector('span')!)
  log.hidden = true
  choice.hidden = false
  await new Promise<void>((resolve) => {
    fullScreen.onclick = () => resolve(setFullscreen(true))
    $('windowed').onclick = () => resolve(setFullscreen(false))
  })
  choice.remove()
  log.replaceChildren()
  log.hidden = false
}

// A render submits work. Let the GPU finish the warm draws before revealing the scene.
export async function finishLoading(renderer: WebGLRenderer) {
  const gl = renderer.getContext() as WebGL2RenderingContext
  const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
  if (!fence) return
  gl.flush()
  try {
    await probeAsync(gl, fence, 8)
  } finally {
    gl.deleteSync(fence)
  }
}

export async function loadScene(label: string, prepare: () => Promise<void | (() => void)>) {
  overlay.hidden = false
  screen.inert = true
  await loadingStage('Loading ' + label)
  let activate
  try {
    activate = await prepare()
    await frame()
  } catch (error) {
    console.error('Scene preparation failed', error)
    showStage('Loading failed')
    const retry = document.createElement('button')
    retry.textContent = 'Retry'
    retry.tabIndex = -1
    retry.onclick = () => location.reload()
    overlay.append(retry)
    return
  }
  screen.inert = false
  overlay.hidden = true
  log.replaceChildren()
  // Modal UI draws above the loading screen.
  activate?.()
}
