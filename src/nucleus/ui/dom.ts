// All of these controls belong to the fixed shell in index.html.
export type DialogAction = (
  label: string,
  run: () => void,
  intent: 'neutral' | 'synth' | 'commit' | 'danger',
) => void

type Control<Id extends string> = Id extends 'chamber' | 'pursuit'
  ? HTMLCanvasElement
  : Id extends 'dialog' | 'mixer' | 'clearDialog'
    ? HTMLDialogElement
    : Id extends 'musicCredit' | 'titleScreen' | 'gameScreen'
      ? HTMLTemplateElement
      : Id extends ButtonId
        ? HTMLButtonElement
        : HTMLElement

type ButtonId =
  | 'back'
  | 'hint'
  | 'catalog'
  | 'advance'
  | 'retry'
  | 'confirmClear'
  | 'cd'
  | 'id'
  | 'addTarget'
  | 'superpose'
  | 'vcr'
  | 'matrix'
  | 'compareClose'
  | 'collect'
  | 'menu'
  | 'book'
  | 'guide'
  | 'sound'
  | 'restart'
  | 'levels'
  | 'editUndo'
  | 'editClear'
  | 'saveModel'
  | 'creator'
  | 'clear'
  | 'exit'
  | 'run'
  | 'inspectTarget'
  | 'close'
  | 'dismiss'
  | 'wholeModel'

export function $<Id extends string>(id: Id): Control<Id> {
  const node = document.getElementById(id)
  if (!node) throw new Error('Missing Nucleus control #' + id)
  return node as Control<Id>
}

// Move only the button face so the hit area stays fixed.
export function bindMagneticPull(button: HTMLButtonElement, face: HTMLElement) {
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
