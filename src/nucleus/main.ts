import '@audio/playback'
import '@ui-sdk/web/dialog'
import { bindPersistentLayer } from '@ui-sdk/core'
import { campaign } from './campaign/progress'
import { unlockAll } from './dev/preview'
import { $, activeModal } from './ui/dom'
import { chooseDisplayMode, loadingStage, loadScene } from './ui/loading'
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
const rail = $('rail')
rail.showPopover()
bindPersistentLayer(rail)

// Keep mouse presses visible without leaving Enter bound to the last clicked control.
screen.onmousedown = (event) => {
  if (event.button !== 0 || !(event.target instanceof Element)) return
  if (!event.target.closest('button, a[href]')) return
  if (rail.contains(event.target) || !activeModal()) event.preventDefault()
}
screen.append($('gameScreen').content)
await loadScene('Spacetime', async () => {
  const { initializeGame, openView } = await import('./study')
  let title: { pause(): void; resume(): void } | undefined

  function showMenu() {
    $('mainMenu').disabled = true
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
    return showMenu
  }

  window.addEventListener('popstate', () => location.reload())
  await initializeGame(() => {
    // Developer previews use a separate campaign, which ends on navigation.
    if (unlockAll || new URLSearchParams(location.search).has('preview')) return location.assign('./')
    history.pushState(null, '', './')
    if (title) showMenu()
    else void loadScene('main menu', prepareMenu)
  })

  const direct = isGameView(view)
  if (!direct) await loadingStage('Loading main menu')
  const start = direct ? () => openView(view) : await prepareMenu()
  await chooseDisplayMode()
  return start()
})
