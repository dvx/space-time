import '@audio/playback'
import { campaign } from './campaign/campaign'
import { unlockAll } from './campaign/preview'
import { $ } from './ui/dom'

// A restored document can hold an older campaign than the one we just left.
window.addEventListener('pageshow', (event) => {
  if (event.persisted) location.reload()
})

// Native dialogs and pointer clicks can select a control and steal the next shortcut.
document.addEventListener(
  'focus',
  (event) => {
    if (event.target instanceof HTMLElement) event.target.blur()
  },
  true,
)
document.addEventListener(
  'keydown',
  (event) => {
    if (event.key === 'Tab') event.preventDefault()
    const dialog = document.querySelector('dialog:modal')
    if (dialog instanceof HTMLDialogElement) {
      event.stopPropagation()
      dialog.onkeydown?.(event)
    }
  },
  true,
)

const mixer = $('mixer')
function settings() {
  mixer.showModal()
}
$('closeMixer').onclick = () => mixer.close()
mixer.onclick = (event) => {
  if (event.target !== mixer) return
  const box = mixer.getBoundingClientRect()
  if (
    event.clientX < box.left ||
    event.clientX > box.right ||
    event.clientY < box.top ||
    event.clientY > box.bottom
  )
    mixer.close()
}

const view =
  location.hash === '#compare'
    ? 'chamber'
    : (new URLSearchParams(location.search).get('view') ?? (unlockAll ? 'experiments' : null))
if (view === 'chamber' || view === 'synth' || view === 'experiments' || view === 'discoveries') {
  document.body.append($('gameScreen').content)
  $('audioToggle').onclick = settings
  const { startGame } = await import('./study')
  startGame(view)
} else {
  document.title = 'Spacetime · Kepler-125b'
  document.body.append($('titleScreen').content)
  const menu = document.querySelector<HTMLElement>('.titleMenu')!
  void import('./title/pursuit')
    .then(({ followParticle }) => followParticle($('pursuit'), menu))
    .catch((error) => console.error('Cannot render the chamber', error))
  $('preferences').onclick = settings
  if (Object.keys(campaign.states).length) {
    $('entry').textContent = 'Continue'
    $('entryJP').textContent = '再開'
  }
}
