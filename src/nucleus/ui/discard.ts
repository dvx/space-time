import { createConfirm } from '@ui-sdk/web/alert-dialog'
import { $ } from './dom'

const warnings = {
  restart: { title: 'Restart level?', mark: '再試行', cancel: 'Cancel', confirm: 'Restart' },
  menu: { title: 'Main menu?', mark: '退出', cancel: 'Stay', confirm: 'Leave' },
  menuDraft: { title: 'Discard draft?', mark: '破棄', cancel: 'Stay', confirm: 'Main menu' },
  synth: { title: 'Discard draft?', mark: '破棄', cancel: 'Stay', confirm: 'Leave the Synth' },
  boom: { title: 'Discard draft?', mark: '破棄', cancel: 'Cancel', confirm: 'Discard' },
}

export const discardDialog = document.querySelector('ui-alert-dialog')!
const ask = createConfirm()
discardDialog.controller = ask.controller

export async function confirmDiscard(kind: keyof typeof warnings, onConfirm: () => void) {
  if (discardDialog.open) return
  const { title, mark, cancel, confirm } = warnings[kind]
  $('discardTitle').textContent = title
  $('discardMark').textContent = mark
  $('discardCancel').textContent = cancel
  $('discardConfirm').textContent = confirm
  if (await ask()) onConfirm()
}
