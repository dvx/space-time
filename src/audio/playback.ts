import '@ui-sdk/web/slider'
import '@ui-sdk/web/toggle'

// Effect credits are in assets/audio/lab/sources.txt. Music is credited in the Guide.
const sharedClips = {
  'station-on': 0.28,
  'station-off': 0.25,
  'station-neon': 0.25,
  'ballast-hum': 0.095,
  'drive-seek': 0.085,
  'carry-low': 0.08,
  'enter-low': 0.17,
  'leave-low': 0.156,
  'cloud-in': 0.145,
  'cloud-out': 0.13,
  'gate-in': 0.17,
  'gate-out': 0.15,
  'law-in': 0.14,
  'law-out': 0.115,
  'optical-shift': 0.15,
  'orbit-hum': 0.052,
  'settle-low': 0.25,
  'drift-low': 0.21,
  contact: 0.21,
  launch: 0.37,
  blackout: 0.56,
  impact: 0.74,
  annihilation: 0.76,
  extract: 0.25,
  victory: 0.24,
  'spin-up': 0.225,
  'spin-down': 0.184,
  'slide-up': 0.31,
  'slide-down': 0.3,
  wormhole: 0.42,
  'wormhole-in': 0.14,
  'wormhole-out': 0.11,
  'type-blip': 0.085,
  'ui-close': 0.16,
  'ui-step': 0.11,
}
const clips: Record<string, number> = {
  ...sharedClips,
  'cockpit-ambient': 0.22,
  'kepler-approach': 0.85,
}
interface Voice {
  cinematic: boolean
  detune?: AudioParam
  fadeTo?(gain: number, seconds: number): void
  setPaused(paused: boolean): void
  stop(): void
  adjust?(): void
}
const buffers = new Map<string, AudioBuffer>(),
  cinematicClips = new Set<string>(),
  channels = new Map<string, Voice>(),
  voices = new Set<Voice>()
const url = (id: string) =>
  '/assets/audio/lab/' + id + (id === 'victory' || id === 'kepler-approach' ? '.mp3' : '.ogg')
const score = document.querySelector<HTMLAudioElement>('#score')!
const control = document.querySelector<HTMLButtonElement>('#sound')!
const mute = control.closest('ui-toggle')!
const muteLabel = document.getElementById('muteLabel')!
const slider = document.querySelector<HTMLElementTagNameMap['ui-slider']>('#volume')!
const musicSlider = document.querySelector<HTMLElementTagNameMap['ui-slider']>('#musicVolume')!
let audio: AudioContext,
  effects: GainNode,
  muted = false
let volume = Number(slider.value),
  musicVolume = Number(musicSlider.value)
function savedVolume(key: string, fallback: number) {
  const value = localStorage.getItem(key)
  return value !== null && Number(value) >= 0 && Number(value) <= 100 ? Number(value) : fallback
}
function restorePreferences() {
  try {
    volume = savedVolume('spacetime.volume', volume)
    musicVolume = savedVolume('spacetime.musicVolume', musicVolume)
    muted = localStorage.getItem('spacetime.muted') === 'true'
  } catch {}
  slider.value = volume
  musicSlider.value = musicVolume
  mute.pressed = muted
  displayMute()
}
restorePreferences()
const gainFor = (value: number) => (muted ? 0 : (value / 100) ** 1.6)
const level = () => gainFor(volume)

// Seek once the browser knows the track length, without preloading a muted score.
const musicTimeKey = () => 'spacetime.musicTime.' + score.currentSrc
function restorePosition() {
  try {
    const time = Number(sessionStorage.getItem(musicTimeKey()))
    if (time > 0 && time < score.duration) score.currentTime = time
  } catch {}
}
score.addEventListener('loadedmetadata', restorePosition, { once: true })

// Keep the intro mix independent of the player's volume and the power-up fade.
let introGain = 1
let introTarget = 1
let introFrame = 0
function updateScoreVolume() {
  score.volume = fade * introGain * gainFor(musicVolume)
}
export function fadeMusicForFlight(inFlight: boolean) {
  const target = inFlight ? 0 : 1
  if (introTarget === target) return
  introTarget = target
  cancelAnimationFrame(introFrame)
  const from = introGain
  if (from === target) return
  const start = performance.now()
  function step(now: number) {
    const progress = Math.min(1, Math.max(0, (now - start) / 1200))
    introGain = from + (target - from) * progress
    updateScoreVolume()
    if (progress < 1) introFrame = requestAnimationFrame(step)
  }
  introFrame = requestAnimationFrame(step)
}

// Only the first three seconds of actual playback get the power-up fade.
let fade = 0,
  fadeFrame = 0
function fadeIn() {
  fadeFrame = 0
  if (score.paused || fade === 1) return
  fade = Math.min(1, score.currentTime / 3)
  updateScoreVolume()
  if (fade < 1) fadeFrame = requestAnimationFrame(fadeIn)
}
score.onplaying = () => {
  const track = [...score.querySelectorAll('source')].find((s) => s.src === score.currentSrc)
  if (track) musicSlider.title = track.title
  if (!fadeFrame) fadeIn()
}
function syncScore() {
  if (document.hidden || muted || !musicVolume) {
    if (!score.paused) score.pause()
    return
  }
  updateScoreVolume()
  // If autoplay is blocked, unlock() retries on the first click or keypress.
  if (score.paused) score.play().catch(() => {})
}
document.addEventListener('visibilitychange', syncScore)
window.addEventListener('pagehide', () => {
  score.pause()
  try {
    if (score.currentTime > 0) sessionStorage.setItem(musicTimeKey(), String(score.currentTime))
  } catch {}
})
window.addEventListener('pageshow', (event) => {
  if (event.persisted) {
    restorePreferences()
    restorePosition()
    if (effects) effects.gain.setTargetAtTime(level(), audio.currentTime, 0.008)
  }
  syncScore()
})
async function loadClip(context: BaseAudioContext, id: string) {
  try {
    const response = await fetch(url(id))
    buffers.set(id, await context.decodeAudioData(await response.arrayBuffer()))
    if (id === 'ballast-hum') syncBallast()
  } catch {
    // sound() can still use the native audio element if decoding failed.
  }
}

// A direct link can enter a cinematic before a gesture unlocks playback.
// Decode without starting audio and release the long recordings on exit.
export async function loadCinematicAudio(...ids: string[]) {
  if (!muted && window.AudioContext) {
    const context = audio ?? new OfflineAudioContext(2, 1, 44100)
    await Promise.all(ids.map((id) => loadClip(context, id)))
  }
  for (const id of ids) cinematicClips.add(id)
  return () => {
    for (const id of ids) {
      cinematicClips.delete(id)
      buffers.delete(id)
    }
  }
}

function prepare() {
  if (muted) return
  if (!audio) {
    if (!window.AudioContext) return
    audio = new AudioContext()
    effects = audio.createGain()
    effects.gain.value = level()
    effects.connect(audio.destination)
    for (const id of Object.keys(sharedClips)) void loadClip(audio, id)
  }
  if (audio.state === 'suspended') audio.resume().catch(() => {})
}
function unlock() {
  prepare()
  if (score.paused) syncScore()
}
document.addEventListener('pointerdown', unlock, true)
document.addEventListener('keydown', unlock, true)
function displayMute() {
  control.title = muted ? 'Unmute all audio' : 'Mute all audio'
  muteLabel.textContent = muted ? 'Unmute' : 'Mute'
}
function setLevel() {
  prepare()
  if (effects) effects.gain.setTargetAtTime(level(), audio.currentTime, 0.008)
  syncScore()
  for (const voice of voices) {
    if (muted && !voice.cinematic) voice.stop()
    else voice.adjust?.()
  }
  syncBallast()
}
function saveVolumes() {
  try {
    localStorage.setItem('spacetime.volume', String(volume))
    localStorage.setItem('spacetime.musicVolume', String(musicVolume))
  } catch {}
}
mute.addEventListener('pressedchange', ({ detail }) => {
  muted = detail.value
  displayMute()
  try {
    localStorage.setItem('spacetime.muted', String(muted))
  } catch {}
  setLevel()
  if (!muted) dropParticle(true)
})
for (const input of [slider, musicSlider]) {
  input.format = (value) => value + '%'
  input.addEventListener('valuecommit', saveVolumes)
}
slider.addEventListener('valuechange', ({ detail }) => {
  volume = Number(detail.value)
  setLevel()
})
musicSlider.addEventListener('valuechange', ({ detail }) => {
  musicVolume = Number(detail.value)
  setLevel()
})
slider.addEventListener('valuecommit', () => dropParticle(true))
export function sound(
  id: string,
  gain = clips[id],
  rate = id === 'extract' ? 0.81 : 1,
  loopFade = 0.082,
) {
  // Keep cinematic audio in sync even when the player starts muted.
  const cinematic = cinematicClips.has(id)
  if (!cinematic && (muted || !volume)) return
  // A slide or an exit can interrupt entry into a different kind of result.
  // Share one channel so only the latest movement is heard over the field.
  const inspection = /^(cloud|gate|law|wormhole)-(in|out)$/.test(id) || id === 'optical-shift'
  const orbit = id === 'orbit-hum'
  const loop = id === 'carry-low' || id === 'cockpit-ambient' || id === 'ballast-hum' || orbit
  const channel =
    inspection || id === 'enter-low' || id === 'leave-low'
      ? 'edge'
      : id === 'settle-low' || id === 'drift-low'
        ? 'release'
        : id === 'type-blip'
          ? 'type'
          : id === 'ui-close' || id === 'ui-step'
            ? id
            : id.split('-')[0]
  if (id === 'wormhole' || id === 'annihilation' || id === 'extract') channels.get('edge')?.stop()
  const exclusive =
    loop || ['station', 'spin', 'slide', 'contact', 'edge', 'release', 'wormhole'].includes(channel)
  if (exclusive) channels.get(channel)?.stop()
  let voice: Voice
  function ended() {
    voices.delete(voice)
    if (channels.get(channel) === voice) channels.delete(channel)
  }
  if (audio && buffers.has(id)) {
    const player = audio.createBufferSource(),
      mix = audio.createGain()
    player.buffer = buffers.get(id)!
    player.playbackRate.value = rate
    player.loop = loop
    const start = audio.currentTime
    const attack = orbit ? 0.14 : loopFade
    if (loop) {
      mix.gain.setValueAtTime(0, start)
      mix.gain.linearRampToValueAtTime(gain, start + attack)
    } else mix.gain.value = gain
    if (id === 'kepler-approach') {
      // The engine and radio share one recording. Lift the low rumble under the voices.
      const rumble = audio.createBiquadFilter()
      rumble.type = 'lowshelf'
      rumble.frequency.value = 140
      rumble.gain.value = 3
      player.connect(rumble).connect(mix)
    } else player.connect(mix)
    mix.connect(effects)
    voice = {
      cinematic,
      detune: player.detune,
      setPaused(paused) {
        if (!voices.has(voice)) return
        // Freeze this source and silence the held sample without suspending the mixer.
        player.playbackRate.value = paused ? 0 : rate
        if (paused) mix.disconnect()
        else mix.connect(effects)
      },
      fadeTo(target, seconds) {
        const t = audio.currentTime
        const current = mix.gain.value
        mix.gain.cancelScheduledValues(t)
        mix.gain.setValueAtTime(current, t)
        mix.gain.linearRampToValueAtTime(target, t + seconds)
      },
      stop() {
        const t = audio.currentTime,
          dt = orbit ? 0.32 : loop ? loopFade : 0.035
        // A quick drop can happen midway through the attack.
        const now = mix.gain.value
        mix.gain.cancelScheduledValues(t)
        mix.gain.setValueAtTime(now, t)
        mix.gain.linearRampToValueAtTime(0, t + dt)
        player.stop(t + dt + 0.005)
        ended()
      },
    }
    player.onended = ended
    player.start(start, loop ? Math.random() * player.buffer.duration : 0)
  } else {
    // Handle the first action while the Web Audio buffers are decoding.
    const clip = new Audio(url(id))
    clip.loop = loop
    clip.preservesPitch = false
    clip.playbackRate = rate
    function play() {
      clip.play().catch((error) => {
        // Pausing during buffering interrupts the pending play request.
        if (error.name !== 'AbortError') ended()
      })
    }
    voice = {
      cinematic,
      setPaused(paused) {
        if (!voices.has(voice) || clip.ended || paused === clip.paused) return
        if (paused) clip.pause()
        else play()
      },
      fadeTo(target) {
        gain = target
        voice.adjust!()
      },
      stop() {
        clip.pause()
        ended()
      },
      adjust() {
        clip.volume = gain * level()
      },
    }
    voice.adjust!()
    clip.onended = ended
    play()
  }
  voices.add(voice)
  if (exclusive) channels.set(channel, voice)
  return voice
}

// The selector can open before the first gesture unlocks audio. Bring up
// only the steady hum on unlock, unmute or return to the tab.
let ballastPowered = false
export function setBallast(powered: boolean) {
  ballastPowered = powered
  syncBallast()
}
function syncBallast() {
  const hum = channels.get('ballast')
  if (!ballastPowered || muted || !volume || document.hidden) hum?.stop()
  else if (!hum && buffers.has('ballast-hum')) sound('ballast-hum', undefined, 1, 0.5)
}
document.addEventListener('visibilitychange', syncBallast)

// Drag and keyboard orbit share one loop. Coast through short gaps in input,
// then let the tone settle back to its original pitch as it fades.
let orbitRelease: number | undefined
let lastTurn = 0
export function orbitMotion(radians: number) {
  if (muted || !volume || !buffers.has('orbit-hum') || !radians) return
  const now = audio.currentTime
  const speed = radians / Math.max(0.008, now - lastTurn)
  lastTurn = now
  if (!channels.has('orbit')) sound('orbit-hum')
  channels.get('orbit')?.detune?.setTargetAtTime(Math.min(180, speed * 45), now, 0.09)
  clearTimeout(orbitRelease)
  orbitRelease = window.setTimeout(() => {
    const hum = channels.get('orbit')
    hum?.detune?.setTargetAtTime(0, audio.currentTime, 0.1)
    hum?.stop()
  }, 110)
}

export function holdParticle() {
  sound('carry-low')
}
export function hoverDrop(inside: boolean) {
  sound(inside ? 'enter-low' : 'leave-low')
}
export function releaseParticle() {
  channels.get('carry')?.stop()
  channels.get('edge')?.stop()
}
export function dropParticle(inside: boolean) {
  sound(inside ? 'settle-low' : 'drift-low', undefined, 0.96 + Math.random() * 0.08)
}
