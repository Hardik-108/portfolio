import southPortlandWave from './south-portland-wave.json'
import marketWave from './before-market-wave.json'
import waves from './demo-waves.json'

export type Reel = {
  id: string
  title: string
  category: string
  durationSeconds: number
  poster: string
  preview: string
  film: string
  storyboard: string
  waveform: number[]
  fps: number
  demo: boolean
}

// Temporary local samples. Replace these records with Hardik's edits.
function demo(id: keyof typeof waves, title: string, category: string, durationSeconds = 8): Reel {
  const base = '/reels/' + id
  return {
    id,
    title,
    category,
    durationSeconds,
    fps: 24,
    demo: true,
    poster: base + '.jpg',
    preview: base + '.mp4',
    film: base + '.mp4',
    storyboard: base + '-strip.jpg',
    waveform: waves[id],
  }
}

// Versioned public delivery URL only. A one-second keyframe interval keeps seeks short.
const southPortland = 'https://res.cloudinary.com/dmwpxrr1z/video/upload/c_scale,w_540,q_auto:good,vc_h264,ki_1/v1798213043/South-Portland-V5.mp4'

export const reels: Reel[] = [
  {
    id: 'south-portland',
    title: 'South Portland',
    category: 'Real Estate',
    durationSeconds: 24.6,
    fps: 30,
    demo: false,
    poster: '/reels/south-portland.jpg',
    preview: southPortland,
    film: southPortland,
    storyboard: '/reels/south-portland-strip.jpg',
    waveform: southPortlandWave,
  },
  {
    id: 'before-market',
    title: 'Before Hitting the Market',
    category: 'Real Estate',
    durationSeconds: 577 / 30,
    fps: 30,
    demo: false,
    poster: '/reels/before-market.jpg',
    preview: '/reels/before-market.mp4',
    film: '/reels/before-market.mp4',
    storyboard: '/reels/before-market-strip.jpg',
    waveform: marketWave,
  },
  demo('after-hours', 'After Hours', 'Automotive'),
  demo('motion', 'In Motion', 'Dance'),
  demo('altitude', 'Altitude', 'Travel'),
  demo('sequence', 'Monochrome', 'Montage'),
]

export const pad = (n: number) => String(n).padStart(2, '0')
// One clock rate keeps timecodes monotonic across different source frame rates.
const fps = Math.max(...reels.map((item) => item.fps))
export function timecode(seconds: number) {
  const frames = Math.floor(seconds * fps + 0.0001)
  const s = Math.floor(frames / fps)
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60, frames % fps].map(pad).join(':')
}

export const visibleClips = 4

// Landscape demo cuts. Replace these entries when full-length edits arrive.
function film(id: string, title: string, category: string) {
  return {
    id,
    title,
    category,
    durationSeconds: 11,
    fps: 24,
    demo: true,
    poster: '/films/' + id + '.jpg',
    film: '/films/' + id + '.mp4',
  }
}

export const films = [
  film('long-way', 'The Long Way', 'Documentary'),
  film('night-drive', 'Night Drive', 'Automotive'),
  film('undertow', 'Undertow', 'Sport'),
  film('stillwater', 'Stillwater', 'Architecture'),
]

function sequence<T extends { durationSeconds: number; fps: number }>(items: T[]) {
  let duration = 0
  const starts = items.map((item) => {
    const time = duration
    duration += item.durationSeconds
    return time
  })
  function locate(time: number) {
    const index = Math.max(
      0,
      starts.findLastIndex((start) => start <= time),
    )
    const item = items[index]
    return {
      index,
      seconds: Math.max(0, Math.min(time - starts[index], item.durationSeconds - 1 / item.fps)),
    }
  }
  return { items, starts, duration, locate }
}

export const shortSequence = sequence(reels)
export const filmSequence = sequence(films)
export const { starts, duration, locate } = shortSequence
