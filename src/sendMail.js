import { supabase } from './supabase'

// returns true if the email was sent (works on the deployed site, not with npm run dev)
export default async function sendMail(body) {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) return false
  const res = await fetch('/api/send-plan', {
    method: 'POST',
    headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).catch(() => null)
  return !!res?.ok
}
