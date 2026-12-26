import { $, element } from './dom'

export function createPickArrows(step: (direction: -1 | 1) => void) {
  const stage = $('stage')
  function arrow(direction: -1 | 1) {
    const button = element('button', null, 'pickArrow')
    button.type = 'button'
    button.dataset.intent = 'neutral'
    button.setAttribute('aria-label', direction === -1 ? 'Previous result' : 'Next result')
    button.setAttribute('aria-keyshortcuts', direction === -1 ? 'ArrowLeft' : 'ArrowRight')
    button.hidden = true
    button.onclick = () => step(direction)
    stage.append(button)
    return button
  }

  const previous = arrow(-1)
  const next = arrow(1)
  stage.addEventListener('pointermove', (event) => {
    if (previous.hidden) return
    const near = Math.abs(event.clientY - innerHeight / 2) < innerHeight * 0.16
    previous.classList.toggle('near', near && event.clientX < innerWidth * 0.1)
    next.classList.toggle('near', near && event.clientX > innerWidth * 0.9)
  })

  return (visible: boolean) => {
    if (previous.hidden === !visible) return
    previous.hidden = next.hidden = !visible
    previous.classList.remove('near')
    next.classList.remove('near')
  }
}
