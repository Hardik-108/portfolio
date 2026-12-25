import { gsap } from 'gsap'
import { audioLead } from './intro.json'

const entryKey = 'hardik.portfolioEntered'
let enteredThisVisit = false

export function alreadyEntered() {
  // Rotating back to landscape remounts Hero in the same document.
  if (enteredThisVisit) return true
  const [navigation] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
  try {
    // Opening a link starts a fresh visit, even if the opener copied sessionStorage.
    if (navigation?.type === 'navigate') sessionStorage.removeItem(entryKey)
    return sessionStorage.getItem(entryKey) === 'true'
  } catch {
    return false
  }
}

export function prepareIntro(intro: gsap.core.Timeline, enter: HTMLButtonElement) {
  const sound = new Audio('/sfx/portfolio.wav')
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
    intro.play(0)
    sound.addEventListener('timeupdate', sync)
  }

  function release() {
    window.clearTimeout(timeout)
    gsap.ticker.remove(beginOnAudioClock)
    sound.removeEventListener('timeupdate', sync)
    intro.timeScale(1).play()
  }

  async function start() {
    enteredThisVisit = true
    enter.hidden = true
    try {
      sessionStorage.setItem(entryKey, 'true')
    } catch { /* Entry still works if storage is unavailable. */ }
    sound.addEventListener('ended', release)
    sound.addEventListener('pause', release)
    sound.addEventListener('error', release)
    timeout = window.setTimeout(() => {
      sound.pause()
      release()
    }, 2000)
    try {
      await sound.play()
      if (disposed || sound.paused) return
      gsap.ticker.add(beginOnAudioClock)
    } catch {
      if (!disposed) release()
    }
  }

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
    sound.pause()
  }
}
