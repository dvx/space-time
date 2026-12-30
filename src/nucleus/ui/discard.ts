import { $ } from './dom'

const warnings = {
  restart: { title: 'Restart level?', mark: '再試行', cancel: 'Cancel', confirm: 'Restart' },
  menu: { title: 'Main menu?', mark: '退出', cancel: 'Stay', confirm: 'Leave' },
  menuDraft: { title: 'Discard draft?', mark: '破棄', cancel: 'Stay', confirm: 'Main menu' },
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
