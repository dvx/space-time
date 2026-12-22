import { $, element } from './dom'

export function confirmDiscard(
  modal: (title: string) => HTMLElement,
  action: (label: string, run: () => void) => void,
  onConfirm: () => void,
) {
  const dialog = $('dialog')
  if (dialog.open) return
  const body = modal('Discard changes?')
  body.append(
    element(
      'p',
      'Returning to the full BOOM display will discard this model. You can inspect the same run again.',
      'eu-dialog-desc',
    ),
  )
  dialog.setAttribute('aria-describedby', body.id)

  function finish() {
    dialog.removeEventListener('close', cancel)
    dialog.removeAttribute('aria-describedby')
  }
  function cancel() {
    if (!dialog.open) finish()
  }
  // Escape, Close and backdrop clicks share the native close event.
  dialog.addEventListener('close', cancel)
  action('Cancel', cancel)
  action('Discard', () => {
    finish()
    onConfirm()
  })
  $('modalActions').querySelector('button')?.focus()
}
