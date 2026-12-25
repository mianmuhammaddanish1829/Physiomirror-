import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import Root from './Root.jsx'

// keep the invite code through sign up and email confirmation
const invite = new URLSearchParams(window.location.search).get('plan')
if (invite) localStorage.setItem('plan-invite', invite)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
