import { useCallback, useEffect, useState } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from "recharts";
import sendMail from "../sendMail";
import { supabase } from "../supabase";
import { approved, urdu } from "../conditions/approved";
import { cameraMoves } from "../conditions/cameraMoves";
import { conditions } from "../conditions/exercises";

const english = Object.fromEntries(conditions.flatMap((c) => c.exercises.map((e) => [e.name, e.how])));

function Progress({ plan, onRemove }) {
  const done = [...plan.sessions].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const weekAgo = Date.now() - 7 * 864e5;
  const days = new Set(done.filter((s) => new Date(s.created_at) > weekAgo).map((s) => new Date(s.created_at).toDateString())).size;
  const link = `${window.location.origin}/?plan=${plan.invite}`;
  return (
    <div className="panel">
      <h2>{plan.patient_name}</h2>
      {!plan.patient_id && <p>Not joined yet. Send this link:<br /><input readOnly value={link} onFocus={(e) => e.target.select()} /></p>}
      <p className={days < plan.days_per_week ? "warning" : ""}>Last 7 days: {days} of {plan.days_per_week} exercise days</p>
      {plan.items.map((item) => {
        const rows = done.filter((s) => s.exercise === item.name)
          .map((s) => ({ date: new Date(s.created_at).toLocaleDateString(), range: s.range, pain: s.pain_after }));
        return (
          <div key={item.name}>
            <strong style={{ fontSize: 16 }}>{item.name}</strong>
            <p>{item.reps} reps{item.goal ? `, goal ${item.goal}°` : ""}. {rows.length} sessions.</p>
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
          </div>
        );
      })}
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
    setMessage((await sendMail({ planId: data.id })) ? "Invite email sent." : "Plan saved, but the email was not sent. Copy the link below and send it yourself.");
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
  // assigned to this email but not yet accepted
  const pending = plans.filter((p) => !p.patient_id && p.physio_id !== user.id);

  return (
    <section>
      {message && <p className="warning">{message}</p>}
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
          <h1>My exercises</h1>
          <button className="secondary" onClick={() => setLang(lang === "en" ? "ur" : "en")}>{lang === "en" ? "اردو" : "English"}</button>
          {mine.map((plan) => {
            const list = plan.items.map((i) => ({
              ...cameraMoves[i.name], name: i.name, target: i.reps, goal: i.goal, planId: plan.id,
              description: (lang === "ur" && urdu[i.name]) || english[i.name],
            }));
            return list.map((ex) => (
              <div key={plan.id + ex.name} className="panel">
                <h2>{ex.name}</h2>
                <p dir="auto">{ex.description}</p>
                <button className="primary" onClick={() => onStart(ex, list, plan.patient_name)}>
                  {lang === "ur" ? "ورزش شروع کریں" : "Start exercise"} ({ex.target})
                </button>
              </div>
            ));
          })}
        </>
      )}

      {role === "doctor" && (<>
      <h1>My patients</h1>
      <div className="panel">
        <label htmlFor="plan-name">New patient name</label>
        <input id="plan-name" value={name} onChange={(e) => setName(e.target.value)} />
        <label htmlFor="plan-email">Patient email</label>
        <input id="plan-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <label>Exercise days per week <input type="number" min="1" max="7" value={days} onChange={(e) => setDays(Number(e.target.value))} /></label>
        {conditions.map((c) => (
          <details key={c.name}>
            <summary>{c.name}</summary>
            {c.exercises.map(({ name: n }) => (
          <div key={n}>
            <label>
              <input type="checkbox" style={{ width: "auto" }} checked={!!items[n]}
                onChange={(e) => setItems({ ...items, [n]: e.target.checked ? { reps: 10, goal: 0 } : null })} /> {n}{!approved.includes(n) && " (not yet tested)"}
            </label>
            {items[n] && (
              <p>
                Reps <input type="number" min="1" max="30" value={items[n].reps} onChange={(e) => change(n, "reps", e.target.value)} />
                Goal range in degrees (0 = none) <input type="number" min="0" max="180" value={items[n].goal} onChange={(e) => change(n, "goal", e.target.value)} />
              </p>
            )}
          </div>
            ))}
          </details>
        ))}
        <button className="primary" onClick={create}>Assign and email patient</button>
      </div>
      {patients.map((p) => <Progress key={p.id} plan={p} onRemove={() => remove(p.id)} />)}
      </>)}
    </section>
  );
}
