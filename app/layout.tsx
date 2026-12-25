import type { Metadata } from 'next'
import '@fontsource/anton/latin-400.css'
import '@fontsource-variable/dm-sans/index.css'
import '@fontsource/bodoni-moda/latin-500-italic.css'
import '@fontsource/caveat/latin-400.css'
import './globals.css'

export const metadata: Metadata = {
  title: 'Hardik — Video Editor & Content Strategist',
  description: 'Video editing for Reels, Shorts and long-form YouTube videos, plus content consulting for creators.',
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>
}
