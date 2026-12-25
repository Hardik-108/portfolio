import type { Ref } from 'react'
import { Headphones, Play } from 'lucide-react'
import './entry.css'

const strips = [
  ['films/long-way', 'reels/after-hours', 'reels/motion', 'films/stillwater'],
  ['films/undertow', 'reels/altitude', 'reels/sequence', 'films/night-drive'],
]

export default function Entry({ button }: { button: Ref<HTMLButtonElement> }) {
  return (
    <div className="entry">
      <div className="entry-film" aria-hidden="true">
        {strips.map((stills, side) => (
          <div className="entry-strip" key={side}>
            <div>
              {[...stills, ...stills, ...stills].map((image, i) => (
                <span key={i} style={{ backgroundImage: `url(/${image}.jpg)` }} />
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="entry-frame" aria-hidden="true">
        <span>REC</span>
        <span>00:00:00:00</span>
      </div>
      <div className="entry-title">
        <div className="entry-name">
          Hardik
          <svg viewBox="0 0 540 210" fill="none" aria-hidden="true">
            <path d="M31 113C-111 235 477 145 509 54Q519 25 433 37" stroke="url(#entry-line)" />
            <defs>
              <linearGradient id="entry-line">
                <stop stopColor="#ffe19a" stopOpacity=".1" />
                <stop offset=".5" stopColor="#ffdc8a" />
                <stop offset="1" stopColor="#ffe9ba" stopOpacity=".5" />
              </linearGradient>
            </defs>
            <path className="entry-star" fill="#fff0c7" d="M495 49Q505 48 506 35Q507 48 517 49Q507 50 506 63Q505 50 495 49" />
          </svg>
        </div>
        <p>Video Editor <span aria-hidden="true">✦</span> Content Strategist</p>
      </div>
      <button hidden ref={button} className="enter" type="button">
        <Play size={17} fill="currentColor" aria-hidden="true" />
        Enter Portfolio
      </button>
      <p className="entry-audio"><Headphones size={16} aria-hidden="true" /> Best with sound</p>
    </div>
  )
}
