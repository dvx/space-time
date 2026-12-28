import { fadeMusicForFlight, sound } from '@audio/playback'
import { approachMs, approachTime, beamMs, kepler, welcomeMs, type KeplerView } from '@render/kepler'
import type { WorkbenchTextures } from '../synth/workbench'
import { MathUtils, type WebGLRenderer } from 'three'
import { element } from './dom'
import { storyMarkup, storyText } from '../story'
import { transmission } from './transmission'
import './berkeley.css'

// The reader advances the letter. Only the flight has a fixed duration.
const pages = ['letter', 'signed', 'scan', 'offer', 'beam', 'planet'] as const
const engineGain = { offer: 0.19, beam: 0.22, planet: 0.33, flight: 0.19 }

// Cue against the recording in milliseconds, before the camera's time remap.
const calls = [
  [570, 7300, 'pilot-id'],
  [7760, 9250, 'pilot-approach'],
  [9250, 10750, 'pilot-clearance'],
  [10750, 12580, 'pilot-codes'],
  [12580, 13200, 'pilot-over'],
  [14800, 17100, 'tower-id'],
  [17300, 18400, 'tower-codes'],
  [18600, 20400, 'tower-bay'],
  [beamMs, welcomeMs + 880, 'chime'],
  [welcomeMs + 880, welcomeMs + 5750, 'ja-welcome'],
  [welcomeMs + 6300, welcomeMs + 8100, 'ja-stay'],
  [welcomeMs + 8650, welcomeMs + 11950, 'en-welcome'],
  [welcomeMs + 12250, welcomeMs + 13650, 'en-stay'],
] as const

export function showBerkeley(fx: WorkbenchTextures, invalidate: () => void, onFinish: () => void) {
  const scene = element('dialog', null, 'berkeley')
  scene.setAttribute('aria-label', storyText('intro', 'title'))
  scene.innerHTML = `
    <div class="lens-smudges" aria-hidden="true"></div>
    <header>
      <button class="previous" aria-keyshortcuts="ArrowLeft">
        <svg><use href="#arrow"/></svg><span></span>
      </button>
      <button class="skip" aria-keyshortcuts="Escape"><span></span> <kbd>Esc</kbd></button>
    </header>
    <section>
      <div class="brand"><svg><use href="#insignia"/></svg>GAMMATOMICS</div>
      <article aria-live="polite" aria-atomic="true"></article>
    </section>
    <aside>
      <svg class="seal" viewBox="-400 -400 800 800" aria-hidden="true">
        <g fill="none" stroke="currentColor">
          <circle r="356" stroke-dasharray="1 8.32" stroke-width="12"/>
          <circle r="348"/><circle r="305" stroke-dasharray="120 40"/>
          <circle r="299" stroke-dasharray="1 5.26" stroke-width="3"/>
          <circle r="376" stroke-dasharray="61 530" stroke-width="3" transform="rotate(-5)"/>
        </g>
        <use href="#insignia" x="-222" y="-172" width="440" height="365"/>
      </svg>
      <div class="signatures">
        <em></em>
        <svg viewBox="0 0 420 82" aria-hidden="true">
          <path d="M74 17 43 69C31 90 60 24 115 7 155-5 100 61 34 68 8 71 22 57 51 57Q96 57 112 36C119 25 98 46 119 42L133 38Q103 72 144 52M149 59l3-3-1 3ZM154 32C182 10 215-2 209 15L189 65Q184 79 204 63C236 37 274 1 260 5Q250 8 241 22M265 38C251 28 218 62 237 63 256 64 278 31 261 37 247 44 272 54 300 32 310 24 306 20 299 30 290 43 318 49 285 60 267 66 269 54 283 54Q310 56 339 29C347 21 344 19 337 28 326 41 355 48 323 57 306 62 310 53 323 52Q362 49 414 32"/>
          <path d="M5 75Q71 61 171 63M131 79Q218 62 364 64"/>
        </svg>
        <b></b>
        <svg viewBox="0 0 420 82" aria-hidden="true">
          <path d="M8 78Q30 58 58 7L28 70Q66 27 90 14L54 75Q89 46 93 61Q91 42 71 65L102 52Q114 45 106 64L83 80Q84 70 137 52C161 34 106 80 136 49L176 2L132 72L159 47L148 63L180 51M172 75Q227 45 255 4L200 74L267 44Q235 81 284 43Q251 89 322 9C339 -9 264 99 324 46L362 5Q287 89 355 50Q354 64 330 59L387 48Q362 68 396 45L415 46"/>
          <path d="M167 24Q239 13 350 17M188 48 283 36"/>
        </svg>
        <b></b>
      </div>
    </aside>
    <footer>
      <span class="folio"></span>
      <button class="forward" data-intent="commit" aria-keyshortcuts="Space Enter ArrowRight">
        <span></span><kbd>Space</kbd><svg><use href="#arrow"/></svg>
      </button>
    </footer>
    <div class="subtitles" hidden aria-live="polite">
      <div class="transmission-body"><span class="speech"></span></div>
    </div>`
  const smudges = scene.querySelector<HTMLElement>('.lens-smudges')!
  const subtitles = scene.querySelector<HTMLElement>('.subtitles')!
  const line = subtitles.querySelector<HTMLElement>('.speech')!
  let signal: ReturnType<typeof transmission> | undefined
  let current: (typeof calls)[number] | undefined
  function caption(ms: number) {
    const cue = calls.find(([start, end]) => ms >= start && ms < end)
    if (cue === current) return
    current = cue
    subtitles.hidden = !cue
    if (!cue) {
      signal?.dispose()
      signal = undefined
      return
    }
    const key = cue[2]
    subtitles.dataset.speaker = key.split('-')[0]
    line.lang = key.startsWith('ja-') ? 'ja' : 'en'
    line.textContent = key === 'chime' ? '♪ ♫ ♪' : storyText('intro', key)
    signal ??= transmission(subtitles)
    signal.tune()
  }
  const previous = scene.querySelector<HTMLButtonElement>('.previous')!
  const skip = scene.querySelector<HTMLButtonElement>('.skip')!
  const forward = scene.querySelector<HTMLButtonElement>('.forward')!
  const article = scene.querySelector('article')!
  const folio = scene.querySelector<HTMLElement>('.folio')!
  const signatures = scene.querySelector<HTMLElement>('.signatures')!
  previous.querySelector('span')!.textContent = storyText('intro', 'back')
  skip.querySelector('span')!.textContent = storyText('common', 'skip')
  signatures.querySelector('em')!.textContent = storyText('intro', 'signed-by')
  signatures.querySelector('b')!.textContent = storyText('intro', 'voss-signature')
  signatures.querySelector('b:last-child')!.textContent = storyText('intro', 'fuller-signature')
  let page = 0
  let view: KeplerView | undefined
  let takeoff: number | undefined
  let engine: ReturnType<typeof sound>
  let approach: ReturnType<typeof sound>
  let closing = false
  let loaded = false
  let prepared = false
  // Load during the opening pages. Fast readers can skip at any time.
  const orbit = kepler(fx, fx.steel, () => {
    loaded = true
    invalidate()
  })
  function finish() {
    closing = true
    invalidate()
  }
  function show(index: number) {
    page = index
    const shot = pages[page]
    scene.dataset.shot = shot
    view = shot === 'offer' || shot === 'beam' || shot === 'planet' ? shot : undefined
    fadeMusicForFlight(!!view)
    if (view) {
      engine?.fadeTo?.(engineGain[view], 1.2)
      invalidate()
    } else {
      engine?.stop()
      engine = undefined
      scene.removeAttribute('data-orbit')
    }
    signatures.hidden = shot === 'letter'
    previous.hidden = page === 0
    article.replaceChildren(storyMarkup(storyText('intro', shot)))
    folio.textContent = `0${page + 1} / 0${pages.length}`
    forward.querySelector('span')!.textContent =
      storyText('intro', page === pages.length - 1 ? 'enter' : 'next')
  }
  function step(delta: number) {
    if (page === 0 && delta < 0) return
    sound('ui-step')
    if (page + delta === pages.length) {
      view = 'flight'
      invalidate()
    } else show(page + delta)
  }
  scene.onclick = (event) => {
    const key = (event.target as Element).closest('button')
    if (key === skip || view === 'flight') finish()
    else step(key === previous ? -1 : 1)
  }
  scene.oncancel = (event) => {
    event.preventDefault()
    finish()
  }
  scene.onkeydown = (event) => {
    event.stopPropagation()
    if (view === 'flight') {
      event.preventDefault()
      if (!event.repeat && ['Escape', 'Enter', ' '].includes(event.key)) finish()
      return
    }
    if (event.altKey || event.metaKey || event.ctrlKey) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      if (!event.repeat) forward.click()
    } else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault()
      if (!event.repeat) step(event.key === 'ArrowRight' ? 1 : -1)
    }
  }
  show(0)
  document.body.append(scene)
  scene.showModal()

  return (renderer: WebGLRenderer, w: number, h: number, now: number) => {
    if (view === 'flight' && loaded && !closing && takeoff == null) {
      scene.dataset.shot = view
      takeoff = now
      engine?.fadeTo?.(engineGain.flight, 1.2)
      approach = sound('kepler-approach')
    }
    const audioMs = takeoff == null ? 0 : Math.max(0, now - takeoff)
    const flightMs = approachTime(audioMs)
    // Uncover the canvas on the frame that draws the lab, including on Skip.
    if (closing || flightMs >= approachMs.end) {
      fadeMusicForFlight(false)
      engine?.stop()
      approach?.stop()
      signal?.dispose()
      orbit.dispose()
      scene.close()
      scene.remove()
      onFinish()
      return
    }
    if (!loaded) return 'page'
    if (!prepared) {
      orbit.prepare(renderer, w, h, now)
      prepared = true
    }
    if (!view) return 'page'
    // Start with the first visible space frame, even if the reader advanced while loading.
    if (!engine) engine = sound('cockpit-ambient', engineGain[view], 1, 1.2)
    const glare = orbit.draw(renderer, w, h, now, view, flightMs, audioMs)
    if (view === 'flight') {
      smudges.style.opacity = glare.toFixed(3)
      caption(audioMs)
    }
    scene.toggleAttribute('data-orbit', true)
    if (flightMs > approachMs.fade) {
      const fade = MathUtils.smoothstep(flightMs, approachMs.fade, approachMs.end)
      scene.style.backgroundColor = 'rgb(0 0 0 / ' + fade + ')'
    }
    return 'space'
  }
}
