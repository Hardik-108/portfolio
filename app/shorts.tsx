'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { scheduleScene } from './scene-setup'
import { ArrowLeft, ArrowRight, Play, Volume2, VolumeX } from 'lucide-react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { shortSequence, filmSequence, visibleClips, timecode, pad } from './projects'
import Timeline from './timeline'
import { playHover } from './preview-audio'
import { filmTransition, isTimelineScroll, jumpToTime } from './film-transition'
import './shorts.css'
import './films.css'

type Playback = { slot: number; mode: 'card' | 'pinned' }

// Coalesce scroll events while the decoder is still seeking the previous frame.
const pending = new WeakMap<HTMLVideoElement, number>()
function flush(player: HTMLVideoElement) {
  const seconds = pending.get(player)
  if (seconds === undefined || !player.readyState || player.seeking) return
  pending.delete(player)
  // A seek at zero also replaces the poster with the actual opening frame.
  if (player.currentTime !== seconds || seconds === 0) player.currentTime = seconds
}

export default function Work() {
  const [muted, setMuted] = useState(true)
  const [inFilms, setFilms] = useState(false)
  const shared = { muted, setMuted, inFilms, setFilms }
  return (
    <>
      <Gallery {...shared} landscape={false} />
      <Gallery {...shared} landscape />
    </>
  )
}

type GalleryProps = {
  landscape: boolean
  inFilms: boolean
  setFilms: (value: boolean) => void
  muted: boolean
  setMuted: (value: boolean) => void
}

function Gallery({ landscape, inFilms, setFilms, muted, setMuted }: GalleryProps) {
  const { items: reels, starts, locate, duration } = landscape ? filmSequence : shortSequence
  const noun = landscape ? 'film' : 'reel'
  const section = useRef<HTMLElement>(null)
  const screen = useRef<HTMLDivElement>(null)
  const players = useRef<(HTMLVideoElement | null)[]>([])
  const clock = useRef<HTMLOutputElement>(null)
  const head = useRef<HTMLDivElement>(null)
  const position = useRef(0)
  const active = useRef<Playback | null>(null)
  const [playback, setPlayback] = useState<Playback | null>(null)
  const suppressHover = useRef<number | null>(null)
  const [index, setIndex] = useState(0)
  const [intersecting, setIntersecting] = useState(false)
  const [reduced, setReduced] = useState(false)

  const enabled = reduced || inFilms === landscape
  const visible = enabled && intersecting
  const [first, setFirst] = useState(0)

  // A stationary pointer must not restart a preview as cards move underneath it.
  const hoverAfter = useRef(0)
  const parkedPointer = useRef<{ x: number; y: number } | null>(null)
  const scrollRange = useRef<ScrollTrigger | null>(null)

  const syncPreview = useCallback((time: number) => {
    const range = scrollRange.current
    if (!range) return
    const { start, end } = range
    // Leave the entrance and filmstrip handoff under user control.
    if (window.scrollY < Math.round(start) || window.scrollY > Math.round(end)) return
    const target = Math.round(start + (end - start) * time / duration)
    if (target !== window.scrollY) jumpToTime(target)
  }, [duration])

  function toggleSound() {
    const current = active.current
    if (current) {
      const player = players.current[current.slot]
      if (player) player.muted = !muted
    }
    setMuted(!muted)
  }

  const focusCard = useCallback(
    (next: number, preview = false) => {
      if (landscape) {
        if (!preview) setFirst(next)
        setIndex(next)
        return
      }
      setIndex(next)
      // Keep visible clips in their columns. Move only enough to reveal a new clip.
      setFirst((left) => Math.min(next, Math.max(left, next - visibleClips + 1)))
    },
    [landscape],
  )

  const display = useCallback(
    (time: number, clip = locate(time).index) => {
      position.current = time
      if (!head.current || !clock.current) return
      const label = timecode(time)
      // Equal-width columns keep each clip directly below its video, regardless of length.
      const column = clip + (time - starts[clip]) / reels[clip].durationSeconds
      if (landscape) {
        const fraction = (time - starts[clip]) / reels[clip].durationSeconds
        head.current.style.setProperty('--played', fraction * 100 + '%')
        const range = head.current.querySelector('input')!
        range.value = String(time - starts[clip])
      } else head.current.style.transform = 'translate3d(' + (column / visibleClips) * 100 + '%,0,0)'
      const compact = label.startsWith('00:') ? label.slice(3) : label
      if (clock.current.value !== compact) {
        clock.current.value = compact
        if (!landscape) {
          head.current.setAttribute('aria-valuenow', time.toFixed(3))
          head.current.setAttribute('aria-valuetext', label)
        }
      }
    },
    [landscape, locate, reels, starts],
  )

  const showPreview = useCallback((slot: number, seconds: number) => {
    const time = starts[slot] + Math.min(seconds, reels[slot].durationSeconds)
    // Sync the page before changing the clock text, which invalidates layout.
    syncPreview(time)
    display(time, slot)
  }, [display, syncPreview, starts, reels])

  const stop = useCallback(() => {
    if (!active.current) return
    const player = players.current[active.current.slot]
    if (player) {
      player.muted = true
      player.pause()
    }
    active.current = null
    setPlayback(null)
  }, [])

  const start = useCallback(
    (slot: number, mode: Playback['mode']) => {
      const player = players.current[slot]
      if (!player) return
      if (active.current?.slot === slot && active.current.mode === mode) return
      if (active.current?.slot !== slot) stop()
      focusCard(slot, mode === 'card')
      active.current = { slot, mode }
      setPlayback(active.current)
      // Switch from the scrub proxy to the full edit within the click gesture.
      const item = reels[slot]
      if (mode === 'pinned' && player.getAttribute('src') !== item.film) {
        const seconds = player.ended ? 0 : pending.get(player) ?? player.currentTime
        pending.set(player, seconds)
        player.src = item.film
      } else if (player.ended) player.currentTime = 0
      showPreview(slot, pending.get(player) ?? player.currentTime)
      const current = active.current
      playHover(player, muted, () => {
        if (active.current === current) setMuted(true)
      })
    },
    [stop, focusCard, muted, setMuted, showPreview, reels],
  )

  const scrub = useCallback(
    (time: number) => {
      const { index: slot, seconds } = locate(time)
      stop()
      focusCard(slot)
      display(time)
      const player = players.current[slot]
      if (!player) return
      player.muted = true
      // Preserve the film poster through the opening fade until playback or seeking.
      if (landscape && seconds === 0 && player.currentTime === 0 && !player.seeking) {
        pending.delete(player)
        return
      }
      const item = reels[slot]
      if (player.getAttribute('src') !== item.preview) {
        player.src = item.preview
      }
      pending.set(player, seconds)
      flush(player)
    },
    [display, stop, focusCard, locate, landscape, reels],
  )

  useEffect(() => {
    if (!playback) return
    const { slot } = playback
    const video = players.current[slot]
    if (!video) return
    let frame = 0
    const tick = () => {
      if (active.current !== playback) return
      if (!pending.has(video) && !video.seeking) {
        showPreview(slot, video.currentTime)
      }
      frame = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(frame)
  }, [playback, showPreview])

  useLayoutEffect(() => scheduleScene(2, () => {
    const area = section.current!
    const panel = screen.current!
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIntersecting(entry.intersectionRatio >= 0.5)
      },
      { threshold: [0.5] },
    )
    observer.observe(panel)
    gsap.registerPlugin(ScrollTrigger)
    const media = gsap.matchMedia()
    media.add(
      { normal: '(prefers-reduced-motion: no-preference)', reduced: '(prefers-reduced-motion: reduce)' },
      (ctx) => {
        const reduce = !!ctx.conditions?.reduced
        setReduced(reduce)
        if (reduce) return
        if (!landscape) {
          gsap.to(document.querySelector('#top .stage'), {
            opacity: 0,
            yPercent: -6,
            ease: 'none',
            scrollTrigger: { trigger: area, start: 'top 95%', end: 'top 14%', scrub: true },
          })
          gsap.from('.reel-stage', {
            opacity: 0,
            yPercent: 8,
            ease: 'sine.out',
            scrollTrigger: { trigger: area, start: 'top 95%', end: 'top 10%', scrub: true },
          })
          // Play through the bounce even when the user stops scrolling mid-entrance.
          const cards = Array.from(panel.querySelectorAll<HTMLElement>('.reel')).slice(0, visibleClips)
          const reveal = gsap.timeline({
            scrollTrigger: {
              trigger: area,
              start: 'top 55%',
              toggleActions: 'play none none reverse',
            },
          })
          reveal
            .fromTo(cards, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.32, ease: 'sine.out' }, 0)
            .fromTo(
              cards,
              { '--lift': '12%', '--pop': 0.88 },
              { '--lift': '0%', '--pop': 1, duration: 0.85, ease: 'back.out(1.55)' },
              0,
            )
            .from(panel.querySelectorAll('.reel-arrow'), { opacity: 0, duration: 0.28 }, 0.38)
          gsap.from('.edit-timeline', {
            yPercent: 48,
            opacity: 0,
            ease: 'power1.out',
            scrollTrigger: { trigger: area, start: 'top 27%', end: 'top top', scrub: 0.35 },
          })
        } else {
          // The filmstrip animates into view, but only the player controls film time.
          return filmTransition(area, panel, setFilms)
        }
        const cursor = { time: 0 }
        const tween = gsap.to(cursor, {
          time: duration,
          ease: 'none',
          onUpdate: () => {
            if (!isTimelineScroll()) scrub(cursor.time)
          },
          scrollTrigger: { trigger: area, start: 'top top', end: 'bottom bottom', scrub: true },
        })
        scrollRange.current = tween.scrollTrigger!
        return () => {
          scrollRange.current = null
        }
      },
      section,
    )
    return () => {
      observer.disconnect()
      media.revert()
    }
  }), [scrub, landscape, duration, setFilms])

  useLayoutEffect(() => {
    if (visible) scrub(position.current)
    else stop()
  }, [visible, scrub, stop])

  useEffect(() => {
    window.addEventListener('blur', stop)
    document.addEventListener('visibilitychange', stop)
    return () => {
      window.removeEventListener('blur', stop)
      document.removeEventListener('visibilitychange', stop)
    }
  }, [stop])

  const seek = useCallback(
    (value: number) => {
      const time = Math.max(0, Math.min(duration, value))
      const area = section.current!
      if (!landscape && !reduced) {
        const top = window.scrollY + area.getBoundingClientRect().top
        const distance = area.offsetHeight - screen.current!.offsetHeight
        jumpToTime(top + Math.ceil((time * distance) / duration - 1e-7))
        parkedPointer.current = null
        hoverAfter.current = 0
      }
      scrub(time)
    },
    [landscape, reduced, scrub, duration],
  )

  useLayoutEffect(() => {
    if (!visible || reduced) return
    function suspendHover() {
      hoverAfter.current = performance.now() + 160
      if (!landscape || active.current?.mode === 'card') stop()
    }
    function wheel(event: WheelEvent) {
      if (!event.deltaY || event.ctrlKey || event.shiftKey || event.defaultPrevented) return
      parkedPointer.current = { x: event.clientX, y: event.clientY }
      suspendHover()
    }
    function scroll() {
      if (isTimelineScroll()) return
      suspendHover()
    }
    window.addEventListener('wheel', wheel, { capture: true, passive: true })
    window.addEventListener('scroll', scroll, { passive: true })
    return () => {
      parkedPointer.current = null
      window.removeEventListener('wheel', wheel, true)
      window.removeEventListener('scroll', scroll)
    }
  }, [visible, reduced, stop, landscape])

  const navigationIndex = landscape ? first : index
  const select = useCallback(
    (next: number) => {
      if (next >= 0 && next < reels.length) seek(starts[next])
    },
    [seek, starts, reels.length],
  )

  useEffect(() => {
    function step(event: KeyboardEvent) {
      if (!visible || event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey) return
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault()
        select(navigationIndex + (event.key === 'ArrowRight' ? 1 : -1))
      }
    }
    window.addEventListener('keydown', step)
    return () => window.removeEventListener('keydown', step)
  }, [visible, navigationIndex, select])

  return (
    <section
      id={landscape ? 'films' : 'work'}
      inert={!enabled}
      ref={section}
      aria-label={landscape ? 'Long form films' : 'Shorts and reels'}
      aria-roledescription="carousel"
      style={{ '--columns': visibleClips, height: landscape ? '100svh' : 100 + duration * 15 + 'svh' } as React.CSSProperties}
    >
      <div className="work-screen" ref={screen}>
        <div className="reel-stage">
          <header className="scene-heading">
            <h2>
              <span>{landscape ? 'Scene 02' : 'Scene 01'}</span> {landscape ? 'Films' : 'Showreels'}
            </h2>
            <output className="scene-clock" aria-label="Timeline timecode" aria-live="off" ref={clock}>
              00:00:00
            </output>
            <span className="scene-rule" aria-hidden="true" />
            <span>{landscape ? 'Long-form' : 'Short-form'}</span>
          </header>
          <div className="reel-deck">
            {landscape && (
              <div className="film-band" aria-hidden="true">
                <div className="film-perfs" />
                <div className="film-perfs" />
              </div>
            )}
            <div className="reel-window">
              <div
                className="reel-rail"
                style={{
                  transform: 'translate3d(' + (-first * 100) / (landscape ? 1 : visibleClips) + '%,0,0)',
                }}
              >
                {landscape && (
                  <div
                    className="last-short-preview"
                    aria-hidden="true"
                    style={{ backgroundImage: 'url(' + shortSequence.items.at(-1)?.poster + ')' }}
                  />
                )}
                {reels.map((item, slot) => {
                  const column = slot - first
                  const hidden = landscape ? Math.abs(column) > 1 : column < 0 || column >= visibleClips
                  const focused = slot === index
                  const playing = playback?.slot === slot
                  const pinned = playing && playback?.mode === 'pinned'
                  function stopCard() {
                    suppressHover.current = slot
                    stop()
                  }
                  return (
                    <div
                      key={item.id}
                      className="reel"
                      data-focused={focused || undefined}
                      data-pinned={pinned || undefined}
                      data-preview={playing && !pinned || undefined}
                      data-slot={slot}
                      data-column={column}
                      onPointerMove={(e) => {
                        if (
                          e.pointerType !== 'touch' &&
                          visible &&
                          !reduced &&
                          !(active.current?.mode === 'pinned' && active.current.slot === slot) &&
                          performance.now() >= hoverAfter.current &&
                          suppressHover.current !== slot &&
                          (e.movementX || e.movementY)
                        ) {
                          const parked = parkedPointer.current
                          if (parked && Math.hypot(e.clientX - parked.x, e.clientY - parked.y) < 6) return
                          parkedPointer.current = null
                          start(slot, 'card')
                        }
                      }}
                      onPointerLeave={() => {
                        suppressHover.current = null
                        if (active.current?.slot === slot && active.current.mode === 'card') stop()
                      }}
                      aria-hidden={hidden}
                      style={{ left: ((slot + 0.5) * 100) / (landscape ? 1 : visibleClips) + '%' }}
                    >
                      <button
                        type="button"
                        className="reel-play"
                        disabled={hidden}
                        aria-current={focused || undefined}
                        aria-label={(pinned ? 'Pause ' : 'Play ') + item.title + (landscape ? '' : ', ' + item.category)}
                        onClick={() => {
                          if (pinned) return stopCard()
                          start(slot, 'pinned')
                        }}
                      >
                        <span
                          className="reel-picture"
                          style={{ backgroundImage: 'url(' + item.poster + ')' }}
                        >
                          {visible && (
                            <video
                              ref={(el) => {
                                players.current[slot] = el
                              }}
                              src={item.preview}
                              muted={muted}
                              onLoadedMetadata={(e) => flush(e.currentTarget)}
                              onSeeked={(e) => flush(e.currentTarget)}
                              poster={item.poster}
                              onEnded={() => {
                                if (active.current?.slot !== slot) return
                                showPreview(slot, item.durationSeconds)
                                stopCard()
                              }}
                              playsInline
                              preload={hidden ? 'none' : 'metadata'}
                              aria-hidden="true"
                            />
                          )}
                          <span className="reel-number" aria-hidden="true">
                            {pad(slot + 1)}
                          </span>
                          {!landscape && <span className="reel-category">{item.category}</span>}
                        </span>
                        {landscape && (
                          <span className="play-disc" aria-hidden="true">
                            <Play fill="currentColor" strokeWidth={1} />
                          </span>
                        )}
                      </button>
                      <button
                        type="button"
                        className="reel-sound"
                        disabled={hidden}
                        aria-label={muted ? 'Unmute all videos' : 'Mute all videos'}
                        title={muted ? 'Unmute all videos' : 'Mute all videos'}
                        onClick={toggleSound}
                      >
                        {muted ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
            <button
              className="reel-arrow previous"
              aria-label={'Previous ' + noun}
              disabled={navigationIndex === 0}
              onClick={() => select(navigationIndex - 1)}
            >
              <ArrowLeft />
            </button>
            <button
              className="reel-arrow next"
              aria-label={'Next ' + noun}
              disabled={navigationIndex === reels.length - 1}
              onClick={() => select(navigationIndex + 1)}
            >
              <ArrowRight />
            </button>
          </div>
        </div>
        {landscape ? (
          <div className="film-details">
            <div ref={head} className="film-progress">
              <input
                aria-label={'Scrub ' + reels[index].title}
                type="range"
                min="0"
                max={reels[index].durationSeconds}
                step="any"
                defaultValue="0"
                onChange={(e) =>
                  seek(
                    starts[index] +
                      Math.min(
                        e.currentTarget.valueAsNumber,
                        reels[index].durationSeconds - 1 / reels[index].fps,
                      ),
                  )
                }
                onKeyDown={(e) => {
                  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                    e.preventDefault()
                    e.stopPropagation()
                    seek(position.current + (e.key === 'ArrowLeft' ? -1 : 1) / reels[index].fps)
                  }
                }}
              />
            </div>
            <div aria-live="polite" aria-atomic="true">
              <h4>{reels[index].title}</h4>
            </div>
          </div>
        ) : (
          <Timeline first={first} index={index} head={head} position={position} seek={seek} />
        )}
      </div>
    </section>
  )
}
