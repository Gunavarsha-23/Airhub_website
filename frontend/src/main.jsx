import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// In development, always start with a logged-out state
if (import.meta.env.DEV) {
  try {
    localStorage.removeItem('user_id');
    localStorage.removeItem('first_name');
  } catch {
    // ignore if localStorage is unavailable
  }
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
