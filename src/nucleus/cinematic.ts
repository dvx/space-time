import type { WebGLRenderer } from 'three'
import type { Session } from './session'
import { $ } from './ui/dom'
import { finishLoading, loading, loadingStage, loadScene } from './ui/loading'

// An idle scene waits for input. A drawn frame requests the next frame.
// Finishing returns control to the destination in the same paint.
export type CinematicFrame = (
  renderer: WebGLRenderer, width: number, height: number, now: number,
) => 'idle' | 'drawn' | void

export interface ActiveCinematic {
  draw: CinematicFrame
  stop(): void
}

export interface Cinematic {
  prepare?(renderer: WebGLRenderer, width: number, height: number): Promise<void>
  start(invalidate: () => void, finish: () => void): ActiveCinematic
  dispose(): void
}

interface CinematicModule {
  loadCinematic(fx: Session['fx']): Promise<Cinematic>
}

// Import on entry, then load and warm the complete scene behind Pulse.
// Only start() may open UI, play sound or start a playback clock.
export function playCinematic(
  s: Session,
  name: string,
  load: () => Promise<CinematicModule>,
  onFinish: () => void,
) {
  if (loading() || s.cinematic) return
  s.ready = false
  void loadScene(name, async () => {
    const module = await load()
    const scene = await module.loadCinematic(s.fx)
    try {
      if (scene.prepare) {
        await loadingStage('Compiling ' + name + ' shaders')
        await scene.prepare(s.renderer, s.w, s.h)
      }
      await finishLoading(s.renderer)
    } catch (error) {
      scene.dispose()
      throw error
    }

    return () => {
      s.ready = true
      $('mainMenu').disabled = false
      // Leaving for the title must release the scene without entering its destination.
      function stop() {
        s.cinematic = undefined
        playback.stop()
        scene.dispose()
        s.last = performance.now()
      }
      const playback = scene.start(s.hooks.invalidate, () => {
        stop()
        onFinish()
        s.hooks.invalidate()
      })
      s.cinematic = { draw: playback.draw, stop }
      s.hooks.invalidate()
    }
  })
}
