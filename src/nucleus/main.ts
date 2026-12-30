import '@audio/playback'
import '@ui-sdk/web/dialog'
import { campaign } from './campaign/progress'
import { unlockAll } from './dev/preview'
import { $, activeModal } from './ui/dom'

// A restored document can hold an older campaign than the one we just left.
window.addEventListener('pageshow', (event) => {
  if (event.persisted) location.reload()
})

const view = new URLSearchParams(location.search).get('view') ?? (unlockAll ? 'experiments' : null)
const screen = $('screen')
// Keep mouse presses visible without leaving Enter bound to the last clicked control.
screen.onmousedown = (event) => {
  if (event.button !== 0 || !(event.target instanceof Element)) return
  if (event.target.closest('button, a[href]') && !activeModal()) event.preventDefault()
}
if (view === 'chamber' || view === 'synth' || view === 'experiments' || view === 'discoveries') {
  screen.append($('gameScreen').content)
  const { startGame } = await import('./study')
  startGame(view)
} else {
  document.title = 'Spacetime · Kepler-125b'
  screen.append($('titleScreen').content)
  $('mainMenu').disabled = false
  $('mainMenu').onclick = () => $('mapDialog').api.close()
  const menu = document.querySelector<HTMLElement>('.titleMenu')!
  void import('./title/pursuit')
    .then(({ followParticle }) => followParticle($('pursuit'), menu))
    .catch((error) => console.error('Cannot render the chamber', error))
  $('experiments').onclick = async (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    const { showMap } = await import('./ui/map')
    if (activeModal()) return
    showMap(undefined, (entry, restart) => {
      const url = new URL(location.href)
      url.searchParams.set('view', 'chamber')
      url.searchParams.set('experiment', entry.id)
      // Keep Start fresh out of URLs that can be bookmarked or shared.
      history.pushState(restart ? { restart: entry.id } : null, '', url)
      location.reload()
    })
  }
  if (Object.keys(campaign.states).length) {
    $('entry').textContent = 'Continue'
    $('entryJP').textContent = '再開'
  }
}
