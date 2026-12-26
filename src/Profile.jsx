import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import './profile.css'

export default function Profile({ user, onClose }) {
  const meta = user.user_metadata
  const [form, setForm] = useState({ first_name: meta.first_name || '', last_name: meta.last_name || '', phone: meta.phone || '' })
  const [photo, setPhoto] = useState('')
  const [msg, setMsg] = useState('')
  const path = `${user.id}/avatar`

  const showPhoto = async () => {
    const { data } = await supabase.storage.from('avatars').createSignedUrl(path, 3600)
    if (data) setPhoto(data.signedUrl)
  }
  useEffect(() => { showPhoto() }, [])

  const upload = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) return setMsg('Choose a JPG, PNG or WebP picture under 2 MB.')
    setMsg('Uploading...')
    const { error } = await supabase.storage.from('avatars').upload(path, file, { upsert: true, contentType: file.type })
    if (error) return setMsg(error.message)
    await showPhoto()
    setMsg('Picture saved.')
  }

  const save = async (e) => {
    e.preventDefault()
    const { error } = await supabase.auth.updateUser({ data: form })
    setMsg(error ? error.message : 'Profile saved.')
  }

  const field = (key, label) => (
    <label>{label}<input required value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} /></label>
  )

  return (
    <div className="profile-back">
      <form className="profile-card" onSubmit={save}>
        <h2>My profile</h2>
        {photo ? <img src={photo} alt="Your profile picture" /> : <div className="no-photo">{form.first_name[0] || '?'}</div>}
        <label>Picture<input type="file" accept="image/jpeg,image/png,image/webp" onChange={upload} /></label>
        {field('first_name', 'First name')}
        {field('last_name', 'Last name')}
        {field('phone', 'Phone number')}
        <label>Email<input value={user.email} readOnly /></label>
        <p role="status">{msg}</p>
        <button>Save profile</button>
        <button type="button" onClick={onClose}>Close</button>
      </form>
    </div>
  )
}
