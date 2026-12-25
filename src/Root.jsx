import { useEffect, useRef, useState } from 'react'
import App from './App.jsx'
import { supabase } from './supabase'
import './login.css'

const roles = { patient: 'Patient', doctor: 'Doctor' }

export default function Root() {
  const [session, setSession] = useState(undefined) // undefined = still checking
  const [guest, setGuest] = useState(false)
  const [role, setRole] = useState(() => (localStorage.getItem('plan-invite') ? 'patient' : localStorage.getItem('role') || 'patient'))
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState('')
  const busy = useRef(false)

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, s) => {
      if (!busy.current) setSession(s && !s.user.is_anonymous ? s : null)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const choose = (r) => { setRole(r); setMsg(''); localStorage.setItem('role', r) }

  const logout = async () => {
    await supabase.auth.signOut()
    setSession(null)
    setGuest(false)
  }

  const submit = async (isNew) => {
    if (!email || password.length < 6) return setMsg('Enter your email and a password of at least 6 characters.')
    setMsg('Please wait...')
    localStorage.setItem('role', role)
    busy.current = true
    try {
      const { data, error } = isNew
        ? await supabase.auth.signUp({ email, password, options: { data: { role }, emailRedirectTo: window.location.origin } })
        : await supabase.auth.signInWithPassword({ email, password })
      if (error) return setMsg(error.message)
      if (!data.session) return setMsg('Check your email and click the link, then log in.')
      const saved = data.user.user_metadata.role
      if (saved && saved !== role) {
        await supabase.auth.signOut()
        return setMsg(`This is a ${roles[saved]} account. Choose ${roles[saved]} above.`)
      }
      setMsg('')
      setSession(data.session)
    } finally {
      busy.current = false
    }
  }

  if (session === undefined) return null

  if (session || guest) {
    const current = guest ? 'patient' : session.user.user_metadata.role || role
    return (
      <>
        <App role={current} />
        <button className="logout" onClick={logout}>{session ? 'Log out' : 'Log in'}</button>
      </>
    )
  }

  return (
    <div className="login">
      <div className="login-card">
        <aside>
          <h1>NeuroPhysio</h1>
          <p>Guided physiotherapy exercises with camera feedback.</p>
        </aside>
        <form onSubmit={(e) => { e.preventDefault(); submit(false) }}>
          <div className="tabs">
            {Object.entries(roles).map(([id, label]) => (
              <button type="button" key={id} aria-pressed={role === id} onClick={() => choose(id)}>{label}</button>
            ))}
          </div>
          <h2>{roles[role]} login</h2>
          <input type="email" aria-label="Email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input type="password" aria-label="Password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button className="main">Log in</button>
          <button type="button" onClick={() => submit(true)}>Create {roles[role].toLowerCase()} account</button>
          {role === 'patient' && <button type="button" className="link" onClick={() => setGuest(true)}>Continue as guest</button>}
          <p role="status">{msg}</p>
        </form>
      </div>
    </div>
  )
}
