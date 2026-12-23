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

export function lessonParagraph(line: string) {
  const paragraph = element('p')
  line.split('**').forEach((part, i) => {
    const target = i % 2 ? element('b') : paragraph
    if (target !== paragraph) paragraph.append(target)
    target.append(part)
  })
  return paragraph
}
