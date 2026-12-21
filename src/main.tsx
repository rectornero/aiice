import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { sound } from './audio/sound'
import { installPwa } from './offline/pwa'
import { UpdateToast } from './offline/OfflineUI'
import './styles.css'
import './theme.css'
import './ui/table.css'

sound.install()
// offline play: service worker, online/offline state, install prompt (docs/offline.md)
installPwa()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    <UpdateToast />
  </StrictMode>,
)
