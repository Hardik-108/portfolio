import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

let smoothScroll: Lenis | undefined

let timelineY: number | undefined

export function stopGalleryScroll() {
  smoothScroll?.reset()
}

// Explicit timeline seeks move the document without triggering a second scrub.
export function isTimelineScroll() {
  return timelineY === window.scrollY
}

export function jumpToTime(top: number) {
  // Let Lenis own the jump and emit a single ScrollTrigger update.
  if (smoothScroll && smoothScroll.targetScroll !== top) {
    timelineY = top
    smoothScroll.scrollTo(top, { immediate: true })
    timelineY = window.scrollY
    return
  }
  // An explicit seek can cancel inertia even when targeting its destination.
  window.scrollTo({ top, behavior: 'instant' })
  timelineY = window.scrollY
  smoothScroll?.reset()
  ScrollTrigger.update()
}

// Match the native scroll displacement directly throughout the handoff.
export function filmTransition(
  area: HTMLElement,
  panel: HTMLElement,
  setFilms: (active: boolean) => void,
) {
  const shorts = document.querySelector<HTMLElement>('#work .work-screen')!
  const tape = shorts.querySelector<HTMLElement>('.edit-timeline')!
  const frame = shorts.querySelector<HTMLElement>('.frames')!
  const film = panel.querySelector<HTMLElement>('.reel-window')!
  const frameScale = 1.8
  // Measure in layout coordinates so a refresh mid-scroll ignores animated transforms.
  const lift = () => film.offsetTop - tape.offsetTop - frame.offsetTop - frame.offsetHeight / 2
  const crop = () => Math.max(0, (film.offsetHeight - frame.offsetHeight * frameScale) / 2)
  const feed = { duration: 0.36, ease: 'power1.inOut' }
  const open = { duration: 0.28, ease: 'sine.inOut' }
  // Open the aperture and carry the perforations out along its edges.
  const aperture = gsap.timeline()
    .fromTo(
      film,
      { clipPath: () => 'inset(' + crop() + 'px 0px)' },
      { clipPath: 'inset(0px 0px)', ...open },
      0,
    )
    .fromTo(
      panel.querySelectorAll('.film-perfs'),
      { y: (i) => (i ? -crop() : crop()) },
      { y: 0, ...open },
      0,
    )
  const transition = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: area,
      start: 'top bottom',
      end: 'top top',
      scrub: true,
      invalidateOnRefresh: true,
      onUpdate: (self) => setFilms(self.progress >= 0.55),
      onRefresh: (self) => setFilms(self.progress >= 0.55),
    },
  })
  transition
    .to(shorts, { yPercent: 100, duration: 1, force3D: true }, 0)
    .fromTo(panel, { yPercent: -100 }, { yPercent: 0, duration: 1, force3D: true }, 0)
    .to(shorts, { pointerEvents: 'none', duration: 0 }, 0.01)
    .fromTo(panel, { pointerEvents: 'none' }, { pointerEvents: 'auto', duration: 0.01 }, 0.96)
    .to(shorts.querySelector('.reel-stage'), { yPercent: -18, opacity: 0, duration: 0.28 }, 0)
    .to(
      shorts.querySelectorAll('.wave, .ruler, .clip-name, .playhead'),
      { opacity: 0, duration: 0.18 },
      0,
    )
    .to(
      tape,
      {
        y: lift,
        scaleX: () => panel.clientWidth / tape.clientWidth,
        duration: 0.32,
        ease: 'sine.inOut',
      },
      0.04,
    )
    .to(
      shorts.querySelectorAll('.frames'),
      {
        scaleY: frameScale,
        duration: 0.24,
        ease: 'sine.inOut',
      },
      0.12,
    )

    // Feed both ends at identical speed, edge to edge under the same perforations.
    .fromTo(panel, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.06 }, 0.3)
    .to(tape, { x: () => -panel.clientWidth, ...feed }, 0.36)
    .fromTo(film, { xPercent: 100, yPercent: -50, y: 0 }, { xPercent: 0, ...feed }, 0.36)
    .to(shorts, { autoAlpha: 0, duration: 0.2 }, 0.72)
    .fromTo(panel, { '--film-light': 0 }, { '--film-light': 1, duration: 0.27 }, 0.73)

    .add(aperture, 0.72)
    .fromTo(panel, { '--film-controls': 0 }, { '--film-controls': 1, duration: 0.16 }, 0.84)
    .from(
      panel.querySelectorAll('.scene-heading, .film-details, .reel-arrow'),
      { opacity: 0, duration: 0.2, ease: 'power1.out' },
      0.8,
    )

  const rail = film.querySelector<HTMLElement>('.reel-rail')!
  return paceHandoff(transition.scrollTrigger!, shorts.parentElement!, rail, aperture)
}

function createShortsBoost() {
  const recent: { time: number; delta: number }[] = []
  return (delta: number, time: number, y: number, target: number, start: number, end: number) => {
    if (y < start || y > end || target < start || target > end) {
      recent.length = 0
      return delta
    }
    // Measure raw gesture travel, excluding Lenis inertia and any previous boost.
    while (recent.length && time - recent[0].time >= 65) recent.shift()
    if (recent.length && recent[0].delta * delta < 0) recent.length = 0
    recent.push({ time, delta })
    const distance = Math.abs(recent.reduce((sum, sample) => sum + sample.delta, 0))
    if (distance <= 240 || recent.length < 2) return delta

    // Ease into the boost and keep peak timeline speed steady on the shorter track.
    const ramp = Math.min(1, (distance - 240) / 320)
    const factor = 1 + 3 * ramp * ramp * (3 - 2 * ramp)
    // Only the original input can cross into another section.
    const room = delta > 0 ? end - target : target - start
    if (room <= Math.abs(delta)) return delta
    return Math.sign(delta) * Math.min(room, Math.abs(delta) * factor)
  }
}

// Wheel deltas are only a prediction. Track actual scroll travel too, since a
// trackpad fling can keep moving the page after wheel events stop being cancelable.
function paceHandoff(
  range: ScrollTrigger,
  work: HTMLElement,
  rail: HTMLElement,
  aperture: gsap.core.Timeline,
) {
  // Only the Shorts ↔ Films transition uses this timing, in either direction.
  const crossingMs = 1000
  let frame = 0
  let previous = 0
  let position = window.scrollY
  let target = position
  let lastY = position
  let lastInput = -Infinity
  let exiting = 0
  // Preview the existing filmstrip closing motion as the user pulls toward Shorts.
  // Keep the page at the first film until the pull is deliberate.
  const pull = { distance: 0 }
  const threshold = 96
  const firstFilm = rail.querySelector<HTMLElement>('.reel')!
  function previewPull() {
    aperture.progress(1 - 0.24 * pull.distance / threshold)
  }
  function clearPull() {
    gsap.killTweensOf(pull)
    if (!pull.distance) return
    pull.distance = 0
    aperture.progress(1)
  }
  function changingFilm() {
    return rail.getAnimations().some(animation =>
      animation instanceof CSSTransition && animation.transitionProperty === 'transform',
    )
  }

  function reset() {
    if (frame) cancelAnimationFrame(frame)
    frame = 0
    exiting = 0
    clearPull()
    lastY = window.scrollY
  }

  function render() {
    window.scrollTo({ top: position, behavior: 'instant' })
    lastY = window.scrollY
    ScrollTrigger.update()
  }

  function advance(now: number) {
    frame = 0
    const elapsed = Math.min(40, Math.max(0, now - previous))
    previous = now
    const step = ((range.end - range.start) * elapsed) / crossingMs
    const remaining = target - position
    position = Math.abs(remaining) <= step ? target : position + Math.sign(remaining) * step
    render()
    if (position !== target) frame = requestAnimationFrame(advance)
    else if (target === Math.round(range.end)) exiting = 1
    else if (target === Math.round(range.start)) exiting = -1
  }

  function travel(y: number, delta: number, event?: WheelEvent) {
    const start = Math.round(range.start)
    const end = Math.round(range.end)
    if (end <= start || !delta || document.documentElement.hasAttribute('data-intro-locked')) return
    const now = performance.now()
    // Absorb the tail of the same gesture, but let a new gesture leave the scene.
    if (exiting === Math.sign(delta) && now - lastInput < 120) {
      lastInput = now
      event?.preventDefault()
      if (!event) render()
      return
    }
    exiting = 0
    if (delta > 0 ? y >= end || y + delta <= start : y <= start || y + delta >= end) {
      if (frame) reset()
      return
    }

    event?.preventDefault()
    lastInput = now
    // Once committed, complete the crossing at a consistent speed.
    // Reversing changes the endpoint without restarting the animation.
    target = delta > 0 ? end : start
    if (!frame) {
      lenis.reset()
      position = Math.min(end, Math.max(start, y))
      previous = now
      frame = requestAnimationFrame(advance)
    }
    // Restore the last animated frame before the browser paints a native jump.
    if (Math.abs(window.scrollY - position) > 0.5) render()
  }

  // One wheel owner. Only the paced filmstrip interval bypasses Lenis smoothing.
  const boostShorts = createShortsBoost()
  const verticalLerp = 0.09
  const timelineLerp = 0.12
  let workStart = 0
  function measureWork() {
    workStart = Math.round(window.scrollY + work.getBoundingClientRect().top)
  }
  measureWork()
  ScrollTrigger.addEventListener('refresh', measureWork)
  const lenis = new Lenis({
    lerp: verticalLerp,
    autoRaf: false,
    virtualScroll(input) {
      const { event, deltaY } = input
      if (event.target instanceof Element && event.target.closest('.reel-viewer')) return false
      if (event.defaultPrevented || document.documentElement.hasAttribute('data-intro-locked')) return false
      if (event instanceof WheelEvent && !event.ctrlKey && !event.shiftKey && deltaY) {
        const y = window.scrollY
        const pending = lenis.isScrolling === 'smooth' ? lenis.targetScroll - y : 0
        const start = Math.round(range.start)
        const end = Math.round(range.end)
        if (deltaY > 0 && pull.distance) clearPull()
        if (!event.cancelable) return true
        if (!frame && deltaY < 0 && y >= end && lenis.targetScroll + deltaY <= end) {
          // Let the film change finish before interpreting input as a section change.
          // Clamp the destination, not the speed, so the approach still feels natural.
          if (firstFilm.dataset.column !== '0' || changingFilm()) {
            input.deltaY = Math.min(0, end - lenis.targetScroll)
            if (!input.deltaY) event.preventDefault()
            return !event.defaultPrevented
          }
          event.preventDefault()
          if (y !== end || pending) {
            lenis.scrollTo(end, { immediate: true })
            // The queued scroll event belongs to this alignment, not a reversal.
            lastY = window.scrollY
          }
          gsap.killTweensOf(pull)
          const offset = (1 - aperture.progress()) * aperture.duration() * (end - start)
          pull.distance += Math.max(0, -deltaY - (y - end))
          if (pull.distance < threshold) {
            previewPull()
            gsap.to(pull, { distance: 0, duration: 0.42, ease: 'power2.inOut', onUpdate: previewPull })
          } else {
            pull.distance = 0
            travel(end - offset, -1, event)
          }
          return false
        }
        lenis.options.lerp = y >= workStart && y < start ? timelineLerp : verticalLerp
        input.deltaY = boostShorts(deltaY, event.timeStamp, y, y + pending, workStart, start)
        // Let Lenis glide to the boundary. The scroll listener catches actual crossings.
        if (y >= start && y <= end && Math.sign(deltaY + pending) === Math.sign(deltaY)) {
          travel(y, deltaY + pending, event)
        }
        return !event.defaultPrevented
      }
      return true
    },
  })
  smoothScroll = lenis
  const tick = (seconds: number) => lenis.raf(seconds * 1000)
  gsap.ticker.add(tick)
  lenis.on('scroll', () => ScrollTrigger.update())

  function navigate(event: MouseEvent) {
    if (event.target instanceof Element && event.target.closest('a[href^="#"]')) {
      reset()
      lenis.reset()
    }
  }

  function scroll() {
    const from = lastY
    lastY = window.scrollY
    if (isTimelineScroll()) {
      clearPull()
      return
    }
    timelineY = undefined
    if (from === lastY) return
    if (pull.distance && lastY !== Math.round(range.end)) clearPull()
    if (Math.max(from, lastY) < range.start || Math.min(from, lastY) > range.end) return
    // Explicit navigation must bypass the gallery's scroll pacing.
    const destination = document.getElementById(location.hash.slice(1))
    if (
      (destination && Math.abs(destination.getBoundingClientRect().top) < 1) ||
      (lastY < range.start && from >= range.start && Math.abs(work.getBoundingClientRect().top) < 1)
    ) {
      reset()
      return
    }
    // A native fling can cross the entire film in one frame.
    const end = Math.round(range.end)
    if (!frame && lastY < end && (from > end || (from === end && changingFilm()))) {
      lenis.scrollTo(end, { immediate: true })
      lastY = window.scrollY
      return
    }
    travel(from, lastY - from)
  }

  window.addEventListener('click', navigate, true)
  window.addEventListener('scroll', scroll, { capture: true, passive: true })
  window.addEventListener('resize', reset)
  return () => {
    reset()
    ScrollTrigger.removeEventListener('refresh', measureWork)
    gsap.ticker.remove(tick)
    timelineY = undefined
    smoothScroll = undefined
    lenis.destroy()
    window.removeEventListener('click', navigate, true)
    window.removeEventListener('scroll', scroll, true)
    window.removeEventListener('resize', reset)
  }
}
