import { $, element } from './dom'

// The chamber pauses interaction for both the full-screen station and the reading dialog.
export function createPanels() {
  const map = $('mapDialog')
  const reader = $('reader')
  const content = $('dialog')
  const title = $('modalTitle')
  const body = $('modalBody')
  const actions = $('modalActions')

  function show(heading: string) {
    map.open = false
    title.textContent = heading
    actions.replaceChildren()
    body.replaceChildren()
    // A discovery replaces the focused row while the same dialog stays open.
    if (reader.open) content.focus()
    else reader.open = true
    body.scrollTop = 0
    return body
  }

  function action(
    label: string,
    run: () => void,
    variant: 'primary' | 'nominal' | 'emergency' = 'primary',
  ) {
    const button = element('button', label, 'eu-btn')
    button.dataset.variant = variant
    button.onclick = () => {
      reader.open = false
      run()
    }
    actions.append(button)
  }

  return {
    show,
    action,
    get open() {
      return map.open || reader.open
    },
    close() {
      map.open = false
      reader.open = false
    },
    onClose(callback: () => void) {
      for (const panel of [map, reader]) {
        panel.addEventListener('openchangecomplete', (event) => {
          if (!event.detail.value) callback()
        })
      }
    },
  }
}

export type Panels = ReturnType<typeof createPanels>
