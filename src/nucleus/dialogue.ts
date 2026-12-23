import { sound } from '@audio/playback'
import { element } from './dom'
import './dialogue.css'

// The physicist faces the other speakers. Private observations have no portrait.
const profiles = {
  Fuller: `
    <path d="M5 100l3-12q2-7 15-12l13-7 2-11-7-12C15 54 9 33 23 31 24 9 45 3 59 10q12 6 12 22l-1 6 5 9-5 2-1 5-2 1 1 3-3 5q-2 2-12-1l1 7 14 10q6 4 7 21Z"/>
    <path class="shadow" d="M22 37Q28 10 51 13q13 2 19 13L60 21Q57 29 43 38q-7-6-6 1t7 8l-6 10-7-13-7 2ZM61 36l8 1-4 2ZM41 53l12 8v6ZM26 76l10-6 17 25-16-14 1 7ZM53 70l6 6-4 14Z"/>`,
  Physicist: `
    <path d="M6 100l4-15q1-5 12-9l11-5 2-9-11 1-3-7-1-6-6-2 6-12-1-9-5 3 2-11 8-9 11-4 14 1 12 5 7 10 1 13-6 10-5 12 2 11 14 8q9 5 10 12l2 12Z"/>
    <path class="shadow" d="M19 24l7-11 14-5 19 7 7 12-3 11-8 12-5-4q6-2 5-9t-9 1l-6-11-13-4 4-4ZM22 37l9-2-6 4ZM35 61l11-6-12 12ZM24 77l9-5 4 20ZM42 89l18-21 9 7-16 10 5 2-17 11Z"/>`,
  Vosburg: `
    <path d="M4 100l3-15q1-6 12-10l15-6 2-14-8-10-5-12 1-14 7-9 8 1q12-8 25 0l6 7 1 11-1 8 7 11-7 2-1 9-7 10-10-5 1 7 18 8q6 3 8 21Z"/>
    <path class="shadow" d="M28 31l-1-10 7-8 9-2-6 4 7-1-7 5 9-2-4 8 4 11q-9-9-9 1t7 8l-6 10-8-15ZM53 31l17 2-2 3-9-1ZM52 42l9 6-5-1ZM45 48l8 7 12-5 6 3-10 1-9 6ZM26 75l8-6 13 12-5 12ZM50 80l4-9 6 8-7 12Z"/>
    <path fill="none" stroke="currentColor" stroke-width="2" d="M45 36h29l-3 8H59l-4-8"/>`,
}

export type Beat = 'entry' | 'draft' | 'rho2' | 'both' | 'pion' | 'return'
type Line = [speaker: keyof typeof profiles | null, text: string]

const script: Record<string, Partial<Record<Beat, Line[]>>> = {
  '0.01': {
    entry: [
      [
        null,
        'I’d had the entire trip to Kepler to figure out how to broach the subject of the letter with Dr. Fuller. As it turned out, the minute she sat me down in front of the accelerator I forgot all about it.',
      ],
      ['Fuller', 'I thought we’d start with Rho and Delta. Shall I give you both?'],
      [
        'Physicist',
        'Just Rho, if you don’t mind. I’d like to run it by itself before we start colliding things. Can I have a look at Delta, though?',
      ],
      ['Fuller', 'Sure. Pull it up in Synth.'],
    ],
    draft: [
      ['Physicist', 'Can I run the Delta?'],
      ['Fuller', 'You’d need an actual sample for that.'],
    ],
    rho2: [
      [
        null,
        'I’d sent one particle around the ring and had two red dots to show for it. At first glance they looked identical. On closer inspection, one of the two had a couple of very fine shells around it.',
      ],
      [null, '<em>Rho-2</em>, it read. Fair enough. Where was Rho-1?'],
    ],
  },
  '0.02': {
    entry: [
      ['Fuller', 'How does the sample compare with the draft?'],
      ['Physicist', 'Looks exactly like it. Let’s see what happens when it hits Rho.'],
    ],
    both: [
      ['Physicist', 'Rho and Delta. Delta and Rho. Does it make any difference which one I take?'],
      ['Fuller', 'Take the one with Rho first. We can find out.'],
    ],
  },
  '0.04': {
    entry: [
      [
        'Fuller',
        'Remember the other Bond we got out of the collision? See if you can make it out of the one you kept.',
      ],
    ],
  },
  '0.05': {
    entry: [
      [
        null,
        'Take a Rho and a Delta and stick them together and you’ve got a Bond. What if, instead, you put the Delta in orbit around the Rho?',
      ],
    ],
  },
  '0.06': {
    pion: [['Physicist', 'Can I get Delta out of this the same way I got it out of the Bond?']],
  },
  '0.08': {
    entry: [
      ['Vosburg', 'How would you make that satellite?'],
      ['Physicist', 'Give me a Delta and I’ll show you.'],
      ['Vosburg', 'I’ll give you a virtual one.'],
      ['Physicist', 'Can I actually collide it with my Rho?'],
      ['Vosburg', 'On the virtual track, sure. See what you can bring back.'],
    ],
    return: [
      [
        null,
        'There was a rather interesting catch to all of this. I’d managed to get my hands on a perfectly good Bond of Rho and Delta, albeit in orbit around a Delta. And what did I need to knock it out of orbit?',
      ],
      [null, 'A Delta, of course.'],
    ],
  },
  '0.09': {
    return: [
      [
        null,
        'Now, here’s the part I found particularly interesting. I could produce a Gamma (which consists, in its entirety, of two Rhos) starting with absolutely nothing. To get so much as a single Rho out of the damned thing, on the other hand, I’d have to put one in.',
      ],
    ],
  },
  '0.10': {
    entry: [['Fuller', 'What part of that experiment depended on the particle being Rho?']],
  },
}

export function speak(id: string, beat: Beat = 'entry', onDone?: () => void): void {
  const lines = script[id]?.[beat]
  if (!lines?.length) return onDone?.()

  const panel = element('dialog', null, 'dialogue')
  panel.setAttribute('aria-label', 'Dialogue')
  panel.innerHTML = `
    <article aria-live="polite" aria-atomic="true"></article>
    <nav>
      <button class="skip" aria-keyshortcuts="Escape">Skip <kbd>Esc</kbd></button>
      <button class="forward" aria-label="Continue" aria-keyshortcuts="Space Enter" autofocus>
        <kbd>Space</kbd><svg aria-hidden="true"><use href="#arrow"/></svg>
      </button>
    </nav>`
  const article = panel.querySelector('article')!
  const skip = panel.querySelector<HTMLButtonElement>('.skip')!
  let index = 0

  function show([speaker, text]: Line) {
    article.innerHTML = speaker
      ? `<svg viewBox="0 0 88 100" aria-hidden="true">${profiles[speaker]}</svg>
         <div><strong>${speaker}</strong>${text}</div>`
      : `<div>${text}</div>`
  }
  panel.onclick = (event) => {
    event.stopPropagation()
    if (skip.contains(event.target as Node)) return panel.close()
    sound('contact', 0.1)
    if (++index < lines.length) show(lines[index])
    else panel.close()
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
    panel.remove()
    onDone?.()
  }
  show(lines[0])
  document.body.append(panel)
  panel.showModal()
}
