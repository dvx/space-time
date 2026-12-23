import { sound } from '@audio/playback'
import { kepler, type KeplerView } from '@render/kepler'
import type { WorkbenchTextures } from './workbench'
import { MathUtils, type WebGLRenderer } from 'three'
import { element } from './dom'
import './berkeley.css'

// The reader advances the letter. Only the flight has a fixed duration.
const pages = [
  {
    shot: 'letter',
    text: `<p><em>…and as much as we will enjoy your company and expertise, we would like to concede - in the spirit of transparency - that you were not our first choice. Unfortunately, Dr. 自由人 is tied up with the Mesa experiments so we turned to you. We are confident that your above-average…</em></p>`,
  },
  {
    shot: 'signed',
    text: `<p>The letter continued but I skipped the empty flattery. Apparently signed by Dr. Vosburg – Donovan Vosburg I presumed – and Dr. Magda Fuller.</p>
      <p>Vosburg had been my doctoral advisor, and a particularly cantankerous one at that. I knew Fuller only by reputation. Both of them were, indubitably, geniuses. The Gammatomics Corporation owed virtually everything to those two. Why on earth would they personally sign a routine recruitment letter?</p>`,
  },
  {
    shot: 'scan',
    text: `<p>I did a quick holo-scan of the signatures. To my surprise, they both checked out.</p>
      <p>Maybe it wasn’t routine.</p>`,
  },
  {
    shot: 'offer',
    text: `<p>Berkeley paid me well and the particle accelerator I worked with on a daily basis was top of the line. At GammaCorp I’d make twice as much for half the work. Plus, I’d have actual lab assistants. I liked most of my undergraduates well enough, but the prospect of having somebody assist <em>me</em> for a change was immensely appealing.</p>
      <p>Still, Kepler-125b was an awfully long way to go for lab assistants. I’d never even been off-world.</p>`,
  },
  {
    shot: 'beam',
    text: `<p>Then there was the accelerator itself: the Massive Energy Kepler Planetary Collider. I had a schematic of the thing open and was zooming out, trying to get a feel for the curvature of the beam line.</p>`,
  },
  {
    shot: 'planet',
    text: `<p>I had to zoom out quite a bit.</p>
      <p>The damned thing circumscribed the <em>entire planet.</em></p>`,
  },
] as const

export function showBerkeley(fx: WorkbenchTextures, invalidate: () => void, onFinish: () => void) {
  const scene = element('dialog', null, 'berkeley')
  scene.setAttribute('aria-label', 'Berkeley')
  scene.innerHTML = `
    <header>
      <button class="previous" aria-label="Previous page" aria-keyshortcuts="ArrowLeft">
        <svg><use href="#arrow"/></svg>Back
      </button>
      <button class="skip" aria-keyshortcuts="Escape">Skip <kbd>Esc</kbd></button>
    </header>
    <section>
      <div class="brand"><svg><use href="#insignia"/></svg>Gammatomics</div>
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
        <em>Signed,</em>
        <svg viewBox="0 0 420 82" aria-hidden="true">
          <path d="M74 17 43 69C31 90 60 24 115 7Q143 -2 114 26L59 75Q104 51 140 20C183 -15 120 81 179 45Q149 76 154 61Q160 48 175 51C198 65 140 58 206 46L194 58Q236 54 183 66L242 11Q212 56 205 70C233 36 238 72 250 48L240 60Q251 63 266 46L258 58L274 47L268 58L300 50C278 41 275 82 308 46L269 81Q292 42 399 45"/>
          <path d="M5 72Q76 52 179 54"/>
        </svg>
        <b>Dr. Vosburg</b>
        <svg viewBox="0 0 420 82" aria-hidden="true">
          <path d="M8 78Q30 58 58 7L28 70Q66 27 90 14L54 75Q89 46 93 61Q91 42 71 65L102 52Q114 45 106 64L83 80Q84 70 137 52C161 34 106 80 136 49L176 2L132 72L159 47L148 63L180 51M172 75Q227 45 255 4L200 74L267 44Q235 81 284 43Q251 89 322 9C339 -9 264 99 324 46L362 5Q287 89 355 50Q354 64 330 59L387 48Q362 68 396 45L415 46"/>
          <path d="M167 24Q239 13 350 17M188 48 283 36"/>
        </svg>
        <b>Dr. Magda Fuller</b>
      </div>
    </aside>
    <footer>
      <span class="folio"></span>
      <button class="forward" data-intent="commit" aria-keyshortcuts="Space Enter ArrowRight" autofocus>
        <span></span><kbd>Space</kbd><svg><use href="#arrow"/></svg>
      </button>
    </footer>`
  const previous = scene.querySelector<HTMLButtonElement>('.previous')!
  const skip = scene.querySelector<HTMLButtonElement>('.skip')!
  const forward = scene.querySelector<HTMLButtonElement>('.forward')!
  const article = scene.querySelector('article')!
  const folio = scene.querySelector<HTMLElement>('.folio')!
  const signatures = scene.querySelector<HTMLElement>('.signatures')!
  let page = 0
  let view: KeplerView | undefined
  let takeoff: number | undefined
  let closing = false
  let loaded = false
  // Load during the opening pages. Fast readers can skip at any time.
  const orbit = kepler(fx, fx.steel, () => {
    loaded = true
    if (view) invalidate()
  })
  function finish() {
    closing = true
    invalidate()
  }
  function show(index: number) {
    page = index
    const { shot, text } = pages[page]
    scene.dataset.shot = shot
    view = shot === 'offer' || shot === 'beam' || shot === 'planet' ? shot : undefined
    if (view) invalidate()
    else scene.removeAttribute('data-orbit')
    signatures.hidden = shot === 'letter'
    previous.hidden = page === 0
    if (previous.hidden && document.activeElement === previous) forward.focus()
    article.innerHTML = text
    folio.textContent = `0${page + 1} / 0${pages.length}`
    forward.querySelector('span')!.textContent =
      page === pages.length - 1 ? 'Enter chamber' : 'Next'
  }
  function step(delta: number) {
    if (page === 0 && delta < 0) return
    sound('contact', 0.1)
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
      if (!event.repeat)
        (event.key === 'Enter' && event.target instanceof HTMLButtonElement
          ? event.target
          : forward
        ).click()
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
      sound('drift-low')
    }
    const flight = takeoff == null ? 0 : MathUtils.clamp((now - takeoff) / 5600, 0, 1)
    // Uncover the canvas on the frame that draws the lab, including on Skip.
    if (closing || flight >= 1) {
      orbit.dispose()
      scene.close()
      scene.remove()
      onFinish()
      return
    }
    if (!view || !loaded) return 'page'
    orbit.draw(renderer, w, h, now, view, flight)
    scene.toggleAttribute('data-orbit', true)
    if (flight > 0.84)
      scene.style.backgroundColor = 'rgb(0 0 0 / ' + MathUtils.smoothstep(flight, 0.84, 1) + ')'
    return 'space'
  }
}
