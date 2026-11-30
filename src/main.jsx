import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import './index.css'
import './lib/sfx.js' // tap sounds everywhere
import { startMusic } from './lib/music.js'
import { initUpdates } from './lib/update.js'
import App from './App.jsx'

// Background music always plays. Browsers only allow sound after the first tap / key press,
// so it starts then.
const MUSIC_EVENTS = ['pointerdown', 'keydown', 'touchend']
const beginMusic = async () => {
  if (await startMusic()) MUSIC_EVENTS.forEach((event) => window.removeEventListener(event, beginMusic))
}
MUSIC_EVENTS.forEach((event) => window.addEventListener(event, beginMusic))

// Check for a newer version of the app now, on every return to the app, and every 30 min.
initUpdates()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
