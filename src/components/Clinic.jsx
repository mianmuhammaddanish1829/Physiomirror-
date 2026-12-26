import { useCallback, useEffect, useState } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from "recharts";
import sendMail from "../sendMail";
import { supabase } from "../supabase";
import { approved, urdu } from "../conditions/approved";
import { cameraMoves } from "../conditions/cameraMoves";
import { conditions } from "../conditions/exercises";
import "./clinic.css";
import DoctorPortal from "./DoctorPortal";

const english = Object.fromEntries(conditions.flatMap((c) => c.exercises.map((e) => [e.name, e.how])));
const when = (d) => new Date(d).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });

// chat and reviews for one plan
function useNotes(planId) {
  const [notes, setNotes] = useState([]);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    const { data, error } = await supabase.from("plan_notes").select("*").eq("plan_id", String(planId)).order("created_at");
    if (error) setError(error.message); else setNotes(data);
  }, [planId]);
    useEffect(() => {
    load();
    const timer = setInterval(load, 3000);
    return () => clearInterval(timer);
  }, [load]);
  async function send(e, sessionId = null) {
    e.preventDefault();
    const form = e.target;
    const body = form.body.value.trim();
    if (!body) return;
    const { error } = await supabase.from("plan_notes").insert({ plan_id: String(planId), session_id: sessionId && String(sessionId), body });
    if (error) return setError(error.message);
    form.reset(); setError(""); load();
  }
  return { notes, send, error };
}

function SendBox({ onSubmit, label }) {
  return (
    <form className="talk" onSubmit={onSubmit}>
      <input name="body" aria-label={label} placeholder={label} />
      <button className="primary">Send</button>
    </form>
  );
}

// reports, reviews and chat: used by both doctor and patient
function Care({ plan, userId, isDoctor, chatOnly }) {
  const { notes, send, error } = useNotes(plan.id);
  const sessions = [...plan.sessions].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 10);
  return (
    <>
      {!chatOnly && <>
      <h3>Exercise reports</h3>
      {!sessions.length && <p>No sessions yet.</p>}
      {sessions.map((s) => (
        <div key={s.id} className="session">
          <strong>{s.exercise}</strong>
          <div>{when(s.created_at)}. Range {s.range ?? "not recorded"}°, pain after {s.pain_after ?? "not recorded"}/10</div>
          {notes.filter((n) => n.session_id === String(s.id)).map((n) => <p key={n.id} className="review">Doctor’s review: {n.body}</p>)}
          {isDoctor && <SendBox label="Write a review" onSubmit={(e) => send(e, s.id)} />}
        </div>
      ))}
      </>}
      <h3>Messages</h3>
      <div className="chat">
        {notes.filter((n) => !n.session_id).map((n) => (
          <p key={n.id} className={n.sender === userId ? "mine" : ""}>{n.body}<br /><small>{when(n.created_at)}</small></p>
        ))}
      </div>
      <SendBox label={isDoctor ? "Message your patient" : "Message your doctor"} onSubmit={send} />
      {error && <p className="warning">{error}</p>}
    </>
  );
}

const weekDays = (plan) => new Set(plan.sessions.filter((s) => new Date(s.created_at) > Date.now() - 7 * 864e5)
  .map((s) => new Date(s.created_at).toDateString())).size;

function Progress({ plan, userId, onRemove }) {
  const done = [...plan.sessions].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const link = `${window.location.origin}/?plan=${plan.invite}`;
  return (
    <div className="panel">
      <h2>{plan.patient_name}</h2>
      {!plan.patient_id && <p>Not joined yet. Send this link:<br /><input readOnly value={link} onFocus={(e) => e.target.select()} /></p>}
      {plan.items.map((item) => {
        const rows = done.filter((s) => s.exercise === item.name)
          .map((s) => ({ date: new Date(s.created_at).toLocaleDateString(), range: s.range, pain: s.pain_after }));
        return (
          <details key={item.name}>
            <summary>{item.name}: {item.reps} reps{item.goal ? `, goal ${item.goal}°` : ""}, {rows.length} sessions</summary>
            {rows.length > 0 && (
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={rows}>
                  <XAxis dataKey="date" fontSize={11} />
                  <YAxis yAxisId="r" width={32} />
                  <YAxis yAxisId="p" orientation="right" domain={[0, 10]} width={28} />
                  <Tooltip /><Legend />
                  <Line yAxisId="r" dataKey="range" name="Range (°)" stroke="#0b7a75" />
                  <Line yAxisId="p" dataKey="pain" name="Pain after" stroke="#c0392b" />
                </LineChart>
              </ResponsiveContainer>
            )}
          </details>
        );
      })}
      <Care plan={plan} userId={userId} isDoctor />
      <button className="secondary" onClick={onRemove}>Delete patient plan</button>
    </div>
  );
}

export default function Clinic({ role, onStart }) {
  const [user, setUser] = useState(undefined);
  const [plans, setPlans] = useState([]);
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [days, setDays] = useState(3);
  const [items, setItems] = useState({});
  const [lang, setLang] = useState("en");
  const [, setCode] = useState(() => localStorage.getItem("plan-invite"));

  const load = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    const me = session && !session.user.is_anonymous ? session.user : null;
    setUser(me);
    if (!me) return;
    const { data, error } = await supabase.from("plans").select("*, sessions(*)").order("created_at");
    if (error) setMessage(error.message);
    else setPlans(data);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function create() {
    const chosen = Object.entries(items).filter(([, v]) => v).map(([n, v]) => ({ name: n, ...v }));
    if (!name.trim() || !email.includes("@") || !chosen.length) return setMessage("Enter a name and email, and choose at least one exercise.");
    const { data, error } = await supabase.from("plans")
      .insert({ patient_name: name.trim(), patient_email: email.trim().toLowerCase(), days_per_week: days, items: chosen })
      .select("id").single();
    if (error) return setMessage(error.message);
    setName(""); setEmail(""); setItems({}); load();
    setMessage((await sendMail({ planId: data.id })) ? "Invite email sent." : "Plan saved, but the email was not sent. Open the patient below and send the link yourself.");
  }

  async function remove(id) {
    if (!confirm("Delete this plan and all its results?")) return;
    const { error } = await supabase.from("plans").delete().eq("id", id);
    if (error) setMessage(error.message); else load();
  }

  async function accept() {
    const { error } = await supabase.rpc("claim_my_plans");
    if (error) return setMessage(error.message);
    localStorage.removeItem("plan-invite"); setCode(null); setMessage(""); load();
  }

  const change = (n, key, value) => setItems({ ...items, [n]: { ...items[n], [key]: Number(value) } });

  if (user === undefined) return <p>Loading...</p>;
  if (!user) return <p className="warning">Log in (not as guest) to use patient plans. Press the Log in button at the top right.</p>;

  const mine = plans.filter((p) => p.patient_id === user.id);
  const patients = plans.filter((p) => p.physio_id === user.id);
  const pending = plans.filter((p) => !p.patient_id && p.physio_id !== user.id);

  return (
    <section className="clinic">
      {message && <p className="warning" role="status">{message}</p>}
      {pending.length > 0 && (
        <div className="panel">
          <p>Your doctor assigned you exercises. They will see your name, exercise results and pain scores.</p>
          <p dir="rtl">آپ کا ڈاکٹر آپ کا نام، ورزش کے نتائج اور درد کا اسکور دیکھ سکے گا۔</p>
          <button className="primary" onClick={accept}>I agree, show my exercises</button>
        </div>
      )}

      {role !== "doctor" && mine.length === 0 && pending.length === 0 && <p>No exercises assigned yet. Log in with the email your doctor used.</p>}
      {role !== "doctor" && mine.length > 0 && (
        <>
          <h1>My recovery</h1>
          <button className="secondary" onClick={() => setLang(lang === "en" ? "ur" : "en")}>{lang === "en" ? "اردو" : "English"}</button>
          {mine.map((plan) => {
            const list = plan.items.map((i) => ({
              ...cameraMoves[i.name], name: i.name, target: i.reps, goal: i.goal, planId: plan.id,
              description: (lang === "ur" && urdu[i.name]) || english[i.name],
            }));
            return (
              <div key={plan.id}>
                <p>{weekDays(plan)} of {plan.days_per_week} exercise days done in the last 7 days</p>
                <div className="grid">
                  {list.map((ex) => (
                    <div key={ex.name} className="panel">
                      <h2>{ex.name}</h2>
                      <p dir="auto">{ex.description}</p>
                      <button className="primary" onClick={() => onStart(ex, list, plan.patient_name)}>
                        {lang === "ur" ? "ورزش شروع کریں" : "Start exercise"} ({ex.target})
                      </button>
                    </div>
                  ))}
                </div>
                <div className="panel"><Care plan={plan} userId={user.id} /></div>
              </div>
            );
          })}
        </>
      )}

      {role === "doctor" && (
        <DoctorPortal user={user} patients={patients} message={message}
          renderPatient={(p) => <Progress key={p.id} plan={p} userId={user.id} onRemove={() => remove(p.id)} />}
          renderChat={(p) => <Care plan={p} userId={user.id} isDoctor chatOnly />}
          addForm={(
        <div className="panel">
          <h2>Add a patient</h2>
          <div className="grid">
            <div><label htmlFor="plan-name">Name</label><input id="plan-name" value={name} onChange={(e) => setName(e.target.value)} /></div>
            <div><label htmlFor="plan-email">Email</label><input id="plan-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          </div>
          <p>Exercise days per week</p>
          <div className="chips">
            {[1, 2, 3, 4, 5, 6, 7].map((d) => <button key={d} className="chip" aria-pressed={days === d} onClick={() => setDays(d)}>{d}</button>)}
          </div>
          <p>Choose a condition, then tap exercises</p>
          {conditions.map((c) => (
            <details key={c.name}>
              <summary>{c.name}</summary>
              <div className="chips">
                {c.exercises.map(({ name: n }) => (
                  <button key={n} className="chip" aria-pressed={!!items[n]}
                    onClick={() => setItems({ ...items, [n]: items[n] ? null : { reps: 10, goal: 0 } })}>
                    {n}{!approved.includes(n) && " (not yet tested)"}
                  </button>
                ))}
              </div>
              {c.exercises.filter(({ name: n }) => items[n]).map(({ name: n }) => (
                <div key={n} className="grid">
                  <strong>{n}</strong>
                  <label>Reps <input type="number" min="1" max="30" value={items[n].reps} onChange={(e) => change(n, "reps", e.target.value)} /></label>
                  <label>Goal in degrees (0 = none) <input type="number" min="0" max="180" value={items[n].goal} onChange={(e) => change(n, "goal", e.target.value)} /></label>
                </div>
              ))}
            </details>
          ))}
          <button className="primary" onClick={create}>Assign and email patient</button>
        </div>
          )} />
      )}
    </section>
  );
}
