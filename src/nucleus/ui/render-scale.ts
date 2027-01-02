import '@ui-sdk/web/slider'
import type { WebGLRenderer } from 'three'

const key = 'spacetime.renderScale'
export const renderScale =
  document.querySelector<HTMLElementTagNameMap['ui-slider']>('#renderScale')!
renderScale.format = (value) => value + '%'
try {
  const saved = Number(localStorage.getItem(key))
  if (saved >= Number(renderScale.min) && saved <= Number(renderScale.max))
    renderScale.value = saved
} catch {}

// Commit once per drag so the GPU doesn't reallocate every intermediate size.
renderScale.addEventListener('valuecommit', ({ detail }) => {
  try {
    localStorage.setItem(key, String(detail.value))
  } catch {}
})

// Keep the camera, hit targets and DOM in CSS pixels. Each renderer retains
// its original display density at 100%, including its high-DPI limit.
export function sizeScene(renderer: WebGLRenderer, width: number, height: number, maxDpr = 2) {
  const gl = renderer.getContext()
  const limit = Math.min(
    renderer.capabilities.maxTextureSize,
    gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),
  )
  const density = Math.min(maxDpr, devicePixelRatio || 1)
  const ratio = Math.min(
    (density * Number(renderScale.value)) / 100,
    limit / Math.max(width, height),
  )
  renderer.setDrawingBufferSize(width, height, ratio)
}
