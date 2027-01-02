import type { WebGLRenderer } from 'three'
import type { Session } from './session'
import { mountCinematic } from './ui/cinematic-controls'
import { $, element } from './ui/dom'
import { finishLoading, loading, loadingStage, loadScene } from './ui/loading'

// An idle scene waits for input. A drawn frame requests the next frame.
// Finishing returns control to the destination in the same paint.
type Frame = [renderer: WebGLRenderer, width: number, height: number, now: number]
export type CinematicFrame = (...args: [...Frame, paused: boolean]) => 'idle' | 'drawn' | 'finished'

export interface ActiveCinematic {
  draw(...args: Frame): 'idle' | 'drawn' | void
  stop(): void
}

export interface Playback {
  surface: HTMLElementTagNameMap['ui-dialog-content']
  invalidate(): void
  finish(): void
}

export interface Cinematic {
  prepare?(renderer: WebGLRenderer, width: number, height: number): Promise<void>
  start(player: Playback): {
    draw: CinematicFrame
    setPaused?(paused: boolean): void
    stop(): void
  }
  dispose(): void
}

export interface Recording {
  title: string
  load(): Promise<{ loadCinematic(fx: Session['fx']): Promise<Cinematic> }>
}

// Archive order is declaration order. Import each scene only when requested.
export const recordings = {
  arrival: { title: 'Arrival', load: () => import('./ui/berkeley') },
} satisfies Record<string, Recording>

// Import on entry, then load and warm the complete scene behind Pulse.
// Only start() may open UI, play sound or start a playback clock.
export function playCinematic(s: Session, recording: Recording, onFinish: () => void) {
  if (loading() || s.cinematic) return
  s.ready = false
  void loadScene(recording.title, async () => {
    const module = await recording.load()
    const scene = await module.loadCinematic(s.fx)
    try {
      if (scene.prepare) {
        await loadingStage('Compiling ' + recording.title + ' shaders')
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
      const surface = element('ui-dialog-content')
      surface.setAttribute('aria-label', recording.title)
      const { invalidate } = s.hooks
      let ending = false
      function finish() {
        ending = true
        invalidate()
      }
      const playback = scene.start({ surface, invalidate, finish })
      const controls = mountCinematic(surface, finish, (paused) => {
        playback.setPaused?.(paused)
        if (!paused) invalidate()
      })

      // Leaving for the title must release the scene without entering its destination.
      function stop() {
        s.cinematic = undefined
        controls.dispose()
        playback.stop()
        scene.dispose()
        s.last = performance.now()
      }
      s.cinematic = {
        stop,
        draw(renderer, w, h, timestamp) {
          const { paused } = controls
          const result = ending
            ? 'finished'
            : playback.draw(renderer, w, h, controls.time(timestamp), paused)
          if (paused) return 'idle'
          if (result !== 'finished') return result
          stop()
          onFinish()
          invalidate()
        },
      }
      invalidate()
    }
  })
}
