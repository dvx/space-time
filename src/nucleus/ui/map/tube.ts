// The 768×178 window is centered over the 750×160 board.
const center = { x: 375, y: 80 }
const radius = { x: 384, y: 89 }

function bend(x: number, y: number) {
  const u = (x - center.x) / radius.x
  const v = (y - center.y) / radius.y
  return { dx: u * (13 * v * v - 3), dy: v * (14 * u * u - 1) }
}

// The SVG samples backwards. Find the source coordinate at the right edge of the glass.
const right = center.x + radius.x
export const tubeRight = right + bend(right, center.y).dx

export function tubePosition(x: number, y: number) {
  const { dx, dy } = bend(x, y)
  const tilt = (bend(x - 40, y).dy - bend(x + 40, y).dy) / 80
  return `translate(${-dx}px,${-dy}px) rotate(${tilt}rad)`
}

// Bake the static displacement field once. The SVG filter scales the red and
// green channels to 64px, with neutral displacement at half intensity.
function displacementMap() {
  const canvas = document.createElement('canvas')
  canvas.width = 480
  canvas.height = 130
  const context = canvas.getContext('2d')!
  const pixels = context.createImageData(canvas.width, canvas.height)
  const { data } = pixels
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const i = (y * canvas.width + x) * 4
      const { dx, dy } = bend(2 * x + 1 - 105, 2 * y + 1 - 50)
      data[i] = 255 * (0.5 + dx / 64)
      data[i + 1] = 255 * (0.5 + dy / 64)
      data[i + 3] = 255
    }
  }
  context.putImageData(pixels, 0, 0)
  return canvas.toDataURL()
}

let texture: string | undefined

export function mountTube(root: ParentNode) {
  texture ??= displacementMap()
  root.querySelector('#tube-map')!.setAttribute('href', texture)
}

// Only the last circuit lingers. Names and status always belong to the current card.
export function leaveImprint(board: HTMLElement, previous: SVGSVGElement) {
  previous.classList.add('imprint')
  board.append(previous)
  const fade = previous.animate(
    [{ opacity: 0.32 }, { opacity: 0.08, offset: 0.2 }, { opacity: 0 }],
    1350,
  )
  fade.onfinish = () => previous.remove()
}
