'use client'

import dynamic from 'next/dynamic'
import { useSyncExternalStore } from 'react'
import Mobile from './mobile'

const Desktop = dynamic(() => import('./desktop'))
const query = '(max-width: 760px), (pointer: coarse) and (hover: none)'

function subscribe(update: () => void) {
  const media = window.matchMedia(query)
  media.addEventListener('change', update)
  return () => media.removeEventListener('change', update)
}

export default function Home() {
  const mobile = useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => true)
  return mobile ? <Mobile /> : <Desktop />
}
