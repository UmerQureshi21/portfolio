import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import MapJourney from './components/MapJourney.tsx'

// The map journey is the whole site. Apply its colour theme before first paint
// (see .journey-theme in index.css).
document.documentElement.classList.add('journey-theme')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MapJourney />
  </StrictMode>,
)
