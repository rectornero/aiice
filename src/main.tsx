import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { sound } from './audio/sound'
import './styles.css'
import './theme.css'
import './ui/table.css'

sound.install()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
