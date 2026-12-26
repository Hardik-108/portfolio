'use client'

import { useLayoutEffect, useRef } from 'react'
import { scheduleScene } from './scene-setup'
import portrait from './portrait.webp'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { profile } from './profile'
import './about.css'

const orbit = 'M743 403 C592 548 1081 403 1127 263 C1144 211 1094 210 1050 218'
const unfurl = 'M692 637 C724 690 1036 602 1116 535 C1164 494 1154 458 1150 447'
const divider = 'M0 719 C158 661 318 715 715 645 C926 609 1052 590 1182 585'
const sparkle = 'M0 -16 Q1 -1 16 0 Q1 1 0 16 Q-1 1 -16 0 Q-1 -1 0 -16'

function Orbit() {
  return (
    <svg className="about-orbit" viewBox="0 0 1182 665" aria-hidden="true">
      <defs>
        <clipPath id="about-photo">
          <circle cx="898" cy="313" r="178" />
        </clipPath>
        <radialGradient id="portrait-fill">
          <stop stopColor="#302a26" />
          <stop offset="1" stopColor="#211d1b" />
        </radialGradient>
        <linearGradient id="orbit-gold">
          <stop stopColor="var(--gold)" stopOpacity=".18" />
          <stop offset=".48" stopColor="var(--gold)" />
          <stop offset=".8" stopColor="var(--gold)" />
          <stop offset="1" stopColor="var(--gold)" stopOpacity=".4" />
        </linearGradient>
      </defs>
      <circle
        cx="898"
        cy="313"
        r="179"
        fill="url(#portrait-fill)"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <g clipPath="url(#about-photo)">
        <image href={portrait.src} x="677" y="148" width="436" height="367" />
      </g>
      <path
        className="gold-thread"
        d={orbit}
        fill="none"
        stroke="url(#orbit-gold)"
        strokeWidth="1.7"
        pathLength="1"
        strokeDasharray="1 1"
      />
      <path className="orbit-star" transform="translate(1094 213)" fill="currentColor" d={sparkle} />
    </svg>
  )
}

function Metric({ value, label }: { value: number; label: string }) {
  return (
    <div className="about-metric">
      <dt>{label}</dt>
      <dd>
        <span className="sr-only">{value}+</span>
        <span className="metric-roll" aria-hidden="true">
          {String(value)
            .split('')
            .map((digit, i) => (
              <span className="metric-digit" key={i}>
                {Array.from({ length: (Number(digit) || 10) + 1 }, (_, n) => (
                  <span key={n}>{n % 10}</span>
                ))}
              </span>
            ))}
          +
        </span>
      </dd>
    </div>
  )
}

export default function About() {
  const section = useRef<HTMLElement>(null)
  useLayoutEffect(() => scheduleScene(3, () => {
    gsap.registerPlugin(ScrollTrigger)
    const root = section.current!
    const media = gsap.matchMedia()
    media.add(
      '(prefers-reduced-motion: no-preference)',
      () => {
        const path = root.querySelector<SVGPathElement>('.gold-thread')!
        const star = root.querySelector<SVGPathElement>('.orbit-star')!
        const progress = { draw: 0, travel: 0 }
        function trace() {
          const fraction = progress.draw * 0.94 * (1 - progress.travel)
          const point = path.getPointAtLength(path.getTotalLength() * fraction)
          star.setAttribute('transform', 'translate(' + point.x + ' ' + point.y + ')')
        }
        gsap
          .timeline({
            scrollTrigger: { trigger: root, start: 'top 85%', end: 'top 4%', scrub: 0.3 },
            onUpdate: trace,
          })
          .from('.about-intro > *', { y: 25, opacity: 0, stagger: 0.08, duration: 0.52 }, 0)
          .from(path, { strokeDashoffset: 1, duration: 1, ease: 'none' }, 0)
          .from(star, { opacity: 0, duration: 0.16 }, 0)
          .to(progress, { draw: 1, duration: 1, ease: 'none' }, 0)
        const why = root.querySelector('.about-why')!
        gsap.from('.about-why h3, .consulting p, .about-choice', {
          y: 24,
          opacity: 0,
          stagger: 0.09,
          duration: 0.5,
          scrollTrigger: { trigger: why, start: 'top 88%', end: 'top 12%', scrub: 0.3 },
        })
        gsap.from('.metric-digit', {
          yPercent: (_, digit: HTMLElement) => (digit.childElementCount - 1) * 100,
          duration: 1.1,
          ease: 'power3.out',
          stagger: 0.06,
          scrollTrigger: {
            trigger: '.about-metrics',
            start: 'top 94%',
            toggleActions: 'play none none reverse',
          },
        })
        const wide = gsap.matchMedia()
        wide.add(
          '(min-width: 761px)',
          () => {
            gsap
              .timeline({
                scrollTrigger: { trigger: why, start: 'top 98%', end: 'top 28%', scrub: 0.35 },
                onUpdate: trace,
              })
              .to(path, { attr: { d: unfurl }, duration: 0.45, ease: 'sine.inOut' }, 0)
              .to(
                path,
                { attr: { d: divider }, strokeWidth: 1, duration: 0.55, ease: 'sine.inOut' },
                0.45,
              )
              .to(progress, { travel: 1, duration: 1, ease: 'sine.inOut' }, 0)
              .to(star, { opacity: 0, duration: 0.18 }, 0.82)
            return () => {
              progress.travel = 0
              trace()
            }
          },
          root,
        )
        return () => {
          wide.revert()
          star.setAttribute('transform', 'translate(1094 213)')
        }
      },
      root,
    )
    return () => media.revert()
  }), [])

  return (
    <section id="about" ref={section} aria-labelledby="about-heading">
      <div className="about-page">
        <div className="about-sheet">
          <div className="about-intro">
            <p className="about-label">About me</p>
            <h2 id="about-heading">
              Hey, I’m <em>Hardik,</em>
            </h2>
            <p>
              a professional video editor working with creators, brands and businesses across real
              estate, gaming, education and digital entertainment.
            </p>
            <p>
              Using DaVinci Resolve, I edit everything from short-form Reels to long-form YouTube videos,
              adapting my style to the audience, personality and purpose behind every project.
            </p>
            <p>
              <strong>My core strengths are motion graphics and educational videos.</strong> I use
              animation, typography and visuals to simplify complex ideas and keep viewers engaged.
            </p>
          </div>
          <Orbit />
        </div>
      </div>
      <div className="about-page about-why">
        <div className="about-sheet">
          <h3>
            Why choose <em>me?</em>
          </h3>
          <div className="consulting">
            <p>
              Beyond editing, I offer personalised content consulting for creators who want to improve
              their content and give it a clearer direction.
            </p>
            <p>
              I review your existing videos, identify what’s holding them back and provide practical
              recommendations on storytelling, audience retention, creative direction and content
              structure.
            </p>
          </div>
          <p className="about-choice">
            Choose video editing, content consulting or both,{' '}
            <span>depending on what your content needs.</span>
          </p>
          <dl className="about-metrics">
            <Metric value={profile.projectsDelivered} label="Projects delivered" />
            <Metric value={profile.yearsEditing} label="Years editing" />
            <Metric value={profile.clientsServed} label="Clients served" />
          </dl>
        </div>
      </div>
    </section>
  )
}
