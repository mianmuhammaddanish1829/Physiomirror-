import { useState } from "react";
import { LayoutDashboard, Users, Dumbbell, ClipboardList, Camera, ChartLine, FileText, Calendar, MessageCircle, Bell, Settings, Activity } from "lucide-react";
import { supabase } from "../supabase";
import { conditions } from "../conditions/exercises";
import Results from "./Results";
import "./portal.css";

const MENU = [["Dashboard", LayoutDashboard], ["My Patients", Users], ["Exercise Library", Dumbbell],
  ["Exercise Assignments", ClipboardList], ["Live Exercise Monitoring", Camera], ["Progress Tracking", ChartLine],
  ["Patient Reports", FileText], ["Appointments", Calendar], ["Messages", MessageCircle], ["Notifications", Bell], ["Settings", Settings]];

export default function DoctorPortal({ user, patients, message, addForm, renderPatient, renderChat }) {
  const [page, setPage] = useState("Dashboard");
  const [openId, setOpenId] = useState(null);
  const open = patients.find((p) => p.id === openId);
  const recent = patients.flatMap((p) => p.sessions.map((s) => ({ ...s, patient: p.patient_name })))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  const week = recent.filter((s) => new Date(s.created_at) > Date.now() - 7 * 864e5);

  const picker = (
    <div className="chips">
      {!patients.length && <p>No patients yet. Add one in Exercise Assignments.</p>}
      {patients.map((p) => <button key={p.id} className="chip" aria-pressed={p.id === openId} onClick={() => setOpenId(p.id)}>{p.patient_name}</button>)}
    </div>
  );
  const feed = (
    <div className="panel">
      <h2>Recent activity</h2>
      {!recent.length && <p>No exercise sessions yet.</p>}
      {recent.slice(0, 10).map((s) => <p key={s.id}>{s.patient} finished {s.exercise} on {new Date(s.created_at).toLocaleString()}</p>)}
    </div>
  );

  const pages = {
    Dashboard: <>
      <div className="stats">
        {[["Patients", patients.length], ["Sessions this week", week.length], ["Not joined yet", patients.filter((p) => !p.patient_id).length]]
          .map(([t, n]) => <div key={t} className="panel"><b>{n}</b>{t}</div>)}
      </div>
      {feed}
    </>,
    "My Patients": <>{picker}{open && renderPatient(open)}</>,
    "Exercise Library": conditions.map((c) => (
      <details key={c.name}><summary>{c.name}</summary>
        {c.exercises.map((e) => <p key={e.name}><strong>{e.name}.</strong> {e.how}</p>)}
      </details>
    )),
    "Exercise Assignments": addForm,
    "Live Exercise Monitoring": <p className="panel">Live camera monitoring is not built yet.</p>,
    "Progress Tracking": <>{picker}{open ? renderPatient(open) : <p>Select a patient to see their graphs.</p>}</>,
    "Patient Reports": <Results patients={patients} />,
    Appointments: <p className="panel">Appointments are not built yet.</p>,
    Messages: <>{picker}{open && <div className="panel" key={open.id}>{renderChat(open)}</div>}</>,
    Notifications: feed,
    Settings: <div className="panel"><p>Signed in as {user.email}</p>
      <button className="primary" onClick={async () => { await supabase.auth.signOut(); window.location.reload(); }}>Log out</button></div>,
  };

  return (
    <div className="portal clinic">
      <aside>
        <div className="brand"><span><Activity size={20} /></span>PhysioCare – Doctor Portal</div>
        <p className="menu">Main menu</p>
        <nav>
          {MENU.map(([name, Icon]) => (
            <button key={name} className={page === name ? "on" : ""} onClick={() => setPage(name)}><Icon size={18} />{name}</button>
          ))}
        </nav>
      </aside>
      <main>
        <h1>{page}</h1>
        {message && <p className="warning" role="status">{message}</p>}
        {pages[page]}
      </main>
    </div>
  );
}
