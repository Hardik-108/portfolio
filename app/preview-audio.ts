// If the browser blocks audible playback, keep the shared controls in sync.
export function playHover(video: HTMLVideoElement, muted: boolean, onBlocked: () => void) {
  video.muted = muted
  video.play().catch((error) => {
    if (error.name === 'NotAllowedError' && video.isConnected && !video.muted) {
      video.muted = true
      onBlocked()
      void video.play().catch(() => {})
    }
  })
}
