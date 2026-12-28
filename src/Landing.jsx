import { Camera, ChartColumn, Globe, HeartPulse, Stethoscope, User } from 'lucide-react'
import hero from './assets/landing-hero.jpg'
import { conditions } from './conditions/exercises'
import './landing.css'

const features = [
  [Camera, 'AI-powered monitoring', 'Real-time pose tracking and feedback'],
  [Stethoscope, 'Plans from your doctor', 'Exercises assigned for your condition'],
  [ChartColumn, 'Track progress', 'Reps and scores for every session'],
  [Globe, 'English and Urdu', 'Spoken guidance while you move'],
]
const steps = [
  ['Create your account', 'Sign up as a patient or a doctor'],
  ['Follow guided exercises', 'The camera watches your movement'],
  ['Track your progress', 'See how you improve over time'],
]
const accounts = [
  ['patient', 'Patient', User, 'Do your exercises and see your progress.'],
  ['doctor', 'Doctor', Stethoscope, 'Assign plans and follow your patients.'],
]

export default function Landing({ onAuth, onGuest }) {
  return (
    <div className="lp">
      <header>
        <a className="lp-logo" href="#top"><HeartPulse aria-hidden /> PhysioMirror AI</a>
        <nav>
          <a href="#how">How it works</a>
          <a href="#conditions">Conditions</a>
          <a className="lp-btn" href="#accounts">Log in / Sign up</a>
        </nav>
      </header>

      <section className="lp-hero" id="top">
        <div>
          <h1>Your personal AI physiotherapy partner</h1>
          <p>Guided rehabilitation exercises with camera feedback, for patients and doctors.</p>
          <button className="lp-btn" onClick={onGuest}>Try a free session</button>
        </div>
        <img src={hero} alt="Woman doing a squat while the app tracks her form" />
      </section>

      <section className="lp-accounts" id="accounts">
        {accounts.map(([role, label, Icon, text]) => (
          <article key={role} className={role}>
            <Icon size={36} aria-hidden />
            <h2>{label}</h2>
            <p>{text}</p>
            <div>
              <button className="lp-btn" onClick={() => onAuth(role, false)}>{label} log in</button>
              <button className="lp-btn outline" onClick={() => onAuth(role, true)}>{label} sign up</button>
            </div>
          </article>
        ))}
      </section>

      <section className="lp-features">
        {features.map(([Icon, title, text]) => (
          <div key={title}><Icon aria-hidden /><h3>{title}</h3><p>{text}</p></div>
        ))}
      </section>

      <section id="how">
        <h2>Your journey to better health</h2>
        <ol className="lp-steps">
          {steps.map(([title, text]) => <li key={title}><h3>{title}</h3><p>{text}</p></li>)}
        </ol>
      </section>

      <section id="conditions">
        <h2>Supported conditions</h2>
        <ul className="lp-conditions">
          {conditions.map((c) => <li key={c.name}>{c.name}</li>)}
        </ul>
      </section>

      <footer>
        <h2>Ready to start your recovery?</h2>
        <a className="lp-btn" href="#accounts">Create your account</a>
        <p>This app does not replace medical advice. Developed by Mian Muhammad Danish.</p>
      </footer>
    </div>
  )
}
