'use client'

import dynamic from 'next/dynamic'
import { useSyncExternalStore } from 'react'
import Mobile from './mobile'
import { preloadIntro } from './intro-preload'

const Desktop = dynamic(() => {
  preloadIntro()
  return import('./desktop')
})
// Keep the existing mouse layout. Touch devices need enough room for the
// hero's 1.63cqw copy and the timeline below four reels. Mirror in mobile.css.
const desktopQuery = [
  '(min-width: 761px) and (pointer: fine) and (hover: hover)',
  '(orientation: landscape) and (min-width: 860px) and (min-height: 540px)',
].join(', ')

function subscribe(update: () => void) {
  const media = window.matchMedia(desktopQuery)
  media.addEventListener('change', update)
  return () => media.removeEventListener('change', update)
}

export default function Home() {
  const desktop = useSyncExternalStore(subscribe, () => window.matchMedia(desktopQuery).matches, () => false)
  return desktop ? <Desktop /> : <Mobile />
}
