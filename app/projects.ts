import southPortlandWave from './south-portland-wave.json'
import marketWave from './before-market-wave.json'
import ugcWave from './ugc-content-wave.json'
import valorantWave from './valorant-wave.json'
import mirrorWave from './in-the-mirror-wave.json'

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
}

function reel(id: string, title: string, category: string, durationSeconds: number, fps: number, waveform: number[]): Reel {
  const base = '/reels/' + id
  return {
    id, title, category, durationSeconds, fps, waveform,
    poster: base + '.jpg',
    preview: base + '-preview.mp4',
    film: base + '.mp4',
    storyboard: base + '-strip.jpg',
  }
}

// Keep the numbered source order from samples/Short Form.
export const reels: Reel[] = [
  reel('in-the-mirror', 'In the Mirror', 'Talking head reel', 62.3, 30, mirrorWave),
  reel('ugc-content', 'UGC Content', 'Talking head reel', 1106 / 24, 24, ugcWave),
  reel('before-market', 'Before Hitting the Market', 'Real estate reel', 577 / 30, 30, marketWave),
  reel('south-portland', 'South Portland', 'Real estate reel', 24.6, 30, southPortlandWave),
  reel('valorant', 'Valorant', 'Beat sync gaming video', 842 / 60, 60, valorantWave),
]

export const pad = (n: number) => String(n).padStart(2, '0')
// One clock rate keeps timecodes monotonic across different source frame rates.
const fps = Math.max(...reels.map((item) => item.fps))
export function timecode(seconds: number) {
  const frames = Math.floor(seconds * fps + 0.0001)
  const s = Math.floor(frames / fps)
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60, frames % fps].map(pad).join(':')
}

export const visibleClips = Math.min(4, reels.length)

export const films = [
  {
    id: 'twitter-x-intro',
    title: 'Twitter(X) Intro Video',
    category: 'Motion graphics',
    durationSeconds: 3096 / 60,
    fps: 60,
    aspectRatio: 16 / 9,
    poster: '/films/twitter-x-intro.jpg',
    preview: '/films/twitter-x-intro-preview.mp4',
    film: '/films/twitter-x-intro.mp4',
  },
  {
    id: 'rdj-documentary',
    title: 'RDJ Documentary',
    category: 'Documentary',
    durationSeconds: 112,
    fps: 30,
    aspectRatio: 1920 / 824,
    poster: '/films/rdj-documentary.jpg',
    preview: '/films/rdj-documentary.mp4',
    film: '/films/rdj-documentary.mp4',
  },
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
