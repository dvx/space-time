import { $ } from './dom'

const warnings = {
  chamber: { title: 'Clear chamber?', mark: '消去', cancel: 'Cancel', confirm: 'Clear' },
  synth: { title: 'Discard draft?', mark: '破棄', cancel: 'Stay', confirm: 'Leave the Synth' },
  boom: { title: 'Discard draft?', mark: '破棄', cancel: 'Cancel', confirm: 'Discard' },
}

export function confirmDiscard(kind: keyof typeof warnings, onConfirm: () => void) {
  const dialog = $('clearDialog')
  if (dialog.open || dialog.onclose) return
  const { title, mark, cancel, confirm } = warnings[kind]
  $('clearTitle').textContent = title
  $('clearMark').textContent = mark
  $('cancelClear').textContent = cancel
  $('confirmClear').textContent = confirm

  // Escape keeps the native dialog's previous return value unless we reset it.
  dialog.returnValue = ''
  dialog.onclose = () => {
    dialog.onclose = null
    if (dialog.returnValue === 'confirm') onConfirm()
  }
  dialog.showModal()
}
