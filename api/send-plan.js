import { createClient } from '@supabase/supabase-js'
import nodemailer from 'nodemailer'

// Emails an invite ({ planId }, doctor only) or a session report ({ sessionId }, patient only).
// Recipients always come from the database, never from the request.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()
  const token = (req.headers.authorization || '').replace('Bearer ', '')
  const db = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY,
    { global: { headers: { Authorization: `Bearer ${token}` } } })
  const { data: { user } } = await db.auth.getUser(token)
  if (!user) return res.status(401).end()

  const { planId, sessionId } = req.body || {}
  let to, subject, text
  if (sessionId) {
    const { data: s } = await db.from('sessions').select('*, plans(*)').eq('id', sessionId).single()
    if (!s || s.patient_id !== user.id) return res.status(404).end()
    to = [s.plans.physio_email, user.email].filter(Boolean)
    subject = 'NeuroPhysio exercise report'
    text = `Patient: ${s.plans.patient_name}\nExercise: ${s.exercise}\nReps: ${s.reps}\nScore: ${s.score}%\nRange: ${s.range} degrees\nPain before / after: ${s.pain_before} / ${s.pain_after}\nDate: ${s.created_at}\n\nCamera estimates, not a medical diagnosis.`
  } else {
    const { data: p } = await db.from('plans').select('*').eq('id', planId).single()
    if (!p || p.physio_id !== user.id || !p.patient_email) return res.status(404).end()
    to = p.patient_email
    subject = 'Your physiotherapy exercises'
    text = `${p.physio_email} has assigned you exercises on NeuroPhysio.\n\nOpen this link, then log in or create a Patient account with this email address:\nhttps://${req.headers.host}/?plan=${p.invite}`
  }

  const mail = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD }
  })
  await mail.sendMail({ from: process.env.GMAIL_USER, to, subject, text })
  res.status(200).json({ ok: true })
}
