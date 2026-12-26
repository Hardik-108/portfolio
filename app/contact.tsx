'use client'

import { useEffect, useLayoutEffect, useRef } from 'react'
import { scheduleScene } from './scene-setup'
import { ArrowUp } from 'lucide-react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import ContactRows from './contact-rows'
import './contact.css'

function Slate() {
  return (
    <svg className="slate" viewBox="0 0 622 92" aria-hidden="true">
      <defs>
        <pattern
          id="slate-stripe"
          width="96"
          height="100"
          patternUnits="userSpaceOnUse"
          patternTransform="skewX(-38)"
        >
          <rect width="96" height="100" fill="#090808" />
          <rect width="49" height="100" fill="currentColor" />
        </pattern>
      </defs>
      <g stroke="currentColor" strokeWidth="1.7" fill="url(#slate-stripe)">
        <rect className="slate-arm" x="20" y="10" width="592" height="39" rx="4" />
        <rect x="20" y="51" width="601" height="40" rx="4" />
        <path fill="#0b0908" d="M1 82V21Q1 4 18 4Q26 4 33 13L77 69Q86 89 65 91H10Q1 91 1 82Z" />
      </g>
      <circle cx="22" cy="29" r="5" fill="currentColor" />
      <circle cx="22" cy="71" r="5" fill="currentColor" />
    </svg>
  )
}

function Timecode() {
  const clock = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const node = clock.current!
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    let timer: number | undefined
    let visible = false
    let elapsed = 0
    let start = 0
    function tick() {
      const frames = Math.floor((elapsed + performance.now() - start) * 0.024)
      node.textContent = [
        Math.floor(frames / 86400) % 100,
        Math.floor(frames / 1440) % 60,
        Math.floor(frames / 24) % 60,
        frames % 24,
      ]
        .map((n) => String(n).padStart(2, '0'))
        .join(':')
    }
    function update() {
      const running = visible && !document.hidden && !media.matches
      if (running && timer === undefined) {
        start = performance.now()
        timer = window.setInterval(tick, 1000 / 24)
      } else if (!running && timer !== undefined) {
        elapsed += performance.now() - start
        clearInterval(timer)
        timer = undefined
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      update()
    })
    observer.observe(node)
    media.addEventListener('change', update)
    document.addEventListener('visibilitychange', update)
    return () => {
      clearInterval(timer)
      observer.disconnect()
      media.removeEventListener('change', update)
      document.removeEventListener('visibilitychange', update)
    }
  }, [])
  return (
    <span ref={clock} className="contact-clock" aria-hidden="true">
      00:00:00:00
    </span>
  )
}

export default function Contact() {
  const root = useRef<HTMLElement>(null)
  useLayoutEffect(() => scheduleScene(4, () => {
    gsap.registerPlugin(ScrollTrigger)
    const media = gsap.matchMedia()
    media.add(
      '(prefers-reduced-motion: no-preference)',
      () => {
        const path = root.current!.querySelector<SVGPathElement>('.cut-line')!
        const star = root.current!.querySelector<SVGPathElement>('.cut-star')!
        const length = path.getTotalLength()
        const arc = { progress: 0 }
        gsap
          .timeline({
            scrollTrigger: {
              trigger: root.current,
              start: 'top 85%',
              toggleActions: 'play none none reset',
            },
          })
          .from('.view-corner', { scale: 0.3, opacity: 0, duration: 0.45 }, 0)
          .from(
            '.contact-heading, .contact-prompt',
            { y: 30, opacity: 0, duration: 0.65, stagger: 0.12, ease: 'power2.out' },
            0,
          )
          .from('.contact-board', { y: 20, opacity: 0, duration: 0.48 }, 0.15)
          .from(path, { strokeDashoffset: 1, duration: 0.92, ease: 'power2.inOut' }, 0.16)
          .from(star, { opacity: 0, duration: 0.18 }, 0.16)
          .to(
            arc,
            {
              progress: 1,
              duration: 0.92,
              ease: 'power2.inOut',
              onUpdate() {
                const point = path.getPointAtLength(length * arc.progress)
                star.setAttribute('transform', 'translate(' + point.x + ' ' + point.y + ')')
              },
            },
            0.16,
          )
          .from('.contact-row', { opacity: 0, y: 12, stagger: 0.12, duration: 0.38 }, 0.86)

        // Start and finish at the open rest angle so each repeat joins smoothly.
        gsap
          .timeline({
            repeat: -1,
            repeatDelay: 1.2,
            scrollTrigger: {
              trigger: root.current,
              start: 'top 85%',
              end: 'bottom top',
              toggleActions: 'play pause resume reset',
            },
          })
          .to('.slate-arm', { rotation: -16, duration: 0.44, ease: 'power2.out' }, 0.24)
          .to('.slate-arm', { rotation: 0, duration: 0.17, ease: 'power3.in' }, 0.68)
          .to('.slate-arm', { rotation: -3, duration: 0.09 }, 0.85)
          .to('.slate-arm', { rotation: 0, duration: 0.12, ease: 'power2.in' }, 0.94)
          .to('.slate-arm', { rotation: -11, duration: 0.52, ease: 'power2.inOut' }, 1.12)
        return () => star.setAttribute('transform', 'translate(701 54)')
      },
      root,
    )
    return () => media.revert()
  }), [])
  return (
    <section id="contact" aria-labelledby="contact-title" ref={root}>
      <i className="view-corner" />
      <i className="view-corner" />
      <i className="view-corner" />
      <i className="view-corner" />
      <div className="contact-rec">
        <i /> REC <span>/</span> SCENE 05
      </div>
      <Timecode />
      <div className="contact-stage">
        <div className="contact-copy">
          <h2 id="contact-title" className="contact-heading">
            Your next{' '}
            <em>
              cut.
              <svg viewBox="0 0 780 290" aria-hidden="true">
                <path
                  className="cut-line"
                  d="M67 182 C-296 389 964 188 731 62 Q719 56 701 54"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.3"
                  pathLength="1"
                  strokeDasharray="1 1"
                />
                <path
                  className="cut-star"
                  transform="translate(701 54)"
                  fill="currentColor"
                  d="M0 -34 Q2 -2 34 0 Q2 2 0 34 Q-2 2 -34 0 Q-2 -2 0 -34"
                />
              </svg>
            </em>
          </h2>
          <p className="contact-prompt">Tell me what you’re working on.</p>
        </div>
        <div className="contact-board">
          <Slate />
          <h3>Get in touch</h3>
          <ContactRows />
        </div>
      </div>
      <footer>
        <span>Hardik</span>
        <a href="#top">
          Back to top <ArrowUp aria-hidden="true" />
        </a>
      </footer>
    </section>
  )
}
