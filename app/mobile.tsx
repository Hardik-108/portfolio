import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { ArrowUpRight, ArrowUp, Check, Copy, Mail, Menu, Monitor, Play, X, Scissors, MessageSquareText } from 'lucide-react'
import { pad, reels } from './projects'
import { mail, profile } from './profile'
import portrait from './portrait.webp'
import './mobile.css'

const entryKey = 'hardik.mobileEntered'

function MobileNav() {
  const [open, setOpen] = useState(false)
  const nav = useRef<HTMLElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    function dismiss(event: Event) {
      if (event.target instanceof Node && !nav.current?.contains(event.target)) setOpen(false)
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setOpen(false)
      toggle.current?.focus()
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  return (
    <nav ref={nav} aria-label="Portfolio">
      <button ref={toggle} type="button" aria-expanded={open} aria-controls="mobile-links"
        aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>
        {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
      </button>
      <div id="mobile-links" hidden={!open}>
        {['Work', 'About', 'Contact'].map(label => (
          <a key={label} href={'#mobile-' + label.toLowerCase()} onClick={() => setOpen(false)}>
            {label}
          </a>
        ))}
      </div>
    </nav>
  )
}

function Gallery() {
  const [selected, select] = useState(0)
  const item = reels[selected]
  const player = useRef<HTMLVideoElement>(null)

  function play(index: number) {
    const video = player.current!
    // Commit the new source before play() so React can't interrupt the tap.
    if (index !== selected) flushSync(() => select(index))
    video.scrollIntoView({ block: 'nearest' })
    // Play directly in the tap handler to preserve the browser's user gesture.
    video.play().catch(() => { /* Native controls remain available for retry. */ })
  }

  return (
    <section id="mobile-work">
      <div className="m-scene">Scene 01<span />{pad(selected + 1)} / {pad(reels.length)}</div>
      <h2>Shorts &amp; Reels</h2>
      <div className="m-player">
        <video ref={player} src={item.film} poster={item.poster} aria-label={item.title}
          controls playsInline preload="none" />
      </div>
      <h3>{item.title}</h3>
      <p>{item.category}{item.demo && ' · Demo'}</p>
      <div className="m-strip" role="group" aria-label="Choose a reel">
        {reels.map((clip, index) => (
          <button key={clip.id} type="button" aria-label={'Play ' + clip.title}
            aria-pressed={selected === index} onClick={() => play(index)}
            style={{ backgroundImage: 'url(' + clip.poster + ')' }}>
            <span>{pad(index + 1)}</span>
          </button>
        ))}
      </div>
    </section>
  )
}

function MobileContact() {
  const [copied, setCopied] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(profile.email)
      setCopied(true)
    } catch {
      window.prompt('Copy email address', profile.email)
    }
  }
  return (
    <section id="mobile-contact" aria-labelledby="m-contact-heading">
      <div className="m-scene">Contact me <span /> ✦</div>
      <h2 id="m-contact-heading">Let’s work<br /><em>together.</em></h2>
      <p>Tell me about your project, your timeline and what you’d like to create.</p>
      <div className="m-slate">
        <a href={mail}><Mail size={21} /> Email me <ArrowUpRight size={22} /></a>
        <button onClick={copy} aria-label="Copy email address">
          <span>{profile.email}</span>{copied ? <Check size={18} /> : <Copy size={18} />}
        </button>
        <span role="status">{copied && 'Email copied'}</span>
      </div>
      {Object.entries({ Discord: profile.discord, X: profile.x }).map(([label, url]) =>
        url && <a key={label} href={url}>{label}</a>)}
      <div className="m-end">
        <em>Hardik</em>
        <a href="#mobile-top">Back to top <ArrowUp size={16} /></a>
      </div>
    </section>
  )
}

export default function Mobile() {
  const [entered, setEntered] = useState(false)
  useEffect(() => {
    try {
      if (sessionStorage.getItem(entryKey)) setEntered(true)
    } catch { /* Storage is optional. */ }
  }, [])

  function enter() {
    try { sessionStorage.setItem(entryKey, 'yes') } catch { /* Continue without storage. */ }
    setEntered(true)
  }

  if (!entered) return (
    <main className="mobile m-notice">
      <div>
        <div className="m-scene">Hardik <span /> Portfolio</div>
        <Monitor size={40} strokeWidth={1.2} aria-hidden="true" />
        <h1>Best viewed<br />on <em>desktop.</em></h1>
        <p>For the full portfolio, please visit on a laptop or desktop computer. This mobile preview includes a short introduction, selected reels and my contact details.</p>
        <button onClick={enter}><Play size={16} fill="currentColor" /> Continue on mobile</button>
      </div>
    </main>
  )

  return (
    <main className="mobile" id="mobile-top">
      <MobileNav />
      <header>
        <p>Hi, I’m</p>
        <h1>Hardik<svg viewBox="0 0 300 110" aria-hidden="true">
          <path d="M34 75 C-80 156 330 68 278 24 Q268 17 244 21" fill="none" stroke="currentColor" />
          <path d="M272 36 Q281 35 282 25 Q283 35 292 36 Q283 37 282 47 Q281 37 272 36" fill="currentColor" />
        </svg></h1>
        <p>Video Editor <span aria-hidden="true">✦</span> Content Strategist</p>
      </header>
      <Gallery />
      <aside>
        <Monitor size={24} aria-hidden="true" />
        <p>To see my full portfolio, including long-form videos, open this site on a laptop or desktop PC.</p>
      </aside>
      <section id="mobile-about" aria-labelledby="m-about-heading">
        <div className="m-scene">About me <span /> ✦</div>
        <div className="m-profile">
          <div className="m-avatar">
            <img src={portrait.src} width={portrait.width} height={portrait.height} alt="Hardik" />
          </div>
          <h2 id="m-about-heading">Behind<br />the <em>edit.</em></h2>
        </div>
        <p>I’m Hardik, a video editor and content strategist. I work with creators and brands across real estate, gaming, education and entertainment.</p>
        <dl>
          <div><dt>Projects</dt><dd>{profile.projectsDelivered}+</dd></div>
          <div><dt>Years editing</dt><dd>{profile.yearsEditing}+</dd></div>
          <div><dt>Clients</dt><dd>{profile.clientsServed}+</dd></div>
        </dl>
        <div className="m-services">
          <div>
            <h3><Scissors aria-hidden="true" />Video editing</h3>
            <p>I edit Reels and YouTube videos in DaVinci Resolve, using motion graphics and typography to make complex ideas easy to follow.</p>
          </div>
          <div>
            <h3><MessageSquareText aria-hidden="true" />Content strategy</h3>
            <p>I review your videos and suggest where to sharpen the hook, change the pace or restructure the story to keep viewers watching.</p>
          </div>
        </div>
      </section>
      <MobileContact />
    </main>
  )
}
