const entryKey = 'hardik.portfolioEntered'
let enteredThisVisit = false

export function alreadyEntered() {
  // Rotating back to landscape remounts Hero in the same document.
  if (enteredThisVisit) return true
  const [navigation] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
  try {
    // Opening a link starts a fresh visit, even if the opener copied sessionStorage.
    if (navigation?.type === 'navigate') sessionStorage.removeItem(entryKey)
    return sessionStorage.getItem(entryKey) === 'true'
  } catch {
    return false
  }
}

export function markEntered() {
  enteredThisVisit = true
  try {
    sessionStorage.setItem(entryKey, 'true')
  } catch { /* Entry still works if storage is unavailable. */ }
}

// Start the same media element used by the click handler while the desktop
// bundle downloads. No requests on phones, refresh or reduced motion.
let pending: HTMLAudioElement | undefined

export function preloadIntro() {
  if (typeof window === 'undefined' || alreadyEntered() ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  pending ??= createSound()
}

export function takeIntroSound() {
  const sound = pending ?? createSound()
  pending = undefined
  return sound
}

function createSound() {
  const sound = new Audio()
  sound.preload = 'auto'
  // Native source selection keeps playback inside the original click gesture.
  for (const format of ['flac', 'wav']) {
    const source = document.createElement('source')
    source.type = 'audio/' + format
    source.src = '/sfx/portfolio.' + format
    sound.append(source)
  }
  sound.load()
  return sound
}
