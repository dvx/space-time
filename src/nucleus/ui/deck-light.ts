import { MathUtils } from 'three'
import type { ConsoleLayout } from '../synth/workbench'
import './deck-light.css'

export function createDeckLight(deck: HTMLElement) {
  const faces = deck.querySelectorAll<HTMLElement>('.deck-key, .level-display')

  // Cache the start of each surface, including the centered Synth key's transform.
  // Pointer movement only updates the light, never measures the controls.
  const observer = new ResizeObserver(() => {
    const lefts = Array.from(faces, (face) => face.getBoundingClientRect().left)
    faces.forEach((face, i) => face.style.setProperty('--face-left', lefts[i] + 'px'))
  })
  observer.observe(deck)
  for (const face of faces) observer.observe(face)

  function clear() {
    deck.style.removeProperty('--light-x')
  }

  function move(event: PointerEvent, layout: ConsoleLayout) {
    const deckTop = layout.height - layout.deck
    const proximity = MathUtils.smoothstep(event.clientY, 0, deckTop)
    const glass = MathUtils.smoothstep(event.clientY, layout.height * 0.75, deckTop)
    deck.style.setProperty('--light-x', event.clientX + 'px')
    deck.style.setProperty('--light-strength', String(MathUtils.lerp(0.8, 1, proximity)))
    deck.style.setProperty('--glass-strength', String(MathUtils.lerp(0.05, 1, glass)))
  }

  return { move, clear }
}
