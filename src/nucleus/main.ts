import '@audio/playback'
import { campaign } from './campaign/campaign'
import { $ } from './ui/dom'

// A restored document can hold an older campaign than the one we just left.
window.addEventListener('pageshow', (event) => {
  if (event.persisted) location.reload()
})

const mixer = $('mixer')
function settings() {
  mixer.showModal()
}
$('closeMixer').onclick = () => mixer.close()
mixer.onkeydown = (event) => event.stopPropagation()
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
  location.hash === '#compare' ? 'chamber' : new URLSearchParams(location.search).get('view')
if (view === 'chamber' || view === 'synth' || view === 'experiments' || view === 'discoveries') {
  document.body.append($('gameScreen').content)
  $('audioToggle').onclick = settings
  const { startGame } = await import('./study')
  startGame(view)
} else {
  document.title = 'Spacetime · Kepler-125b'
  document.body.append($('titleScreen').content)
  const menu = document.querySelector<HTMLElement>('.titleMenu')!
  // Keep a single selection when tabbing with the cursor parked over another key.
  const pointerMode = () => menu.classList.remove('keyFocus')
  menu.addEventListener('focusin', () => {
    if (!menu.querySelector(':focus-visible')) return
    menu.classList.add('keyFocus')
    window.addEventListener('pointermove', pointerMode, { once: true })
  })
  menu.addEventListener('focusout', pointerMode)
  void import('./title/pursuit')
    .then(({ followParticle }) => followParticle($('pursuit'), menu))
    .catch((error) => console.error('Cannot render the chamber', error))
  $('preferences').onclick = settings
  if (Object.keys(campaign.states).length) {
    $('entry').textContent = 'Continue'
    $('entryJP').textContent = '再開'
  }
}
