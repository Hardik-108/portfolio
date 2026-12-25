'use client'

import { useEffect, useRef } from 'react'
import { isTimelineScroll } from './film-transition'

export default function Navigation() {
  const bar = useRef<HTMLElement>(null)
  useEffect(() => {
    const header = bar.current!
    const work = document.getElementById('work')!
    const about = document.getElementById('about')!
    const contact = document.getElementById('contact')!
    let timer: number
    function settle() {
      header.removeAttribute('data-scrolling')
      const top = work.getBoundingClientRect().top
      const inAbout = about.getBoundingClientRect().top <= innerHeight * 0.45
      header.toggleAttribute('data-work', !inAbout && top <= innerHeight * 0.45)
      const inContact = contact.getBoundingClientRect().top <= innerHeight * 0.45
      header.toggleAttribute('data-about', inAbout && !inContact)
      header.toggleAttribute('data-contact', inContact)
      header.toggleAttribute('data-between', window.scrollY > 12 && top > 0)
    }
    function scroll() {
      if (isTimelineScroll()) return
      header.setAttribute('data-scrolling', '')
      clearTimeout(timer)
      timer = window.setTimeout(settle, 175)
    }
    settle()
    window.addEventListener('scroll', scroll, { passive: true })
    return () => {
      clearTimeout(timer)
      window.removeEventListener('scroll', scroll)
    }
  }, [])

  return (
    <header className="site-nav" ref={bar}>
      <nav aria-label="Portfolio">
        <a href="#work">Work</a>
        <a href="#about">About</a>
        <a href="#contact">Contact</a>
      </nav>
    </header>
  )
}
