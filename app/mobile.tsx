import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { ArrowUp, Menu, Monitor, Play, X, Scissors, MessageSquareText } from 'lucide-react'
import { films, pad, reels as shorts } from './projects'
import { useReelPlayer } from './reel-player'
import { useFilmSwipe } from './film-swipe'
import { profile } from './profile'
import ContactRows from './contact-rows'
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

function Gallery({ landscape = false }) {
  const viewer = useReelPlayer(landscape)
  const reels = landscape ? films : shorts
  const [selected, select] = useState(0)
  const swipeHandlers = useFilmSwipe(selected, select)
  const item = reels[selected]
  const player = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const video = player.current
    if (!video) return
    const pauseOffscreen = () => {
      if (video.paused || document.pictureInPictureElement === video ||
          document.fullscreenElement === video ||
          (video as HTMLVideoElement & { webkitDisplayingFullscreen?: boolean }).webkitDisplayingFullscreen) return
      const rect = video.getBoundingClientRect()
      if (rect.bottom <= 0 || rect.top >= window.innerHeight) video.pause()
    }
    const observer = new IntersectionObserver(pauseOffscreen)
    observer.observe(video)
    video.addEventListener('leavepictureinpicture', pauseOffscreen)
    video.addEventListener('webkitendfullscreen', pauseOffscreen)
    document.addEventListener('fullscreenchange', pauseOffscreen)
    return () => {
      observer.disconnect()
      video.removeEventListener('leavepictureinpicture', pauseOffscreen)
      video.removeEventListener('webkitendfullscreen', pauseOffscreen)
      document.removeEventListener('fullscreenchange', pauseOffscreen)
    }
  }, [])

  return (
    <section id={landscape ? 'mobile-films' : 'mobile-work'}>
      {viewer.player}
      <div className="m-scene">Scene {landscape ? '02' : '01'}<span />{pad(selected + 1)} / {pad(reels.length)}</div>
      <h2>{landscape ? 'Long Form' : 'Shorts & Reels'}</h2>
      {landscape ? (
        <button type="button" className="m-film-card" aria-label={'Play ' + item.title}
          {...swipeHandlers}
          style={{ aspectRatio: films[selected].aspectRatio }}
          aria-haspopup="dialog" onClick={event => viewer.open(item, event.currentTarget)}>
          <Image src={item.poster} alt="" fill sizes="(max-width: 820px) 94vw, 780px" />
        </button>
      ) : (
        <div className="m-player">
          <video ref={player} src={item.film} poster={item.poster} aria-label={item.title}
            controls playsInline preload="none" />
        </div>
      )}
      <h3>{item.title}</h3>
      {!landscape && <p>{item.category}</p>}
      {reels.length > 1 && <div className="m-strip" role="group" aria-label={landscape ? 'Choose a film' : 'Choose a reel'}>
        {reels.map((clip, index) => (
          <button key={clip.id} type="button" aria-label={'Play ' + clip.title}
            aria-pressed={selected === index} aria-haspopup="dialog"
            onClick={event => {
              select(index)
              viewer.open(clip, event.currentTarget)
            }}>
            <Image src={clip.poster} alt="" fill sizes="(max-width: 820px) 32vw, 250px"
              quality={95} style={{ objectFit: 'cover' }} />
            <span>{pad(index + 1)}</span>
          </button>
        ))}
      </div>}
    </section>
  )
}

function MobileContact() {
  return (
    <section id="mobile-contact" aria-labelledby="m-contact-heading">
      <div className="m-scene">Contact me <span /> ✦</div>
      <h2 id="m-contact-heading">Let’s work<br /><em>together.</em></h2>
      <p>Tell me about your project, your timeline and what you’d like to create.</p>
      <div className="m-slate">
        <ContactRows />
      </div>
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
        <h1>Important <em>Notice</em></h1>
        <p>This website wasn’t designed for a mobile interface. For the full experience, use a laptop, desktop PC or a large tablet in landscape.</p>
        <p className="mt-4">You can still learn about me, watch my edits and get in touch here.</p>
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
      <Gallery landscape />
      <aside>
        <Monitor size={24} aria-hidden="true" />
        <p>To see my full portfolio, including long-form videos, use a laptop, desktop PC or a large tablet in landscape.</p>
      </aside>
      <section id="mobile-about" aria-labelledby="m-about-heading">
        <div className="m-scene">About me <span /> ✦</div>
        <div className="m-profile">
          <div className="m-avatar">
            <Image src={portrait} sizes="(max-width: 480px) 36vw, 164px" quality={95} alt="Hardik" />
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
