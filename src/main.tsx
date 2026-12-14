import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { sound } from './audio/sound'
import './styles.css'
import './theme.css'
import './palette.css'
import { applyPalette } from './palette'
import './ui/table.css'

sound.install()

applyPalette()
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
