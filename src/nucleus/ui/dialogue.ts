import { sound } from '@audio/playback'
import { animate, splitText } from 'animejs'
import { element } from './dom'
import { transmission } from './transmission'
import { tutorialMarkup, tutorialText } from '../tutorial'
import { notationText } from '../tutorial/notation'
import story from '../tutorial/triggers.ink'
import './dialogue.css'

// The player's first-person narration ends with the flight to Kepler.
const profiles = {
  Fuller: '/assets/portraits/fuller.png',
  Voss: '/assets/portraits/voss.png',
}

export type Beat =
  | 'entry'
  | 'synth_opened'
  | 'rho_placed'
  | 'draft_done'
  | 'sample_ready'
  | 'sample_loaded'
  | 'pair_loaded'
  | 'wrong_sample'
  | 'boom_ready'
  | 'rho2'
  | 'bonds_ready'
  | 'target_hovered'
  | 'pion'
  | 'virtual_delta'
  | 'track_opened'
  | 'nested_opened'
  | 'nested_sigma'
  | 'nested_return'
  | 'bond_ready'
  | 'wormhole_ready'
  | 'wormhole_selected'
  | 'track_return'
  | 'theorem_complete'
  | 'shape_opened'
  | 'virtual_sigma'
  | 'tesseract'
  | 'tesseract_star'
  | 'tesseract_injected'
type Line = [speaker: keyof typeof profiles, text: string]

// Ink determines the order and speaker. Each line names a localized passage.
export function scene(id: string, beat: Beat) {
  const knot = id === 'common' ? id : 'lesson_' + id.replace('.', '_')
  if (!story.KnotContainerWithName(knot)?.namedContent.has(beat)) return
  story.ChoosePathString(knot + '.' + beat)
  const lines: Line[] = []
  let prompt: string | undefined
  while (story.canContinue) {
    const key = story.Continue()?.trim()
    if (!key) continue
    const speaker = story.currentTags?.[0]
    const text = tutorialText(id, key)
    if (speaker === 'AI') {
      if (prompt) throw new Error('Multiple AI prompts at ' + knot + '.' + beat)
      prompt = text
    } else if (speaker === 'Fuller' || speaker === 'Voss') lines.push([speaker, text])
    else throw new Error('Unknown Ink speaker at ' + knot + '.' + beat)
  }
  return { lines, prompt }
}

// Split the translated, formatted line into graphemes once. All the text
// participates in layout from the start, even before it becomes visible.
function revealLine(
  body: HTMLElement,
  speaker: keyof typeof profiles,
  onReady: () => void,
) {
  const split = splitText(body, { chars: true, words: false, accessible: false })
  // Include inline operator SVGs in document order alongside split characters
  // so symbols like ⚭ fade in at their exact position instead of showing early.
  const glyphs = [...body.querySelectorAll<Element>('[data-char], svg.p-sym')]
  let time = 0
  let spoken = 0
  const baseRate = speaker === 'Fuller' ? 1.06 : 0.91
  const timers: number[] = []
  const glyphDelay = new Map<Element, number>()
  const delays = glyphs.map((glyph) => {
    const start = time
    glyphDelay.set(glyph, start)
    const isSvg = glyph instanceof SVGSVGElement
    const char = isSvg ? '' : (glyph.textContent ?? '')
    time += 22
    if (/[.!?…。！？]/u.test(char)) time += 120
    else if (/[,，、]/u.test(char)) time += 65
    if (isSvg || (/\S/u.test(char) && !/[.!?…,:;—–-]/u.test(char))) {
      if (spoken % 2 === 0) {
        timers.push(
          setTimeout(() => {
            sound('type-blip', undefined, baseRate * (0.97 + Math.random() * 0.06))
          }, start),
        )
      }
      spoken++
    }
    return start
  })
  const shells = [...body.querySelectorAll<HTMLElement>('u')]
  const shellDelays = shells.map((u) => {
    const first = u.querySelector('[data-char], svg.p-sym')
    return (first && glyphDelay.get(first)) ?? 0
  })
  const stopAudio = () => {
    for (const id of timers) clearTimeout(id)
    timers.length = 0
  }
  const reveal = animate(glyphs, {
    opacity: [0, 1],
    delay: (_, i) => delays[i ?? 0],
    duration: 65,
    ease: 'linear',
    onComplete() {
      stopAudio()
      onReady()
    },
  })
  const revealShells = shells.length
    ? animate(shells, {
        borderBottomColor: ['rgba(255, 202, 92, 0)', 'rgba(255, 202, 92, 1)'],
        delay: (_, i) => shellDelays[i ?? 0],
        duration: 65,
        ease: 'linear',
      })
    : null
  return () => {
    stopAudio()
    reveal.cancel()
    revealShells?.cancel()
    split.revert()
  }
}

export function speak(lines: Line[], onDone?: () => void): void {
  if (!lines.length) return onDone?.()

  const panel = element('dialog', null, 'dialogue')
  panel.setAttribute('aria-label', tutorialText('common', 'dialogue'))
  panel.innerHTML = `
    <div class="transmission-body">
      <article>
        <div class="avatar"><img alt=""></div>
        <div class="copy"><strong></strong><div class="speech" aria-hidden="true"></div>
          <span class="transcript" aria-live="polite" aria-atomic="true"></span>
        </div>
      </article>
      <nav>
        <button class="skip" aria-keyshortcuts="Escape"><span></span> <kbd>Esc</kbd></button>
        <button class="forward" aria-keyshortcuts="Space Enter">
          <kbd>Space</kbd><svg aria-hidden="true"><use href="#arrow"/></svg>
        </button>
      </nav>
    </div>`
  const portrait = panel.querySelector('img')!
  const speech = panel.querySelector<HTMLElement>('.speech')!
  const speakerName = panel.querySelector('strong')!
  const transcript = panel.querySelector('.transcript')!
  const skip = panel.querySelector<HTMLButtonElement>('.skip')!
  skip.querySelector('span')!.textContent = tutorialText('common', 'skip')
  panel.querySelector('.forward')!.setAttribute('aria-label', tutorialText('common', 'continue'))
  const signal = transmission(panel)
  let reveal: (() => void) | undefined
  let index = 0

  function finishLine() {
    reveal?.()
    reveal = undefined
    panel.classList.remove('speaking')
    signal.settle()
  }
  function show([speaker, text]: Line) {
    panel.classList.add('speaking')
    panel.dataset.speaker = speaker
    portrait.src = profiles[speaker]
    speakerName.textContent = tutorialText('common', speaker)
    speech.replaceChildren(tutorialMarkup(text))
    transcript.textContent = speakerName.textContent + '. ' + notationText(speech)
    if (!panel.open) panel.showModal()
    signal.tune()
    reveal = revealLine(speech, speaker, finishLine)
  }
  panel.onclick = (event) => {
    event.stopPropagation()
    if (skip.contains(event.target as Node)) return panel.close()
    if (reveal) return finishLine()
    if (++index < lines.length) {
      sound('ui-step')
      show(lines[index])
    } else panel.close()
  }
  panel.onkeydown = (event) => {
    event.stopPropagation()
    if (event.altKey || event.metaKey || event.ctrlKey) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      if (!event.repeat) (event.target === skip ? skip : panel).click()
    }
  }
  panel.onkeyup = panel.onwheel = panel.onpointermove = (event: Event) => event.stopPropagation()
  panel.onclose = () => {
    reveal?.()
    signal.dispose()
    panel.remove()
    sound('ui-close')
    onDone?.()
  }
  document.body.append(panel)
  show(lines[0])
}
