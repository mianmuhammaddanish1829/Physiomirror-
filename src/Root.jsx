import { useEffect, useRef, useState } from 'react'
import App from './App.jsx'
import { supabase } from './supabase'

const box = { maxWidth: 340, margin: '60px auto', padding: 16, display: 'grid', gap: 12 }
const field = { padding: 14, fontSize: 16, borderRadius: 8, border: '1px solid #888' }
const button = { ...field, cursor: 'pointer', fontWeight: 600 }

export default function Root() {
  const [session, setSession] = useState(null)
  const [guest, setGuest] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState('')
  const signingUp = useRef(false)

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, s) => {
      if (signingUp.current) return
      // purane guest (anonymous) session ko login na samjho
      setSession(s && !s.user.is_anonymous ? s : null)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const logout = async () => {
    await supabase.auth.signOut()
    setSession(null)
    setGuest(false)
  }

  const missing = () => {
    if (email && password.length >= 6) return false
    setMsg('Email aur kam az kam 6 characters ka password likhein.')
    return true
  }

  const login = async () => {
    if (missing()) return
    setMsg('Please wait...')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setMsg(error ? error.message : '')
  }

  const signUp = async () => {
    if (missing()) return
    setMsg('Please wait...')
    signingUp.current = true
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: window.location.origin },
      })
      if (error) {
        setMsg(error.message)
        return
      }
      if (data.session) {
        await supabase.auth.signOut()
        setMsg('Account ban gaya. Ab Log in karein.')
      } else {
        setMsg('Apni email check karein aur link par click karein. Account pehle se hai to Log in karein.')
      }
    } finally {
      signingUp.current = false
    }
  }

  if (session || guest) {
    return (
      <>
        <App />
        <button onClick={logout} style={{ ...button, position: 'fixed', top: 8, right: 8, zIndex: 1000 }}>
          {session ? 'Log out' : 'Log in'}
        </button>
      </>
    )
  }

  return (
    <div style={box}>
      <h1>NeuroPhysio</h1>
      <input style={field} type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
      <input style={field} type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} />
      <button style={button} onClick={login}>Log in</button>
      <button style={button} onClick={signUp}>Sign up</button>
      <button style={button} onClick={() => setGuest(true)}>Continue as guest</button>
      <p>{msg}</p>
    </div>
  )
}