import { createClient } from '@supabase/supabase-js'
import nodemailer from 'nodemailer'

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()

  const token = (req.headers.authorization || '').replace('Bearer ', '')
  if (!token) return res.status(401).end()

  const db = createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_ANON_KEY,
    { global: { headers: { Authorization: `Bearer ${token}` } } }
  )
  const { data: { user } } = await db.auth.getUser(token)
  if (!user) return res.status(401).end()

  const { data, error } = await db.from('history')
    .select('exercise,reps,score,created_at')
    .order('created_at', { ascending: false })
    .limit(10)
  if (error) return res.status(500).end()

  const mail = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD }
  })
  await mail.sendMail({
    from: process.env.GMAIL_USER,
    to: user.email,
    subject: 'Your NeuroPhysio history',
    text: data.map(r => `${r.created_at}: ${r.exercise}, reps ${r.reps}, score ${r.score}`).join('\n')
  })
  res.status(200).json({ ok: true })
}
