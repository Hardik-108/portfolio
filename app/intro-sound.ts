import { gsap } from 'gsap'
import { audioLead } from './intro.json'
import { markEntered, takeIntroSound } from './intro-preload'

export function prepareIntro(intro: gsap.core.Timeline, enter: HTMLButtonElement) {
  const sound = takeIntroSound()
  let disposed = false
  let timeout: number | undefined

  function sync() {
    // Correct small clock differences gradually. Never rewind a moving letter.
    const drift = sound.currentTime - audioLead - intro.time()
    if (drift > .15) intro.time(sound.currentTime - audioLead, false)
    intro.timeScale(Math.abs(drift) < .02 ? 1 : 1 + gsap.utils.clamp(-.06, .06, drift))
  }

  function beginOnAudioClock() {
    // play() can resolve before the device starts advancing its playback clock.
    if (sound.currentTime < audioLead) return
    gsap.ticker.remove(beginOnAudioClock)
    window.clearTimeout(timeout)
    enter.hidden = true
    intro.play(0)
    sound.addEventListener('timeupdate', sync)
  }

  function release() {
    window.clearTimeout(timeout)
    gsap.ticker.remove(beginOnAudioClock)
    sound.removeEventListener('timeupdate', sync)
    enter.hidden = true
    intro.timeScale(1).play()
  }

  async function start() {
    markEntered()
    // Keep the artwork visible while the browser buffers on a slow connection.
    enter.disabled = true
    enter.setAttribute('aria-busy', 'true')
    sound.addEventListener('ended', release)
    sound.addEventListener('pause', release)
    sound.addEventListener('error', release)
    // With <source> children, some browsers leave play() pending when
    // every format fails. A failed preload may also predate the click.
    if (sound.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) {
      release()
      return
    }
    sound.lastElementChild?.addEventListener('error', release)
    timeout = window.setTimeout(() => {
      sound.pause()
      release()
    }, 8000)
    try {
      await sound.play()
      if (disposed || sound.paused) return
      gsap.ticker.add(beginOnAudioClock)
    } catch {
      if (!disposed) release()
    }
  }

  enter.disabled = false
  enter.removeAttribute('aria-busy')
  enter.hidden = false
  enter.addEventListener('click', start, { once: true })

  return () => {
    disposed = true
    window.clearTimeout(timeout)
    gsap.ticker.remove(beginOnAudioClock)
    sound.removeEventListener('timeupdate', sync)
    enter.removeEventListener('click', start)
    enter.hidden = true
    sound.removeEventListener('ended', release)
    sound.removeEventListener('pause', release)
    sound.removeEventListener('error', release)
    sound.lastElementChild?.removeEventListener('error', release)
    sound.pause()
  }
}
