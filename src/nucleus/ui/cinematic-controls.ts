import { $, element } from './dom'
import { mountSceneDialog } from './scene-dialog'
import './cinematic-controls.css'

// The animation is also the three-second input window.
function skipPrompt(scene: HTMLElement, skip: () => void) {
  const hint = element('div', 'Click again to skip', 'cinematic-skip')
  hint.setAttribute('role', 'status')
  hint.hidden = true
  const line = element('div')
  hint.append(line)
  scene.append(hint)
  const countdown = line.animate({ transform: ['scaleX(1)', 'scaleX(0)'] }, 3000)
  countdown.cancel()

  function reset() {
    countdown.cancel()
    hint.hidden = true
  }
  countdown.onfinish = reset
  return {
    reset,
    request() {
      if (countdown.playState === 'running') {
        reset()
        skip()
      } else {
        hint.hidden = false
        countdown.play()
      }
    },
  }
}

export function mountCinematic(
  scene: HTMLElementTagNameMap['ui-dialog-content'],
  skip: () => void,
  setPaused: (paused: boolean) => void,
) {
  scene.classList.add('cinematic')
  const prompt = skipPrompt(scene, skip)
  let pausedAt: number | undefined
  let pausedMs = 0
  const dialog = mountSceneDialog(scene, skip, (paused) => {
    if (paused) {
      pausedAt = performance.now()
      prompt.reset()
    } else if (pausedAt !== undefined) {
      pausedMs += performance.now() - pausedAt
      pausedAt = undefined
    }
    setPaused(paused)
  })
  $('rail').addEventListener('click', prompt.reset, { signal: dialog.signal })

  // A scene can consume a click or key for a page turn before these defaults run.
  scene.addEventListener('click', (event) => {
    if (!event.defaultPrevented) prompt.request()
  })
  scene.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey) return
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    if (!event.repeat) skip()
  })

  return {
    get paused() {
      return pausedAt !== undefined
    },
    time(now: number) {
      return (pausedAt ?? now) - pausedMs
    },
    dispose() {
      prompt.reset()
      dialog.dispose()
    },
  }
}
