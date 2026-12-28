import { useRef, type Touch, type TouchEvent } from 'react'
import { films } from './projects'

export function useFilmSwipe(index: number, select: (index: number) => void) {
  const start = useRef<Touch | null>(null)
  return {
    onTouchStart(event: TouchEvent) {
      start.current = event.touches.length === 1 ? event.touches[0] : null
    },
    onTouchEnd(event: TouchEvent) {
      const from = start.current
      start.current = null
      if (!from || event.touches.length) return
      const to = event.changedTouches[0]
      const distance = from.clientX - to.clientX
      if (Math.abs(distance) < 40 || Math.abs(distance) <= Math.abs(from.clientY - to.clientY)) return
      event.preventDefault()
      const next = index + Math.sign(distance)
      if (films[next]) select(next)
    },
  }
}
