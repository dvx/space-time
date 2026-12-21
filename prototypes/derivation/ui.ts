interface Elements {
  chamber: HTMLCanvasElement
  labels: HTMLDivElement
  dialog: HTMLDialogElement
  close: HTMLButtonElement
  dialogBody: HTMLDivElement
  settings: HTMLDivElement
  loading: HTMLDivElement
}
export function $<K extends keyof Elements>(id: K): Elements[K] {
  const element = document.getElementById(id)
  if (!element) throw new Error('Missing prototype element: ' + id)
  return element as Elements[K]
}
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', txt = '') {
  const e = document.createElement(tag)
  e.className = cls
  e.textContent = txt
  return e
}
const dialog = $('dialog')
$('close').onclick = () => dialog.close()
dialog.onclick = (e) => {
  if (
    (e.target === dialog && e.clientX < dialog.getBoundingClientRect().left) ||
    (e.target === dialog && e.clientX > dialog.getBoundingClientRect().right)
  )
    dialog.close()
}
export function modal(title: string, html = '') {
  const body = $('dialogBody')
  if ($('settings').parentElement === body) {
    $('settings').hidden = true
    document.body.append($('settings'))
  }
  dialog.querySelector('h2')!.textContent = title
  body.innerHTML = html
  if (!dialog.open) dialog.showModal()
  return body
}
export function action(body: HTMLElement, label: string, cb: () => void, cls = 'primary') {
  const b = el('button', cls, label)
  b.onclick = () => {
    dialog.close()
    cb()
  }
  body.append(b)
  return b
}
export function guide() {
  const d = modal(
    'Field guide',
    `
  <h3>Inside the chamber</h3>
  <p>Drag a particle onto the glowing section of the track. Add a second particle or use the first alone. Select <strong>Run</strong> and inspect the bright ends in ATLAS. Extract one product. Click a staged particle to remove it.</p>
  <h3>Branching tracks</h3>
  <p>Click a sample or a target to inspect it. Select a component and use <strong>Set target</strong> to try to produce it. Each new track moves its parent up. You can borrow any sample from an open parent.</p>
  <p><strong>Construct resonance</strong> gives you the nucleus. Recover the satellite to close the cyan track. You can leave an assumed particle unused.</p>
  <p><strong>Annihilation</strong> gives you the opposite of your target. Collide a particle and its inverse to close the red track. Look for the eclipse in ATLAS.</p>
  <h3>Follow the derivation</h3>
  <p>Drag the chamber to the right to see earlier collisions. Drag a product from an open track to bring a copy forward. Closed tracks retain a record of their particles, but only the result crosses the junction.</p>
  <p>Scroll or drag to follow the track. Home and End jump to either end. Use the arrow keys to step, Space to run, H for a hint and Ctrl Z to undo.</p>
  <h3>Audio</h3>`,
  )
  $('settings').hidden = false
  d.append($('settings'))
  const credit = el('div', 'credit')
  credit.innerHTML =
    'Music by <a href="https://www.scottbuckley.com.au/library/tears-in-rain/" target="_blank" rel="noopener">Scott Buckley, Tears in Rain</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a><br><a href="/sources.txt" target="_blank">Model and asset credits</a>'
  d.append(credit)
}
