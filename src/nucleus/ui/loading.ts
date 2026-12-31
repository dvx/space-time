import { $ } from './dom'

const overlay = $('loading')
const screen = $('screen')
const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))

export function loading() {
  return !overlay.hidden
}

// Let the browser paint the cover before building meshes. Leave it in place
// through the destination's first render, including shader compilation.
// Activate modal UI afterwards, since it draws above the cover.
export async function loadScene(label: string, prepare: () => Promise<void | (() => void)>) {
  overlay.querySelector('span')!.textContent = 'Loading ' + label
  overlay.hidden = false
  screen.inert = true
  await frame()
  await frame()
  const activate = await prepare()
  await frame()
  screen.inert = false
  overlay.hidden = true
  activate?.()
}
