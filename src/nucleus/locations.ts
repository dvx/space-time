import { staticDepth } from '@render/depth'
import { focusPass } from '@render/focus'
import { installVessel } from '@render/vessel'
import { makeGuides } from './chamber/guides'
import { makeTracks } from './chamber/tracks'
import type { createQuarters } from './quarters/view'
import type { Session } from './session'

// The chamber can stay parked between visits. The window has a heavier
// exterior, so release it when leaving home. Only the active view draws.
export function locations(s: Session) {
  let quarters: Awaited<ReturnType<typeof createQuarters>> | undefined

  async function home() {
    if (quarters) return
    const { createQuarters } = await import('./quarters/view')
    quarters = await createQuarters(s.renderer, s.fx)
  }

  async function lab() {
    quarters?.dispose()
    quarters = undefined
    if (s.vessel) return
    s.vessel = await installVessel(s.scene, s.renderer, s.fx)
    s.softNow = s.vessel.soft
    s.cache = staticDepth(s.renderer, s.scene, s.camera)
    s.focus = focusPass(s.renderer, s.scene, s.camera)
    s.cues = makeGuides(s.scene, s.fx)
    s.tracks = makeTracks(s.scene, s.camera)
  }

  function drawHome(dt: number) {
    quarters?.draw(s.w, s.h, s.mouse, dt)
  }

  return { home, lab, drawHome }
}
