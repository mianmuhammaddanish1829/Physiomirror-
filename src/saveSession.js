import { supabase } from './supabase'

export async function saveSession(exercise, reps, score) {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) return // guest: nothing is saved

  const { error } = await supabase.from('history').insert({ exercise, reps, score })
  if (error) return console.error(error)

  const res = await fetch('/api/send-report', {
    method: 'POST',
    headers: { Authorization: `Bearer ${session.access_token}` }
  })
  if (!res.ok) console.error('Email not sent', res.status)
}
