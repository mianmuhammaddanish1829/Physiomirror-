import { useEffect, useState } from 'react'
import { supabase } from '../supabase'

export default function AdminPanel() {
  const [rows, setRows] = useState([])
  const [msg, setMsg] = useState('')

  const load = async () => {
    const { data, error } = await supabase.from('doctors').select('*').order('created_at', { ascending: false })
    if (error) return setMsg(error.message)
    setRows(data)
  }
  useEffect(() => { load() }, [])

  const view = async (path) => {
    const tab = window.open('', '_blank') // open first so the popup is not blocked
    const { data, error } = await supabase.storage.from('degrees').createSignedUrl(path, 60)
    if (error) { tab?.close(); return setMsg(error.message) }
    if (tab) tab.location = data.signedUrl
  }
  const review = async (id, status) => {
    const { error } = await supabase.from('doctors').update({ status }).eq('user_id', id)
    if (error) return setMsg(error.message)
    load()
  }

  return (
    <div className="admin">
      <h1>Doctor requests</h1>
      <p role="status">{msg || (rows.length ? '' : 'No requests yet.')}</p>
      {rows.map((d) => (
        <article key={d.user_id}>
          <strong>{d.full_name}</strong>
          <span>{d.email}, {d.phone}</span>
          <span>Status: {d.status}</span>
          <div>
            <button onClick={() => view(d.degree_path)}>View degree</button>
            {d.status !== 'approved' && <button onClick={() => review(d.user_id, 'approved')}>Approve</button>}
            {d.status !== 'rejected' && <button onClick={() => review(d.user_id, 'rejected')}>Reject</button>}
          </div>
        </article>
      ))}
    </div>
  )
}
