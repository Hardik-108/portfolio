import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { X } from 'lucide-react'
import type { Reel } from './projects'
import './reel-player.css'

type Clip = Pick<Reel, 'title' | 'film' | 'poster'>

export function useReelPlayer(landscape: boolean) {
  const dialog = useRef<HTMLDialogElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const opener = useRef<HTMLButtonElement | null>(null)
  const [clip, setClip] = useState<Clip | null>(null)

  function open(item: Clip, button: HTMLButtonElement) {
    opener.current = button
    document.querySelectorAll('video').forEach(player => player.pause())
    // Mount the full edit and start it within the original click or tap.
    flushSync(() => setClip(item))
    dialog.current!.showModal()
    void video.current!.play().catch(() => { /* Native play remains available. */ })
  }

  const player = clip && (
    <dialog
      className="reel-viewer"
      data-landscape={landscape || undefined}
      ref={dialog}
      aria-label={clip.title}
      data-lenis-prevent=""
      onClose={() => {
        video.current?.pause()
        setClip(null)
        opener.current?.focus({ preventScroll: true })
      }}
      onClick={event => {
        if (event.target === event.currentTarget) event.currentTarget.close()
      }}
    >
      <button className="viewer-close" type="button" onClick={() => dialog.current?.close()}>
        <X size={17} aria-hidden="true" />
        <kbd>Esc</kbd> to close
      </button>
      <video ref={video} aria-label={clip.title} src={clip.film} poster={clip.poster}
        controls playsInline />
    </dialog>
  )

  return { open, player }
}
