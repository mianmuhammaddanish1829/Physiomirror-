export const canStart = (pain, agreed) =>
  pain !== null && (pain < 7 || (pain < 10 && agreed === pain))

export default function PainGate({ pain, agreed, setAgreed }) {
  if (pain === null || pain < 7) return null
  if (pain === 10)
    return <p role="alert">Your pain is high. Please talk to a physiotherapist before exercising.</p>
  return (
    <label role="alert">
      <input type="checkbox" checked={agreed === pain}
        onChange={e => setAgreed(e.target.checked ? pain : null)} />
      Warning: your pain is high. I will go gently and stop if it gets worse.
    </label>
  )
}