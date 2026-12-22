import { useEffect, useState } from 'react'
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

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const logout = async () => {
    await supabase.auth.signOut()
    setGuest(false)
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

  const run = async (action) => {
    setMsg('Please wait...')
    const { error } = await supabase.auth[action]({ email, password })
    setMsg(error ? error.message : action === 'signUp' ? 'Check your email to confirm' : '')
  }

  return (
    <div style={box}>
      <h1>NeuroPhysio</h1>
      <input style={field} type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
      <input style={field} type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} />
      <button style={button} onClick={() => run('signInWithPassword')}>Log in</button>
      <button style={button} onClick={() => run('signUp')}>Sign up</button>
      <button style={button} onClick={() => setGuest(true)}>Continue as guest</button>
      <p>{msg}</p>
    </div>
  )
}
