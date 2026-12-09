/** Shake the on-screen phone, and vibrate the real one where supported (not on iPhone). */
let timer = null

export function buzzPhone(pattern = [40, 50, 40, 50, 80]) {
  try {
    navigator.vibrate?.(pattern)
  } catch {
    // Not supported: the on-screen shake still happens.
  }
  const root = document.documentElement
  root.classList.remove('is-buzzing')
  void root.offsetWidth // restart the animation
  root.classList.add('is-buzzing')
  clearTimeout(timer)
  timer = setTimeout(() => root.classList.remove('is-buzzing'), 650)
}

/**
 * A big rumble (Rotom's news of a legendary's new location): a long vibration, and the phone —
 * and Rotom's pop-up — shake hard for a moment.
 */
export function rumblePhone() {
  try {
    navigator.vibrate?.([150, 60, 150, 60, 150, 60, 600])
  } catch {
    // Not supported: the on-screen shake still happens.
  }
  const root = document.documentElement
  root.classList.remove('is-rumbling')
  void root.offsetWidth // restart the animation
  root.classList.add('is-rumbling')
  clearTimeout(rumbleTimer)
  rumbleTimer = setTimeout(() => root.classList.remove('is-rumbling'), 1700)
}
let rumbleTimer = null
