import { memo, type RefObject, type PointerEvent } from 'react'
import { Film } from 'lucide-react'
import { reels, visibleClips, duration, starts, timecode, type Reel } from './projects'

const Strip = memo(function Strip({ item, start }: { item: Reel; start: number }) {
  const interval = Math.ceil(item.durationSeconds / 2)
  const points = item.waveform
    .map((amplitude, i) => 'M' + i + ' ' + (50 - amplitude / 2) + 'v' + amplitude)
    .join('')
  return (
    <>
      <span className="ruler">
        {Array.from({ length: Math.ceil(item.durationSeconds) }, (_, i) => (
          <span key={i} style={{ flexGrow: Math.min(1, item.durationSeconds - i) }}>
            {i % interval === 0 && item.durationSeconds - i >= 4 && timecode(start + i).slice(3)}
          </span>
        ))}
      </span>
      <span className="clip-name">
        <Film />
        {item.title}
      </span>
      <span className="frames" style={{ backgroundImage: 'url(' + item.storyboard + ')' }} />
      <svg
        aria-hidden="true"
        className="wave"
        viewBox={'0 0 ' + item.waveform.length + ' 100'}
        preserveAspectRatio="none"
      >
        <path d={points} stroke="currentColor" strokeWidth=".85" />
      </svg>
    </>
  )
})

type Props = {
  first: number
  index: number
  head: RefObject<HTMLDivElement | null>
  position: RefObject<number>
  seek: (time: number) => void
}

export default function Timeline({ first, index, head, position, seek }: Props) {
  function timeAt(element: HTMLElement, x: number) {
    const rect = element.getBoundingClientRect()
    // Measure the moving track so a pointer still maps to the right frame mid-slide.
    const column = (visibleClips * (x - rect.left)) / rect.width
    const i = Math.max(first, Math.min(first + visibleClips - 1, Math.floor(column)))
    const item = reels[i]
    const seconds = Math.max(0, (column - i) * item.durationSeconds)
    return starts[i] + Math.min(seconds, item.durationSeconds - 1 / item.fps)
  }
  function drag(e: PointerEvent<HTMLDivElement>) {
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      seek(timeAt(e.currentTarget.parentElement!, e.clientX))
  }
  return (
    <div className="edit-timeline">
      <div
        className="track"
        style={{ transform: 'translate3d(' + (-first * 100) / visibleClips + '%,0,0)' }}
      >
        {reels.map((item, i) => (
          <button
            className="clip"
            key={item.id}
            style={{
              left: (i * 100) / visibleClips + '%',
              width: 100 / visibleClips + '%',
            }}
            disabled={i < first || i >= first + visibleClips}
            aria-hidden={i < first || i >= first + visibleClips}
            aria-label={'Timeline: ' + item.title}
            aria-current={i === index ? 'true' : undefined}
            onClick={(e) =>
              seek(e.detail ? timeAt(e.currentTarget.parentElement!, e.clientX) : starts[i])
            }
          >
            <Strip item={item} start={starts[i]} />
          </button>
        ))}
        <div
          ref={head}
          role="slider"
          tabIndex={0}
          className="playhead"
          aria-label="Scrub reels"
          aria-valuemin={0}
          aria-valuemax={duration}
          aria-valuenow={0}
          onKeyDown={(e) => {
            const time = position.current
            const frame = 1 / reels[index].fps
            const next: Record<string, number> = {
              ArrowLeft: time - frame,
              ArrowRight: time + frame,
              ArrowUp: time + frame,
              ArrowDown: time - frame,
              Home: 0,
              End: duration,
              PageUp: time + 1,
              PageDown: time - 1,
            }
            if (Object.hasOwn(next, e.key)) {
              e.preventDefault()
              e.stopPropagation()
              seek(next[e.key])
            }
          }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            drag(e)
          }}
          onPointerMove={drag}
        />
      </div>
    </div>
  )
}
