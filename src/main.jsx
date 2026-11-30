import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import './index.css'
import './lib/sfx.js' // tap sounds everywhere
import { initUpdates } from './lib/update.js'
import App from './App.jsx'

// Check for a newer version of the app now, on every return to the app, and every 30 min.
initUpdates()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
