'use client'

import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import { gsap } from 'gsap'
import { ArrowDown } from 'lucide-react'
import cue from './intro.json'
import { alreadyEntered } from './intro-preload'
import { prepareIntro } from './intro-sound'
import { profile } from './profile'
import Entry from './entry'
import portrait from './portrait.webp'

function Portrait() {
  return (
    <div className="portrait absolute inset-0">
      <svg className="w-full" viewBox="0 0 1672 941" aria-hidden="true">
        <image href={portrait.src} x="379" y="159" width="930" height="782" />
      </svg>
    </div>
  )
}

const title = 'PORTFOLIO'
const baseline = 588

// Scatter glints along the pill edge, leaving the arrow clear.
const glints = [
  [5, 25, -20, -14], [89, 12, 14, -21], [32, 100, -5, 15],
  [99, 62, 23, 7], [29, 0, -8, -22], [3, 70, -19, 9],
  [77, 98, 10, 14], [61, 0, 5, -19], [100, 36, 19, -10],
  [14, 88, -14, 12], [0, 48, -24, -4], [74, 0, 12, -19],
]

function Wordmark() {
  return (
    <svg className="wordmark absolute inset-0 w-full overflow-visible" viewBox="0 0 1672 941" aria-hidden="true">
      <defs>
        <linearGradient id="metal" gradientUnits="userSpaceOnUse" x2="0" y1="93" y2="590">
          <stop stopColor="#ffe1ab" />
          <stop offset=".24" stopColor="var(--gold)" />
          <stop offset=".62" stopColor="#845e3d" />
          <stop offset="1" stopColor="#30241b" />
        </linearGradient>
        <linearGradient id="glint" gradientTransform="skewX(-15)">
          <stop stopColor="#fff6dc" stopOpacity="0" />
          <stop offset=".5" stopColor="#fff6dc" stopOpacity=".86" />
          <stop offset="1" stopColor="#fff6dc" stopOpacity="0" />
        </linearGradient>
        <text id="display" x="155" y={baseline} fontSize="573" textLength="1388" lengthAdjust="spacingAndGlyphs">{title}</text>
        <clipPath id="letters"><use href="#display" /></clipPath>
      </defs>
      <use href="#display" fill="url(#metal)" />
      <g clipPath="url(#letters)"><rect className="glint" x="-350" width="330" height="660" fill="url(#glint)" /></g>
    </svg>
  )
}

export default function Hero() {
  const root = useRef<HTMLElement>(null)
  const enterButton = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const hero = root.current!
      const loadGallery = () => hero.setAttribute('data-gallery-ready', '')
      gsap.set('.stage', { visibility: 'visible' })
      const nav = document.querySelector<HTMLElement>('.site-nav')!
      if (alreadyEntered()) {
        loadGallery()
        nav.dataset.ready = ''
        return
      }

      // SVG accepts a baseline per character, preserving the original spacing and light sweep.
      const display = hero.querySelector<SVGTextElement>('#display')!
      const svg = display.ownerSVGElement!
      // The centered stage can be shorter than the hero. Only the hero clips the entrance.
      const frame = svg.getBoundingClientRect()
      const bottom = (hero.getBoundingClientRect().bottom - frame.top) * svg.viewBox.baseVal.height / frame.height
      let renderer: ReturnType<typeof import('./title-renderer').createTitleRenderer>
      let disposed = false
      const glint = svg.querySelector('.glint')!
      const clock = { seconds: 0 }
      const sweepEnd = cue.sweep + cue.sweepDuration

      function finishTitle() {
        renderer?.dispose()
        renderer = undefined
        display.setAttribute('y', String(baseline))
        glint.setAttribute('x', '-350')
      }
      function renderTitle() {
        const t = clock.seconds
        if (renderer && !renderer.lost()) {
          renderer.draw(t)
          return
        }
        // Keep a live SVG fallback for browsers without accelerated WebGL.
        if (renderer) finishTitle()
        if (t < cue.sweep) {
          display.setAttribute('y', Array.from(title, (_, i) => {
            const remaining = Math.max(0, Math.min(1, i + 1 - t / cue.letter))
            return baseline + (bottom + 565 - baseline) * remaining ** 2
          }).join(' '))
        } else {
          display.setAttribute('y', String(baseline))
          glint.setAttribute('x', String(-350 + 2250 * (t - cue.sweep) / cue.sweepDuration))
        }
      }
      renderTitle()
      // Warm up while the entry screen is visible. Never interrupt a running intro.
      Promise.all([import('./title-renderer'), document.fonts.load('573px Anton')])
        .then(([module]) => {
          if (!disposed && !enterButton.current?.hidden && clock.seconds === 0) {
            renderer = module.createTitleRenderer(svg, title, bottom)
          }
        }).catch(() => { /* The SVG is ready even if the optional renderer fails. */ })

      const page = document.documentElement
      page.setAttribute('data-intro-locked', '')
      nav.inert = true
      window.scrollTo({ top: 0, behavior: 'instant' })

      function unlock() {
        page.removeAttribute('data-intro-locked')
        nav.inert = false
      }

      const intro = gsap.timeline({
        paused: true,
        onStart: loadGallery,
        defaults: { ease: 'power2.out' },
        onComplete: () => {
          // The navigation fades in via CSS after the final skill lands.
          const fades = nav.getAnimations().map(animation => animation.finished)
          void Promise.allSettled(fades).then(() => {
            if (!disposed) unlock()
          })
        },
      })
      const rise = { yPercent: 24, opacity: 0, duration: .32, ease: 'power1.out' }
      intro.to(clock, { seconds: sweepEnd, duration: sweepEnd, ease: 'none',
        onUpdate: renderTitle, onComplete: finishTitle }, 0)
        .from('.roles span:first-child', rise, cue.editor)
        .from('.roles span:nth-child(2)', { ...rise, duration: .128 }, cue.ampersand)
        .from('.roles span:last-child', rise, cue.storyteller)
      if (hero.querySelector('.portrait')) {
        intro.from('.portrait', { yPercent: 88, duration: .6912, ease: 'power2.out' }, cue.portrait)
          .set('.portrait', { filter: 'drop-shadow(-4px 0 1px #ff373855) drop-shadow(4px 0 1px #00ffff55)' }, cue.portrait + .365)
          .set('.portrait', { filter: 'none' }, cue.portrait + .45)
      }
      const lift = { opacity: 0, yPercent: 18, duration: .2816, ease: 'power1.out' }
      intro.from('.identity', { opacity: 0, duration: .2048 }, cue.greeting)
        .from('.identity p', lift, cue.greeting)
        .from('.identity h1', lift, cue.name)
        .from('.experience', { ...lift, duration: .15 }, cue.experience)
        .from('.accent', { scaleY: 0, transformOrigin: 'center', duration: .21, ease: 'power2.out' }, cue.accent)

      // Open the shutter on the first tick. The text lands on the closing click.
      const opening = cue.summaryLock - cue.summary
      intro.fromTo('.summary',
        { clipPath: 'inset(50% 0% 50% 0% round 1.4cqw)' },
        { clipPath: 'inset(0% 0% 0% 0% round 1.4cqw)', ease: 'power2.inOut',
          duration: opening, clearProps: 'clipPath' }, cue.summary)
        .from('.summary h2', { yPercent: 24, opacity: 0, duration: opening - .09 }, cue.summary + .09)
        .from('.summary p', { yPercent: 10, opacity: 0, duration: opening - .13 }, cue.summary + .13)
        .fromTo('.shutter-light', { opacity: 0 }, { opacity: .85, duration: .055,
          ease: 'power1.in' }, cue.summaryLock - .055)
        .to('.shutter-light', { opacity: 0, duration: .21, ease: 'power2.out' }, cue.summaryLock)
        .from('.specialties li', { xPercent: -5, opacity: 0, stagger: cue.skillDuration, duration: cue.skillDuration, ease: 'sine.out' }, cue.skills)
      // Hold zero visibly before stepping through each pitched tick.
      intro.set('.years', { textContent: '0' }, 0)
      for (let value = 1; value <= profile.yearsEditing; value++) {
        const at = cue.countStart + value * cue.countStep
        intro.set('.years', { textContent: String(value) }, at)
          .fromTo('.years', { yPercent: 12, opacity: .6 }, {
            yPercent: 0, opacity: 1, duration: .12, ease: 'power2.out', immediateRender: false,
          }, at)
      }
      intro.call(() => { nav.dataset.ready = '' }, [], cue.skills + cue.skillDuration * profile.specialties.length)
      const cleanup = prepareIntro(intro, enterButton.current!)
      return () => {
        delete nav.dataset.ready
        disposed = true
        unlock()
        cleanup()
        finishTitle()
      }
    }, root)
    return () => media.revert()
  }, [])

  return (
    <section ref={root} id="top" className="hero relative grid min-h-svh place-items-center overflow-hidden" aria-label="Portfolio">
      <Entry button={enterButton} />
      <div className="stage relative">
        <Wordmark />
        <p className="roles absolute grid grid-cols-[1fr_auto_1fr]">
          <span>Video Editor</span><span>&amp;</span><span className="text-right">Content Strategist</span>
        </p>
        <Portrait />
        <div className="identity absolute text-center">
          <p>Hi, I’m</p>
          <h1>Hardik</h1>
          <div className="experience flex items-center justify-center">
            <em aria-label={profile.yearsEditing + ' plus'}><span className="years" aria-hidden="true">{profile.yearsEditing}</span>+</em>
            <span className="text-left">Years of<br />experience</span>
          </div>
        </div>
        <div className="details absolute">
          <div className="summary relative">
            <span className="shutter-light absolute inset-0 pointer-events-none" aria-hidden="true" />
            <h2>Professional Summary</h2>
            <p>I edit Reels, Shorts and long-form YouTube videos. I also offer content consulting to help creators sharpen their hooks, pacing and storytelling.</p>
          </div>
          <div className="accent absolute" />
        </div>
        <ul className="specialties absolute">
          {profile.specialties.map(item => (
            <li key={item} className="flex items-center">
              <svg viewBox="0 0 40 40" aria-hidden="true">
                <path fill="currentColor" d="M20 0Q22 18 40 20Q22 22 20 40Q18 22 0 20Q18 18 20 0"/>
              </svg>
              {item}
            </li>
          ))}
        </ul>
      </div>
      <a
        className="hero-scroll"
        href="#work"
        aria-label="Scroll to short-form videos"
        onClick={event => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
              window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
          event.preventDefault()
          document.getElementById('work')?.scrollIntoView({ behavior: 'smooth' })
        }}
      >
        <span className="scroll-glitter" aria-hidden="true">
          {glints.map(([x, y, dx, dy], i) => (
            <i key={i} style={{
              left: x + '%', top: y + '%',
              '--drift': `translate(${dx}px, ${dy}px)`,
              animationDelay: (i % 9) * 0.23 + 's',
            } as CSSProperties} />
          ))}
        </span>
        <ArrowDown size={17} strokeWidth={1.7} aria-hidden="true" />
      </a>
    </section>
  )
}
