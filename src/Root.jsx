import { useEffect, useRef, useState } from 'react'
import App from './App.jsx'
import { supabase } from './supabase'
import './login.css'
import Profile from './Profile.jsx'
import Landing from './Landing.jsx'
import DoctorGate from './components/DoctorGate.jsx'
import AdminPanel from './components/AdminPanel.jsx'

const roles = { patient: 'Patient', doctor: 'Doctor' }

export default function Root() {
  const [session, setSession] = useState(undefined) // undefined = still checking
  const [guest, setGuest] = useState(false)
  const [role, setRole] = useState(() => (localStorage.getItem('plan-invite') ? 'patient' : localStorage.getItem('role') || 'patient'))
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState('')
  const busy = useRef(false)
  const [signup, setSignup] = useState(false)
  const [info, setInfo] = useState({ first_name: '', last_name: '', phone: '' })
  const [showProfile, setShowProfile] = useState(false)
  // false = landing page; invite links open the form directly
  const [authOpen, setAuthOpen] = useState(() => !!localStorage.getItem('plan-invite'))

  const [isAdmin, setIsAdmin] = useState(false)

  useEffect(() => {
    if (!session) return setIsAdmin(false)
    supabase.rpc('is_admin').then(({ data }) => setIsAdmin(data === true))
  }, [session?.user.id])

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, s) => {
      if (!busy.current) setSession(s && !s.user.is_anonymous ? s : null)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const choose = (r) => { setRole(r); setMsg(''); localStorage.setItem('role', r) }

  const openAuth = (r, isNew) => { choose(r); setSignup(isNew); setAuthOpen(true); window.scrollTo(0, 0) }

  const logout = async () => {
    setAuthOpen(false)
    await supabase.auth.signOut()
    setSession(null)
    setGuest(false)
    setShowProfile(false)
  }

  const submit = async (isNew) => {
    if (!email || password.length < 6) return setMsg('Enter your email and a password of at least 6 characters.')
    if (isNew && role === 'patient') {
      if (!info.first_name.trim() || !info.last_name.trim()) return setMsg('Enter your first and last name.')
      if (!/^\+?[\d\s-]{10,15}$/.test(info.phone.trim())) return setMsg('Enter a valid phone number, like 0300 1234567.')
      if (!email.trim().toLowerCase().endsWith('@gmail.com')) return setMsg('Use a Gmail address.')
    }
    setMsg('Please wait...')
    localStorage.setItem('role', role)
    busy.current = true
    try {
      const { data, error } = isNew
        ? await supabase.auth.signUp({ email, password, options: { data: { role, ...(role === 'patient' ? info : {}) }, emailRedirectTo: window.location.origin } })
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
    const app = (
        <App role={current} patientName={[session?.user.user_metadata.first_name, session?.user.user_metadata.last_name].filter(Boolean).join(' ')} />
    )
    return (
      <>
        {isAdmin ? <AdminPanel /> : session && current === 'doctor' ? <DoctorGate user={session.user}>{app}</DoctorGate> : app}
        {session && current === 'patient' && <button className="profile-btn" onClick={() => setShowProfile(true)}>My profile</button>}
        {session && showProfile && <Profile user={session.user} onClose={() => setShowProfile(false)} />}
        <button className="logout" onClick={logout}>{session ? 'Log out' : 'Log in'}</button>
      </>
    )
  }

  if (!authOpen) return <Landing onAuth={openAuth} onGuest={() => setGuest(true)} />

  return (
    <div className="login">
      <div className="login-card">
        <aside>
          <h1>PhysioMirror AI</h1>
          <p>Guided physiotherapy exercises with camera feedback.</p>
        </aside>
        <form onSubmit={(e) => { e.preventDefault(); submit(signup) }}>
          <button type="button" className="link" onClick={() => { setAuthOpen(false); setMsg('') }}>Back to home</button>
          <div className="tabs">
            {Object.entries(roles).map(([id, label]) => (
              <button type="button" key={id} aria-pressed={role === id} onClick={() => choose(id)}>{label}</button>
            ))}
          </div>
          <h2>{roles[role]} {signup ? 'sign up' : 'login'}</h2>
          {signup && role === 'patient' && [['first_name', 'First name'], ['last_name', 'Last name'], ['phone', 'Phone number']].map(([key, label]) => (
            <input key={key} type={key === 'phone' ? 'tel' : 'text'} aria-label={label} placeholder={label} value={info[key]} onChange={(e) => setInfo({ ...info, [key]: e.target.value })} />
          ))}
          <input type="email" aria-label="Email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input type="password" aria-label="Password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button className="main">{signup ? `Create ${roles[role].toLowerCase()} account` : 'Log in'}</button>
          <button type="button" onClick={() => { setSignup(!signup); setMsg('') }}>{signup ? 'I already have an account' : `Create ${roles[role].toLowerCase()} account`}</button>
          {role === 'patient' && <button type="button" className="link" onClick={() => setGuest(true)}>Continue as guest</button>}
          <p role="status">{msg}</p>
        </form>
      </div>
    </div>
  )
}
