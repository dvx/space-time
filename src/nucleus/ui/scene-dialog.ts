import { discardDialog } from './discard'
import { $, element } from './dom'

// Use the same modal stack as Settings and Main menu so the persistent rail
// stays interactive. The host precedes both popups when fullscreen restores them.
export function mountSceneDialog(
  content: HTMLElementTagNameMap['ui-dialog-content'],
  onSkip: () => void,
  onPause?: (paused: boolean) => void,
) {
  const dialog = element('ui-dialog')
  dialog.setAttribute('close-on-outside-press', 'false')
  content.setAttribute('initial-focus', 'content')
  content.setAttribute('final-focus', 'none')
  dialog.append(content)
  $('sceneHost').append(dialog)
  dialog.open = true
  dialog.addEventListener('openchange', (event) => {
    if (event.detail.value) return
    event.preventDefault()
    onSkip()
  })

  const listeners = new AbortController()
  const { signal } = listeners
  const popups = [$('mixer'), discardDialog]
  let paused = false
  function pause() {
    if (paused) return
    paused = true
    onPause?.(true)
  }
  function resume() {
    if (!paused || popups.some((panel) => panel.open)) return
    paused = false
    content.focus({ preventScroll: true })
    onPause?.(false)
  }
  for (const popup of popups) {
    popup.addEventListener('openchange', pause, { signal })
    popup.addEventListener('openchangecomplete', resume, { signal })
  }
  return {
    signal,
    dispose() {
      listeners.abort()
      dialog.remove()
    },
  }
}
