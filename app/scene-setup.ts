// Keep section geometry and anchors available immediately. On a fresh visit
// give the entry screen a paint before measuring the offscreen scroll scenes.
export function scheduleScene(frames: number, setup: () => () => void) {
  if (!document.documentElement.hasAttribute('data-intro-locked')) return setup()

  let cleanup: (() => void) | undefined
  let frame = requestAnimationFrame(next)
  function next() {
    if (--frames > 0) frame = requestAnimationFrame(next)
    else cleanup = setup()
  }
  return () => {
    cancelAnimationFrame(frame)
    cleanup?.()
  }
}
