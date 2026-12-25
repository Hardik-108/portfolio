import { useEffect, useState } from 'react'
import { ArrowUpRight, Check, Copy, Mail } from 'lucide-react'
import { mail, profile } from './profile'
import './contact-rows.css'

function DiscordIcon() {
  return (
    <svg
      viewBox="0 0 32 28"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
    >
      <path d="M11 6 10 3Q6 4 4 6Q1 12 1 21Q4 24 10 25L12 22M21 6 22 3Q26 4 28 6Q31 12 31 21Q28 24 22 25L20 22M7 20Q16 25 25 20M7 7Q16 3 25 7" />
      <g fill="currentColor" stroke="none">
        <ellipse cx="11" cy="15" rx="2.5" ry="3" />
        <ellipse cx="21" cy="15" rx="2.5" ry="3" />
      </g>
    </svg>
  )
}

function XIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" strokeWidth="1.7" fill="none">
      <path d="M2 2H8L22 22H16ZM3 22L10 14M14 10L21 2" />
    </svg>
  )
}

export default function ContactRows() {
  const [copied, setCopied] = useState('')
  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(''), 3000)
    return () => clearTimeout(timer)
  }, [copied])

  async function copy(label: string, value: string) {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(label)
    } catch {
      window.prompt('Copy ' + label, value)
    }
  }

  return (
    <>
      <div className="contact-row email-row">
        <a href={mail}>
          <Mail aria-hidden="true" />
          <span>Email me for work<strong>{profile.email}</strong></span>
        </a>
        <button type="button" aria-label="Copy email address" title="Copy email address"
          onClick={() => copy('Email', profile.email)}>
          {copied === 'Email' ? <Check /> : <Copy />}
        </button>
      </div>
      <div className="contact-row">
        <button type="button" title="Copy Discord username" aria-label={'Copy Discord username ' + profile.discord}
          onClick={() => copy('Discord username', profile.discord)}>
          <DiscordIcon />
          <span>Discord<strong>{profile.discord}</strong></span>
          {copied === 'Discord username' ? <Check /> : <Copy />}
        </button>
      </div>
      <div className="contact-row">
        <a href={'https://x.com/' + profile.x.slice(1)} target="_blank" rel="noopener noreferrer">
          <XIcon />
          <span>X<strong>{profile.x}</strong></span>
          <ArrowUpRight aria-hidden="true" />
        </a>
      </div>
      <span className="contact-feedback" role="status">{copied && copied + ' copied'}</span>
    </>
  )
}
