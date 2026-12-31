import { staticDepth } from '@render/depth'
import { focusPass } from '@render/focus'
import { installVessel } from '@render/vessel'
import { makeGuides } from './chamber/guides'
import { makeTracks } from './chamber/tracks'
import { createQuarters } from './quarters/view'
import type { Session } from './session'
import { loadingStage } from './ui/loading'

// Keep both rooms on the gameplay renderer. Only the active room advances.
export function locations(s: Session) {
  let quarters: Awaited<ReturnType<typeof createQuarters>>

  async function prepare() {
    await loadingStage('Loading Lab models and textures')
    s.vessel = await installVessel(s.scene, s.renderer, s.fx)
    s.softNow = s.vessel.soft
    s.cache = staticDepth(s.renderer, s.scene, s.camera)
    s.focus = focusPass(s.renderer, s.scene, s.camera)
    s.cues = makeGuides(s.scene, s.fx)
    s.tracks = makeTracks(s.scene, s.camera)
    await loadingStage('Compiling Lab shaders')
    s.placeCamera()
    await s.renderer.compileAsync(s.scene, s.camera)
    s.renderer.render(s.scene, s.camera)

    await loadingStage('Loading Quarters models and textures')
    quarters = await createQuarters(s.renderer, s.fx, loadingStage)
  }

  function drawHome(dt: number) {
    quarters.draw(s.w, s.h, s.mouse, dt)
  }

  return { prepare, drawHome }
}
