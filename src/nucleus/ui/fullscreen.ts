import { $, bindMagneticPull } from './dom'

const toggle = $('toggleFullscreen')
const icon = toggle.querySelector('use')!
const keyboard = (navigator as Navigator & {
  keyboard?: { lock(keys: string[]): Promise<void>; unlock(): void }
}).keyboard

export async function setFullscreen(full: boolean) {
  if (full === Boolean(document.fullscreenElement)) return
  try {
    if (full) await document.documentElement.requestFullscreen()
    else await document.exitFullscreen()
  } catch {
    // Keep playing in the current mode if the browser declines.
  }
}

// Fullscreen stacks the document above any popovers that were already open.
function raiseControls() {
  const focus = document.activeElement
  for (const layer of document.querySelectorAll<HTMLElement>('[popover="manual"]:popover-open')) {
    layer.hidePopover()
    layer.showPopover()
  }
  if (focus instanceof HTMLElement && focus !== document.activeElement) focus.focus()
}

function syncToggle() {
  const full = Boolean(document.fullscreenElement)
  toggle.setAttribute('aria-pressed', String(full))
  toggle.title = full ? 'Exit full screen' : 'Enter full screen'
  icon.setAttribute('href', full ? '#collapse' : '#expand')
  // A tap goes to the game. The browser still handles a long press.
  if (full) {
    raiseControls()
    keyboard?.lock?.(['Escape']).catch(() => {})
  } else keyboard?.unlock?.()
}

bindMagneticPull(toggle, toggle.querySelector('svg')!)
toggle.onclick = () => setFullscreen(!document.fullscreenElement)
toggle.onkeydown = (event) => {
  if (event.code === 'Space') event.stopPropagation()
}
document.addEventListener('fullscreenchange', syncToggle)
syncToggle()
