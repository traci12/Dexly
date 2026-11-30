// One shared Web Audio context for music and cries. It's "unlocked" on the first tap/key press
// (browsers, especially on iPhone, only allow sound after the user interacts), so sounds that
// start later — e.g. a cry after its picture has loaded — still play.
let ctx = null

export function getAudioContext() {
  if (!ctx && typeof window !== 'undefined') {
    const AudioContext = window.AudioContext || window.webkitAudioContext
    if (AudioContext) ctx = new AudioContext()
  }
  return ctx
}

export function unlockAudio() {
  const context = getAudioContext()
  if (context && context.state !== 'running') context.resume().catch(() => {})
}

if (typeof window !== 'undefined') {
  for (const event of ['pointerdown', 'keydown', 'touchend']) {
    window.addEventListener(event, unlockAudio, { passive: true })
  }
  // Quiet while the tab is hidden.
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return
    if (document.visibilityState === 'hidden') ctx.suspend().catch(() => {})
    else ctx.resume().catch(() => {})
  })
}
