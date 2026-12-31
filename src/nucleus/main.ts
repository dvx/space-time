import '@audio/playback'
import '@ui-sdk/web/dialog'
import { campaign } from './campaign/progress'
import { unlockAll } from './dev/preview'
import { $, activeModal } from './ui/dom'
import { loadScene } from './ui/loading'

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
if (
  view === 'chamber' ||
  view === 'quarters' ||
  view === 'synth' ||
  view === 'experiments' ||
  view === 'discoveries'
) {
  screen.append($('gameScreen').content)
  await loadScene('Spacetime', async () => {
    const { initializeGame, openView } = await import('./study')
    await initializeGame()
    return openView(view)
  })
} else {
  document.title = 'Spacetime · Kepler-125b'
  screen.append($('titleScreen').content)
  const menu = document.querySelector<HTMLElement>('.titleMenu')!
  void loadScene('Spacetime', async () => {
    const { followParticle } = await import('./title/pursuit')
    await followParticle($('pursuit'), menu)
  })
  if (Object.keys(campaign.states).length) {
    $('entry').textContent = 'Continue'
    $('entryJP').textContent = '再開'
  }
}
