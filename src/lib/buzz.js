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
