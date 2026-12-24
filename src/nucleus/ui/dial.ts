// Segment profiles adapted from EVA-UI by Soham Waychal (MIT).
const segments = [
  '8,2 48,2 40,14 16,14',
  '51,5 54,10 54,46 47,49 41,42 42,16',
  '47,51 54,54 54,90 51,95 42,84 41,58',
  '16,86 40,86 48,98 8,98',
  '9,51 15,58 14,84 5,95 2,90 2,54',
  '5,5 14,16 15,42 9,49 2,46 2,10',
  '11,50 18,43 38,43 45,50 38,57 18,57',
]
const masks = [63, 6, 91, 79, 102, 109, 125, 7, 127, 111]
export function clock() {
  const root = document.querySelector('#clock')!

  const shapes = [0, 64, 147, 201].map((x, i) => {
    const f = i < 2 ? 1 : 0.82
    return (
      '<g transform="translate(' +
      x +
      ' ' +
      (i < 2 ? 0 : 16) +
      ') scale(' +
      f +
      ')">' +
      segments.map((points) => '<polygon points="' + points + '"/>').join('') +
      '</g>'
    )
  })
  const digits = document.querySelector('#digits')!
  digits.innerHTML =
    '<svg viewBox="0 0 265 106"><g transform="translate(10 2) skewX(-5)">' +
    shapes.join('') +
    '<circle class="eu-7seg-on" cx="132" cy="92" r="6"/></g></svg>'
  const polys = [...digits.querySelectorAll('polygon')]
  let prev = '',
    last: number | undefined
  return (seconds: number, phase: number) => {
    const text = String(Math.round(Math.max(seconds, 0) * 100)).padStart(4, '0')
    for (let i = 0; i < 4; i++)
      if (text[i] !== prev[i]) {
        for (let j = 0; j < 7; j++)
          polys[7 * i + j].setAttribute(
            'class',
            masks[Number(text[i])] & (1 << j) ? 'eu-7seg-on' : 'eu-7seg-off',
          )
      }
    prev = text
    if (last === phase) return
    last = phase
    root.classList.toggle('lit', phase >= 0 && phase <= 2)
  }
}
