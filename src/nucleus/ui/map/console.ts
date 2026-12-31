import { createTimeline, utils } from 'animejs'
import type { Entry, Kind } from '../../campaign/levels'
import { storyMarkup } from '../../story'
import { element } from '../dom'
import { iconOf, stateOf } from './circuit'
import { nextFact, nextTransmission, type Transmission } from './station-feed'

const bank: Record<Kind, string> = {
  required: 'MAIN',
  practice: 'RESEARCH',
  challenge: 'CHALLENGE',
}
const result = { Ready: 'OK', 'In progress': 'RESUME', Complete: 'DONE', Locked: 'LOCKED' }

const warning = [
  'Unauthorized system access prohibited.',
  'Do not enter collider sectors',
  'beyond your clearance.',
]

export function createConsole(panel: HTMLElement, signal: AbortSignal, seek: () => void) {
  const output = panel.querySelector<HTMLElement>('.map-output')!
  const announcement = panel.querySelector<HTMLElement>('.map-announcement')!
  const prompt = element('div', 'G:\\>', 'map-prompt')
  panel.ariaLabel = 'Station warning. ' + warning.join(' ')
  output.append(prompt)
  let group: Entry[] = []
  let online = false
  let pendingFacts = 0
  let printingFact = false
  let currentCommand: HTMLElement | undefined
  let typing: Animation | undefined
  let idle: number | undefined
  let sequence = createTimeline({ autoplay: false })

  function print(content: string | DocumentFragment, cls?: string) {
    const line = element('div', null, cls)
    line.append(content)
    output.insertBefore(line, prompt)
    if (output.childElementCount > 52) output.firstElementChild!.remove()
    seek()
    return line
  }

  function command(text: string, duration = 100) {
    const input = element('span', text)
    const line = print(prompt.textContent!, 'map-command')
    currentCommand = line
    line.append(input)
    prompt.hidden = true
    typing = input.animate([{ width: '0ch' }, { width: text.length + 'ch' }], {
      duration,
      easing: `steps(${text.length})`,
    })
    return line
  }

  function ready() {
    prompt.hidden = false
    printingFact = false
    if (pendingFacts) {
      pendingFacts--
      return transmit(nextFact())
    }
    idle = window.setTimeout(
      () => {
        if (document.hidden) ready()
        else transmit(nextTransmission())
      },
      utils.random(8000, 20000),
    )
  }

  function transmit({ command: text, lines, kind = 'report' }: Transmission) {
    const interrupted = prompt.hidden
    interrupt()
    const input = command(text, 180)
    if (interrupted) input.classList.add('map-interrupted')
    printingFact = kind === 'fact'
    const fact = kind === 'fact' ? lines.map(storyMarkup) : undefined
    const spoken = fact?.map((line) => line.textContent?.trim()).join(' ')
    sequence = createTimeline({
      autoplay: false,
      onComplete() {
        if (spoken) announcement.textContent = spoken
        ready()
      },
    })
    let t = 240
    for (const line of fact ?? lines) {
      sequence.call(() => print(line, 'map-' + kind), t)
      t += kind === 'radio' ? utils.random(630, 1080) : utils.random(75, 160)
    }
    sequence.play()
  }

  function connect(sector: boolean) {
    const { chapter, kind } = group[0]
    const id = String(chapter).padStart(2, '0')
    return command(`${sector ? 'SEEK' : 'MUX'} /S${id} /${bank[kind]}`, 85)
  }

  function read(entry: Entry) {
    const state = stateOf(entry)
    const line = print(entry.id.toUpperCase(), 'map-check')
    const icon = iconOf(entry)
    if (icon) {
      const mark = element('i', null, 'map-glyph')
      mark.dataset.icon = icon
      line.append(mark)
    }
    line.append(
      element('span', null, 'map-leader'),
      element('strong', result[state], state === 'Locked' ? 'map-locked' : undefined),
    )
    if (entry === group.at(-1)) ready()
  }

  // During power-up the cards can already be selected. Scan whichever set is
  // actually on screen once the firmware and its warning have printed.
  function scan() {
    online = true
    connect(true)
    sequence = createTimeline({ autoplay: false })
    group.forEach((entry, i) => sequence.call(() => read(entry), 120 + i * 42))
    sequence.play()
  }

  function boot() {
    const fill = element('span')
    const percent = element('span', '0%')
    const blocks = 28
    sequence
      .call(() => command('KEPLER /COLD', 145), 105)
      .call(() => print(' INIT BOOT SEQUENCE... ', 'map-init'), 280)
      .call(() => print('GAMMATOMICS CORP.   KEPLER OPERATING SYSTEM', 'map-os'), 350)
      .call(() => print('System release 3.14          Terminal KT-07'), 390)
      .call(() => print('Copyright (C) Gammatomics Corp.'), 430)
      .call(() => print('All rights reserved.'), 470)
      .call(() => print('  640K RAM    32K ROM    04 SERIAL PORTS', 'map-memory'), 540)
      .call(() => print('  FIRMWARE INITIALIZED'), 595)
      .call(() => print('WARNING', 'map-warning'), 660)
    warning.forEach((line, i) => sequence.call(() => print(line, 'map-clearance'), 710 + 45 * i))
    sequence
      .call(() => {
        prompt.textContent = 'G:\\KEPLER>'
        command('INIT SYSTEM')
      }, 975)
      .call(() => {
        const meter = print('', 'map-meter')
        meter.style.setProperty('--blocks', String(blocks))
        meter.append(fill)
      }, 1080)
      .call(() => print('LOADING', 'map-loading').append(percent), 1120)
    const pauseAt = utils.random(8, blocks - 5)
    let t = 1120
    for (let i = 1; i <= blocks; i++) {
      t += 16
      if (i === pauseAt) t += utils.random(75, 125)
      sequence.call(() => {
        fill.style.width = (100 * i) / blocks + '%'
        percent.textContent = Math.round((100 * i) / blocks) + '%'
      }, t)
    }
    sequence
      .call(() => command('SPOOL /R TAPE:04'), t + 90)
      .call(() => print(' TAPE 04     6250 BPI     READ ONLY'), t + 200)
      .call(() => print(' 4096 blocks copied.  0 errors.'), t + 240)
      .call(scan, t + 320)
      .play()
  }

  function interrupt() {
    window.clearTimeout(idle)
    typing?.cancel()
    sequence.cancel()
    printingFact = false
  }
  function stop() {
    online = false
    panel.removeEventListener('animationend', onSweep)
    interrupt()
  }
  function onSweep(event: AnimationEvent) {
    if (event.target !== panel || event.animationName !== 'map-write') return
    panel.removeEventListener('animationend', onSweep)
    boot()
  }
  panel.addEventListener('animationend', onSweep, { signal })
  signal.addEventListener('abort', stop, { once: true })

  return {
    fact() {
      // Keep the clearance warning and each requested fact intact during rapid clicks.
      if (!online || printingFact) pendingFacts++
      else transmit(nextFact())
    },
    load(entries: Entry[]) {
      const previous = group
      group = entries
      if (!previous.length || previous === entries) return
      // Each card and its printed status share one drive click.
      if (!online) return seek
      const interrupted = prompt.hidden
      interrupt()
      const line = connect(previous[0].chapter !== entries[0].chapter)
      if (interrupted) line.classList.add('map-interrupted')
      // A slow frame can deliver several animation starts out of order.
      // Count the reveals so the terminal always finishes on the last row.
      let next = 0
      return () => {
        if (online && currentCommand === line) read(entries[next++])
      }
    },
    shutdown() {
      stop()
      // An early Escape can close the map before the terminal has printed anything.
      if (currentCommand) command('EXIT', 140)
    },
  }
}
