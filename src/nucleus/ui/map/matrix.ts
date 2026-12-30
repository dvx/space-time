import { particleName } from '@game/particle-names'
import type { Entry } from '../../campaign/levels'
import { element } from '../dom'
import { logicFlow } from './logic-flow'
import { leaveImprint, mountTube, tubePosition } from './tube'

export function createMatrix(map: HTMLElement) {
  mountTube(map)
  const board = element('div', null, 'matrix-flow')
  map.querySelector('.map-record')!.prepend(board)
  const fit = new ResizeObserver((entries) => {
    for (const { target, contentRect } of entries) {
      const ink = target as HTMLElement
      if (contentRect.width)
        ink.style.scale = String(
          Math.min(1, (ink.parentElement!.clientWidth - 6) / contentRect.width),
        )
    }
  })
  let timer: number
  let cells: SVGRectElement[] = []

  function pulse() {
    timer = window.setTimeout(pulse, 1200 + Math.random() * 1300)
    if (document.hidden || !cells.length) return
    const slot = cells[Math.floor(Math.random() * cells.length)]
    const flash = { fill: getComputedStyle(board).getPropertyValue('--signal'), opacity: 0.95 }
    slot.animate([{}, { ...flash, offset: 0.08 }, { ...flash, opacity: 0.5, offset: 0.32 }, {}], {
      duration: 420 + Math.random() * 320,
    })
  }

  function clear() {
    clearTimeout(timer)
    fit.disconnect()
    cells = []
    board.replaceChildren()
  }

  function show(entry: Entry) {
    const previous = board.querySelector<SVGSVGElement>('.drawing')
    clear()
    const { svg, ports } = logicFlow(entry)
    board.innerHTML = `<svg class="drawing eu-flow" viewBox="-150 -75 1050 310" aria-hidden="true">${svg}</svg>`
    for (const { x, y, width, role, key } of ports) {
      const tag = element('span', null, 'port-name ' + role)
      tag.style.cssText = `left:${x}px;top:${y}px;width:${width}px;--tube-position:${tubePosition(x, y)}`
      const ink = element('span', particleName(key), 'ink')
      tag.append(ink)
      board.append(tag)
      fit.observe(ink)
    }
    cells = Array.from(
      board.querySelectorAll<SVGRectElement>('.eu-flow-cell:is(.filled,.blank)'),
    ).filter((c) => c.y.baseVal.value >= 0 && c.y.baseVal.value + c.height.baseVal.value <= 160)
    if (previous) leaveImprint(board, previous)
    timer = window.setTimeout(pulse, 1600)
  }

  return { show, clear }
}
