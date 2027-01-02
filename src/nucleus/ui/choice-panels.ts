import { utils } from 'animejs'
import { $, bindMagneticPull, element } from './dom'

function streak(panel: HTMLElement, across: boolean, delay = 0) {
  const bounds = panel.getBoundingClientRect()
  const face = panel.querySelector<HTMLElement>('.choiceFace')!
  const side = Math.random() < 0.5 ? -1 : 1
  const direction = Math.random() < 0.5 ? -1 : 1
  // The lesson panel sits over the tray. Its center can be well below mid-screen.
  const center = across ? bounds.left + bounds.width / 2 : bounds.top + bounds.height / 2
  const offset = (side * (across ? face.offsetHeight : face.offsetWidth)) / 2
  const screen = across ? innerWidth : innerHeight
  const start = (direction > 0 ? -18 : screen + 18) - center
  const transit = utils.random(370, 495) * (across ? 1.22 : 1)
  const fade = utils.random(1520, 1950)
  // Moving the gradient at the tip's speed gives each point the same fade time.
  const distance = screen + 36
  const trail = (distance * fade) / transit
  const ray = element('i', null, 'choiceStreak')
  ray.setAttribute('aria-hidden', 'true')
  ray.style.setProperty('--length', 'calc(' + utils.random(99, 212) + ' * var(--ui))')
  ray.style.setProperty('--trail', trail + 'px')
  ray.style.setProperty('--outside', side < 0 ? '0px' : 'var(--ui)')
  panel.append(ray)

  const position = (p: number) =>
    across
      ? `translate(${p}px, ${offset}px) rotate(90deg) scaleY(${-direction})`
      : `translate(${offset}px, ${p}px) scaleY(${direction})`
  const flight = ray.animate(
    { transform: [position(start), position(start + direction * (distance + trail))] },
    { duration: transit + fade, delay, fill: 'both' },
  )
  flight.onfinish = () => ray.remove()
}

export function bindChoicePanels() {
  // A warning can open over an already completed experiment.
  const panels = [document.querySelector('ui-alert-dialog-content')!, $('completion')]
  let active: HTMLElement | undefined
  let timer: number

  function pass() {
    if (!active) return
    if (active.checkVisibility() && !active.querySelector('.choiceStreak')) {
      const across = Math.random() < 0.5
      streak(active, across)
      if (Math.random() < 0.45) streak(active, !across, utils.random(0, 75))
    }
    timer = window.setTimeout(pass, utils.random(3550, 7900))
  }

  function sync() {
    const next = document.hidden
      ? undefined
      : panels.find((panel) => !panel.hidden && !panel.hasAttribute('data-ending-style'))
    if (next === active) return
    clearTimeout(timer)
    if (active) {
      active.querySelector<HTMLElement>('.choiceFace')!.style.removeProperty('translate')
      // The SDK waits for descendant animations. Let the rays fly through the
      // panel's short exit fade, then release the dialog with it.
      for (const ray of active.querySelectorAll('.choiceStreak')) {
        const [flight] = ray.getAnimations()
        const effect = flight?.effect
        if (!effect) continue
        const { endTime, localTime } = effect.getComputedTiming()
        effect.updateTiming({ endDelay: Math.min(0, Number(localTime) + 140 - Number(endTime)) })
      }
    }
    active = next
    if (active) timer = window.setTimeout(pass, utils.random(580, 2050))
  }

  const observer = new MutationObserver(sync)
  for (const panel of panels) {
    bindMagneticPull(panel, panel.querySelector<HTMLElement>('.choiceFace')!)
    observer.observe(panel, { attributeFilter: ['hidden', 'data-ending-style'] })
  }
  document.addEventListener('visibilitychange', sync)
  sync()
}
