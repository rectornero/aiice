import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { sound } from './audio/sound'
import './styles.css'
import './theme.css'

sound.install()

// Inside the Android app (Capacitor): feel like an app, not a web page (see .native in theme.css)
if ((window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.()) {
  document.documentElement.classList.add('native')
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
