import type { Metadata } from 'next'
import { profile } from './profile'
import '@fontsource/anton/latin-400.css'
import '@fontsource-variable/dm-sans/index.css'
import '@fontsource/bodoni-moda/latin-500-italic.css'
import '@fontsource/caveat/latin-400.css'
import './globals.css'

const name = 'Hardik Raghuvanshi'
const title = `${name} | Video Editor & Content Strategist`
const description = 'Professional video editor and content strategist specializing in high-retention YouTube videos, Shorts, Reels, gaming and real estate content.'

const images = [{
  url: '/hardik-preview.jpg',
  width: 1200,
  height: 630,
  alt: 'Hardik Raghuvanshi, video editor and content strategist with 2+ years of experience',
}]

export const metadata: Metadata = {
  metadataBase: new URL('https://hardik-raghuvanshi.vercel.app'),
  title,
  description,
  authors: [{ name }],
  verification: { google: 'SRtJpNAy4ESZaLfePr2QscHQv_LSxS979RQVrATzncY' },
  alternates: { canonical: '/' },
  openGraph: { type: 'website', siteName: name, url: '/', title, description, images },
  twitter: { card: 'summary_large_image', creator: profile.x, title, description, images },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>
}
