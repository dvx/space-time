import '@audio/playback'
import '@ui-sdk/web/dialog'
import { campaign } from './campaign/progress'
import { unlockAll } from './dev/preview'
import { $, activeModal } from './ui/dom'
import { loadingStage, loadScene } from './ui/loading'
import type { GameView } from './session'

// A restored document can hold an older campaign than the one we just left.
window.addEventListener('pageshow', (event) => {
  if (event.persisted) location.reload()
})

function isGameView(view: string | null): view is GameView {
  return (
    view === 'chamber' ||
    view === 'quarters' ||
    view === 'synth' ||
    view === 'experiments' ||
    view === 'discoveries'
  )
}

const view = new URLSearchParams(location.search).get('view') ?? (unlockAll ? 'experiments' : null)
const screen = $('screen')
// Keep mouse presses visible without leaving Enter bound to the last clicked control.
screen.onmousedown = (event) => {
  if (event.button !== 0 || !(event.target instanceof Element)) return
  if (event.target.closest('button, a[href]') && !activeModal()) event.preventDefault()
}
screen.append($('gameScreen').content)
await loadScene('Spacetime', async () => {
  const { initializeGame, openView } = await import('./study')
  let title: { pause(): void; resume(): void } | undefined

  function showMenu() {
    document.title = 'Spacetime · Kepler-125b'
    if (Object.keys(campaign.states).length) {
      $('entry').textContent = 'Continue'
      $('entryJP').textContent = '再開'
    }
    $('home').hidden = false
    title?.resume()
  }

  async function prepareMenu() {
    screen.append($('titleScreen').content)
    const menu = document.querySelector<HTMLElement>('.titleMenu')!
    const { followParticle } = await import('./title/pursuit')
    title = await followParticle($('pursuit'), menu)
    showMenu()
    // A full navigation would discard every prepared scene and shader.
    menu.onclick = (event) => {
      if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
      const link = (event.target as Element).closest('a')
      if (!link) return
      const next = new URL(link.href).searchParams.get('view')
      if (!isGameView(next)) return
      event.preventDefault()
      history.pushState(null, '', link.href)
      title?.pause()
      $('home').hidden = true
      openView(next)?.()
    }
  }

  window.addEventListener('popstate', () => location.reload())
  await initializeGame(() => {
    // Developer previews use a separate campaign, which ends on navigation.
    if (unlockAll || new URLSearchParams(location.search).has('preview')) return location.assign('./')
    history.pushState(null, '', './')
    if (title) showMenu()
    else void loadScene('main menu', prepareMenu)
  })
  if (isGameView(view)) return openView(view)

  await loadingStage('Loading main menu')
  await prepareMenu()
})
