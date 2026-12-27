'use client'

import { useEffect, useRef } from 'react'
import './portfolio-cursor.css'

function cursorMode(target: Element) {
  const control = target.closest('button, a[href], [role="slider"], input[type="range"]')
  if (!control || control.matches(':disabled, [aria-disabled="true"]')) return 'idle'
  if (control.matches('.playhead, input[type="range"]')) return 'scrub'
  if (control.matches('.clip')) return 'seek'
  if (control.matches('.reel-play')) return 'frame'
  return 'action'
}

export default function PortfolioCursor() {
  const ref = useRef<HTMLDivElement>(null)
  const glitter = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const cursor = ref.current!
    const stars = glitter.current!.children
    let nextStar = 0, distance = 0

    function sparkle(x: number, y: number) {
      const star = stars[nextStar++ % stars.length]
      const size = .3 + Math.random() * .7
      const dx = Math.random() * 16 - 8
      const dy = Math.random() * 16 - 8
      const origin = `translate(${x + dx}px, ${y + dy}px)`
      star.getAnimations().forEach(animation => animation.cancel())
      star.animate([
        { transform: `${origin} scale(0)`, opacity: 0 },
        { transform: `${origin} scale(${size})`, opacity: 1, offset: .22 },
        { transform: `${origin} translate(${dx}px, ${dy + 6}px) rotate(60deg) scale(0)`, opacity: 0 },
      ], { delay: 45, duration: 260 + Math.random() * 140 })
    }
    const exposure = cursor.querySelector('.exposure')!
    const root = document.documentElement
    const mouse = matchMedia('(any-pointer: fine) and (any-hover: hover) and (forced-colors: none)')
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let lastTarget: Element | null = null
    let x = 0, y = 0, lagX = 0, lagY = 0
    let frame = 0, previous = 0

    // Only the outer details trail. Keep the hotspot and edit needle exact.
    function follow(now: number) {
      const decay = Math.exp(-Math.max(0, now - previous) / 55)
      previous = now
      lagX *= decay
      lagY *= decay
      if (reduced.matches || Math.hypot(lagX, lagY) < .1) {
        lagX = lagY = frame = 0
        cursor.style.removeProperty('--trail')
        return
      }
      cursor.style.setProperty('--trail', `${lagX}px ${lagY}px`)
      frame = requestAnimationFrame(follow)
    }

    function hide() {
      distance = 0
      glitter.current?.getAnimations({ subtree: true }).forEach(animation => animation.cancel())
      cancelAnimationFrame(frame)
      frame = lagX = lagY = 0
      cursor.style.removeProperty('--trail')
      root.removeAttribute('data-cursor')
      cursor.removeAttribute('data-pressed')
      lastTarget = null
    }

    function track(event: PointerEvent) {
      if (!mouse.matches || event.pointerType !== 'mouse' || !(event.target instanceof Element) ||
          event.target.closest('.reel-viewer')) {
        if (lastTarget) hide()
        return
      }
      if (lastTarget && !reduced.matches && (x !== event.clientX || y !== event.clientY)) {
        lagX += x - event.clientX
        lagY += y - event.clientY
        const limit = Math.min(1, 11 / Math.hypot(lagX, lagY))
        lagX *= limit
        lagY *= limit
        if (!frame) {
          previous = performance.now()
          frame = requestAnimationFrame(follow)
        }
      }
      const moved = lastTarget ? Math.hypot(event.clientX - x, event.clientY - y) : 0
      if (event.target !== lastTarget) {
        cursor.dataset.mode = cursorMode(event.target)
        if (!lastTarget) root.setAttribute('data-cursor', '')
        lastTarget = event.target
      }
      // Space glints by travel distance, independent of mouse polling rate.
      if (reduced.matches || cursor.dataset.mode === 'scrub' || cursor.dataset.mode === 'seek') {
        distance = 0
      } else if (moved > 0) {
        distance += moved
        const count = Math.min(3, Math.floor(distance / 17))
        for (let i = 0; i < count; i++) {
          sparkle(event.clientX + (x - event.clientX) * i / count,
            event.clientY + (y - event.clientY) * i / count)
        }
        distance %= 17
      }
      x = event.clientX
      y = event.clientY
      cursor.style.transform = `translate3d(${x}px, ${y}px, 0)`
      cursor.toggleAttribute('data-pressed', Boolean(event.buttons & 1))
      if (event.type === 'pointerdown' && event.button === 0 && !reduced.matches) {
        exposure.animate(
          [{ opacity: .85, transform: 'scale(.5)' }, { opacity: 0, transform: 'scale(1.85)' }],
          { duration: 360, easing: 'cubic-bezier(.16,.75,.3,1)' },
        )
      }
    }

    const controller = new AbortController()
    const options = { signal: controller.signal, capture: true }
    for (const type of ['pointermove', 'pointerover', 'pointerdown', 'pointerup'] as const) {
      document.addEventListener(type, track, options)
    }
    document.addEventListener('pointercancel', hide, options)
    root.addEventListener('pointerleave', hide, options)
    window.addEventListener('blur', hide, options)
    mouse.addEventListener('change', hide, options)
    return () => {
      controller.abort()
      hide()
    }
  }, [])

  return (
    <>
      <div ref={glitter} className="cursor-glitter" aria-hidden="true">
        {Array.from({ length: 28 }, (_, index) => <i key={index} />)}
      </div>
      <div ref={ref} className="portfolio-cursor" aria-hidden="true">
        <svg width="48" height="48" viewBox="-24 -24 48 48" fill="none" stroke="currentColor">
          <circle className="exposure" r="15" />
          <circle className="orbit" r="15" />
          <path className="spark" fill="currentColor" stroke="none"
            d="M0 -7 Q1 -1 7 0 Q1 1 0 7 Q-1 1 -7 0 Q-1 -1 0 -7" />
          <path className="finder" d="M-9 -12h-8v7 M9 -12h8v7 M-9 12h-8v-7 M9 12h8v-7" />
          <circle className="point" r="2" fill="currentColor" />
          <path className="needle" d="M0 -12V14 M-4 -14H4L0 -9Z" fill="currentColor" />
          <path className="arrows" d="M-8 -4L-12 0L-8 4 M8 -4L12 0L8 4" />
        </svg>
      </div>
    </>
  )
}
