import { useEffect, useState } from 'react'
import { supabase } from '../supabase'

export default function DoctorGate({ user, children }) {
  const [doc, setDoc] = useState(undefined)
  const [form, setForm] = useState({ full_name: '', phone: '' })
  const [file, setFile] = useState(null)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  const load = async () => {
    const { data, error } = await supabase.from('doctors').select('*').eq('user_id', user.id).maybeSingle()
    if (error) return setMsg(error.message)
    setDoc(data)
  }
  useEffect(() => { load() }, [user.id])

  const submit = async (e) => {
    e.preventDefault()
    if (!form.full_name.trim()) return setMsg('Enter your full name.')
    if (!/^\+?[\d\s-]{10,15}$/.test(form.phone.trim())) return setMsg('Enter a valid phone number, like 0300 1234567.')
    if (!file || file.size > 5 * 1024 * 1024) return setMsg('Upload your degree (PDF, JPG or PNG, up to 5 MB).')
    setBusy(true)
    setMsg('Uploading...')
    const path = `${user.id}/${Date.now()}.${file.name.split('.').pop()}`
    let { error } = await supabase.storage.from('degrees').upload(path, file)
    if (!error && doc) ({ error } = await supabase.from('doctors').delete().eq('user_id', user.id))
    if (!error) ({ error } = await supabase.from('doctors').insert({ full_name: form.full_name.trim(), phone: form.phone.trim(), degree_path: path }))
    setBusy(false)
    if (error) return setMsg(error.message)
    setMsg('')
    load()
  }

  if (doc === undefined) return <p role="status">{msg || 'Checking your account...'}</p>
  if (doc?.status === 'approved') return children
  return (
    <div className="login">
      <div className="gate">
        {doc?.status === 'pending' ? (
          <>
            <h2>Waiting for admin approval</h2>
            <p>We received your degree. You can use the doctor portal after an admin approves it.</p>
            <button onClick={load}>Check again</button>
          </>
        ) : (
          <form onSubmit={submit}>
            <h2>Verify your doctor account</h2>
            {doc && <p>Your last request was rejected. Check your details and send it again.</p>}
            <input placeholder="Full name" aria-label="Full name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
            <input type="tel" placeholder="Phone number" aria-label="Phone number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <label>Degree (PDF, JPG or PNG)<input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setFile(e.target.files[0])} /></label>
            <button disabled={busy}>Send for approval</button>
          </form>
        )}
        <p role="status">{msg}</p>
      </div>
    </div>
  )
}
