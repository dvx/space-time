// All of these controls belong to the fixed shell in index.html.
type Control<Id extends string> = Id extends 'chamber' | 'pursuit'
  ? HTMLCanvasElement
  : Id extends 'mapDialog' | 'mixer' | 'reader'
    ? HTMLElementTagNameMap['ui-dialog']
    : Id extends 'musicCredit' | 'titleScreen' | 'gameScreen'
      ? HTMLTemplateElement
      : Id extends ButtonId
        ? HTMLButtonElement
        : HTMLElement

type ButtonId =
  | 'hint'
  | 'catalog'
  | 'advance'
  | 'retry'
  | 'collect'
  | 'mainMenu'
  | 'fullScreen'
  | 'toggleFullscreen'
  | 'guide'
  | 'restart'
  | 'levels'
  | 'editUndo'
  | 'editClear'
  | 'saveModel'
  | 'creator'
  | 'exit'
  | 'run'
  | 'dismiss'
  | 'wholeModel'

export function $<Id extends string>(id: Id): Control<Id> {
  const node = document.getElementById(id)
  if (!node) throw new Error('Missing Nucleus control #' + id)
  return node as Control<Id>
}

// Native scenes and UI SDK dialogs both block input to the game underneath.
export function activeModal() {
  return document.querySelector<HTMLElement>('#loading:not([hidden]), dialog:modal, [aria-modal="true"][data-open]')
}

// Move only the button face so the hit area stays fixed.
export function bindMagneticPull(button: HTMLButtonElement, face: HTMLElement | SVGElement) {
  button.onpointermove = (event) => {
    if (button.disabled) return
    const box = button.getBoundingClientRect()
    const x = (event.clientX - box.left - box.width / 2) * 0.045
    const y = (event.clientY - box.top - box.height / 2) * 0.1
    face.style.translate = x + 'px ' + y + 'px'
  }
  button.onpointerleave = () => face.style.removeProperty('translate')
}

export function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  text?: string | null,
  cls?: string,
) {
  const e = document.createElement(tag)
  if (text) e.textContent = text
  if (cls) e.className = cls
  return e
}
