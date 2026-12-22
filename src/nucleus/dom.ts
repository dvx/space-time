// All of these controls belong to the fixed shell in index.html.
type Control<Id extends string> = Id extends 'chamber'
  ? HTMLCanvasElement
  : Id extends 'dialog'
    ? HTMLDialogElement
    : Id extends 'musicCredit'
      ? HTMLTemplateElement
      : Id extends ButtonId
        ? HTMLButtonElement
        : HTMLElement

type ButtonId =
  | 'cd'
  | 'id'
  | 'addTarget'
  | 'parentPart'
  | 'stageSample'
  | 'superpose'
  | 'viewExperiment'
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
  | 'cancelTarget'
  | 'saveModel'
  | 'draftFormula'
  | 'commitTarget'
  | 'creator'
  | 'undo'
  | 'clear'
  | 'exit'
  | 'run'
  | 'next'
  | 'inspectTarget'
  | 'check'
  | 'close'
  | 'dismiss'
  | 'parentModel'
  | 'wholeModel'
  | 'prevPart'
  | 'nextPart'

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
    for (const word of part.split(/\b(UP|DOWN)\b/)) {
      if (word === 'UP' || word === 'DOWN')
        target.append(element('span', word, 'spin-' + word.toLowerCase()))
      else target.append(word)
    }
  })
  return paragraph
}
