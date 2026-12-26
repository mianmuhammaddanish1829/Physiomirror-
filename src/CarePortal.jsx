import { useEffect, useState } from "react";
import "./care.css";

const CONDITIONS = ["Knee osteoarthritis","Low back pain","Neck pain","Rotator cuff pain","Frozen shoulder","Sciatica","Plantar fasciitis","Ankle sprain","Tennis or golfer's elbow","Hip osteoarthritis"];
const when = (d) => new Date(d).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });

// Call this when an exercise ends (patient logged in)
export async function saveReport(supabase, { exercise, reps, score }) {
  const { data: { user } } = await supabase.auth.getUser();
  const { data: links, error } = await supabase.from("care_links").select("id").ilike("patient_email", user.email);
  if (error) throw error;
  for (const l of links) {
    const res = await supabase.from("care_items").insert({ link_id: l.id, kind: "report", exercise, reps, score });
    if (res.error) throw res.error;
  }
}

export default function CarePortal({ supabase, onAssigned }) {
  const [state, setState] = useState(null);
  const [openId, setOpenId] = useState(null);
  const [error, setError] = useState("");

  async function load() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return setError("Please log in first.");
    const doc = await supabase.from("care_doctors").select("id").eq("id", user.id);
    const links = await supabase.from("care_links").select("*").order("patient_name");
    if (doc.error || links.error) return setError((doc.error || links.error).message);
    const isDoctor = doc.data.length > 0;
    setState({ user, isDoctor, links: links.data.filter((l) => isDoctor
      ? l.doctor_id === user.id
      : l.patient_email.toLowerCase() === user.email.toLowerCase()) });
  }
  useEffect(() => { load(); }, []);

  if (error) return <p className="care care-error">{error}</p>;
  if (!state) return <p className="care">Loading…</p>;
  const { user, isDoctor, links } = state;
  const open = links.find((l) => l.id === openId) || (!isDoctor && links[0]);

  return (
    <div className="care">
      <header>
        <h1>{isDoctor ? "My patients" : "My recovery"}</h1>
        <p>{isDoctor ? `${links.length} patient(s) in your care` : "Your plan, reports and messages from your physiotherapist"}</p>
      </header>
      {isDoctor && <AddPatient supabase={supabase} onDone={load} onAssigned={onAssigned} />}
      {links.length === 0 && <p className="card">{isDoctor ? "Add your first patient above." : "No plan yet. Ask your physiotherapist to add this email address."}</p>}
      {links.length > (isDoctor ? 0 : 1) && (
        <div className="people">
          {links.map((l) => (
            <button key={l.id} className={open?.id === l.id ? "person on" : "person"} onClick={() => setOpenId(l.id)}>
              <b>{isDoctor ? l.patient_name : l.conditions.join(", ")}</b>
              <span>{l.days} days a week</span>
            </button>
          ))}
        </div>
      )}
      {open && <Room key={open.id} supabase={supabase} link={open} user={user} isDoctor={isDoctor} />}
    </div>
  );
}

function AddPatient({ supabase, onDone, onAssigned }) {
  const empty = { patient_name: "", patient_email: "", days: 3, conditions: [] };
  const [f, setF] = useState(empty);
  const [note, setNote] = useState("");
  const set = (k, v) => setF({ ...f, [k]: v });
  const toggle = (c) => set("conditions", f.conditions.includes(c) ? f.conditions.filter((x) => x !== c) : [...f.conditions, c]);

  async function submit(e) {
    e.preventDefault();
    if (!f.conditions.length) return setNote("Choose at least one condition.");
    const row = { ...f, patient_email: f.patient_email.trim().toLowerCase() };
    const { error } = await supabase.from("care_links").insert(row);
    if (error) return setNote(error.message);
    try {
      await onAssigned?.(row);
      setNote(onAssigned ? "Patient assigned and emailed." : "Patient assigned.");
    } catch { setNote("Patient assigned, but the email was not sent."); }
    setF(empty);
    onDone();
  }

  return (
    <form className="card" onSubmit={submit}>
      <h2>Add a patient</h2>
      <div className="row">
        <label>Name<input required value={f.patient_name} onChange={(e) => set("patient_name", e.target.value)} /></label>
        <label>Email<input required type="email" value={f.patient_email} onChange={(e) => set("patient_email", e.target.value)} /></label>
      </div>
      <p className="lab">Exercise days per week</p>
      <div className="chips">
        {[1,2,3,4,5,6,7].map((d) => <button type="button" key={d} aria-pressed={f.days === d} onClick={() => set("days", d)}>{d}</button>)}
      </div>
      <p className="lab">Conditions</p>
      <div className="chips">
        {CONDITIONS.map((c) => <button type="button" key={c} aria-pressed={f.conditions.includes(c)} onClick={() => toggle(c)}>{c}</button>)}
      </div>
      <button className="main">Assign patient</button>
      <p role="status">{note}</p>
    </form>
  );
}

function Room({ supabase, link, user, isDoctor }) {
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");

  async function load() {
    const { data, error } = await supabase.from("care_items").select("*").eq("link_id", link.id).order("created_at");
    if (error) setError(error.message); else setItems(data);
  }
  useEffect(() => {
    load();
    const ch = supabase.channel("care-" + link.id)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "care_items", filter: `link_id=eq.${link.id}` }, load)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [link.id]);

  async function send(e, extra) {
    e.preventDefault();
    const form = e.target;
    const body = form.body.value.trim();
    if (!body) return;
    const { error } = await supabase.from("care_items").insert({ link_id: link.id, body, ...extra });
    if (error) return setError(error.message);
    form.reset();
    setError("");
    load();
  }

  const reports = items.filter((i) => i.kind === "report").reverse();
  return (
    <div className="room">
      <section className="card">
        <h2>Exercise reports</h2>
        {!reports.length && <p>No reports yet. They appear after an exercise session.</p>}
        {reports.map((r) => (
          <article key={r.id}>
            <div className="score">{r.score ?? "–"}</div>
            <div>
              <b>{r.exercise}</b>
              <small>{r.reps} reps, {when(r.created_at)}</small>
              {items.filter((i) => i.report_id === r.id).map((v) => <p key={v.id} className="review">Physiotherapist: {v.body}</p>)}
              {isDoctor && (
                <form onSubmit={(e) => send(e, { kind: "review", report_id: r.id })}>
                  <input name="body" aria-label="Review" placeholder="Write a review" />
                  <button>Send review</button>
                </form>
              )}
            </div>
          </article>
        ))}
      </section>
      <section className="card">
        <h2>Messages</h2>
        <div className="chat">
          {items.filter((i) => i.kind === "message").map((m) => (
            <p key={m.id} className={m.sender === user.id ? "mine" : ""}>{m.body}<small>{when(m.created_at)}</small></p>
          ))}
        </div>
        <form onSubmit={(e) => send(e, { kind: "message" })}>
          <input name="body" aria-label="Message" placeholder={isDoctor ? "Message your patient" : "Message your physiotherapist"} />
          <button>Send</button>
        </form>
        {error && <p className="care-error" role="alert">{error}</p>}
      </section>
    </div>
  );
}
