import '@audio/playback'
import { version } from '../../package.json'
import { campaign } from './campaign/progress'
import { unlockAll } from './dev/preview'
import { $ } from './ui/dom'

// A restored document can hold an older campaign than the one we just left.
window.addEventListener('pageshow', (event) => {
  if (event.persisted) location.reload()
})

// Prevent mouse focus before it happens. Blurring a held button cancels :active in Chromium.
document.addEventListener(
  'mousedown',
  (event) => {
    if (event.button !== 0 || !(event.target instanceof Element)) return
    if (event.target.closest('button, a[href]')) event.preventDefault()
  },
  true,
)

// Native dialogs can still focus a control and steal the next shortcut.
document.addEventListener(
  'focus',
  (event) => {
    if (event.target instanceof HTMLElement && !event.target.closest('.base-map'))
      event.target.blur()
  },
  true,
)
document.addEventListener(
  'keydown',
  (event) => {
    if (event.target instanceof Element && event.target.closest('.base-map')) return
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

const view = new URLSearchParams(location.search).get('view') ?? (unlockAll ? 'experiments' : null)
if (view === 'chamber' || view === 'synth' || view === 'experiments' || view === 'discoveries') {
  document.body.append($('gameScreen').content)
  $('version').textContent = 'v' + version
  $('settings').onclick = settings
  const { startGame } = await import('./study')
  startGame(view)
} else {
  document.title = 'Spacetime · Kepler-125b'
  document.body.append($('titleScreen').content)
  const menu = document.querySelector<HTMLElement>('.titleMenu')!
  void import('./title/pursuit')
    .then(({ followParticle }) => followParticle($('pursuit'), menu))
    .catch((error) => console.error('Cannot render the chamber', error))
  $('experiments').onclick = async (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    const { showMap } = await import('./ui/map')
    if (document.querySelector('dialog[open]')) return
    showMap(undefined, (entry, restart) => {
      const url = new URL(location.href)
      url.searchParams.set('view', 'chamber')
      url.searchParams.set('experiment', entry.id)
      // Keep Start fresh out of URLs that can be bookmarked or shared.
      history.pushState(restart ? { restart: entry.id } : null, '', url)
      location.reload()
    })
  }
  $('preferences').onclick = settings
  if (Object.keys(campaign.states).length) {
    $('entry').textContent = 'Continue'
    $('entryJP').textContent = '再開'
  }
}
