import { useState } from "react";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { getSessions, clearSessions } from "../storage";
import downloadReport from "../report";

function Dashboard() {
  const [all, setSessions] = useState(getSessions);
  const [chosen, setPatient] = useState("");
  const [exercise, setExercise] = useState("Deep Squat");
  const names = [...new Set(all.map((s) => s.patient))];
  const patient = chosen || names[names.length - 1];
  const sessions = all.filter((s) => s.patient === patient);

  if (!all.length) return <p>No sessions yet. Complete an exercise to see your progress here.</p>;

  const total = sessions.reduce((sum, s) => sum + s.reps, 0);
  const average = Math.round(sessions.reduce((sum, s) => sum + s.score, 0) / sessions.length);
  const chart = sessions.slice(-10).map((s, i) => ({ name: i + 1, score: s.score }));

  const progress = sessions.filter((s) => s.exercise === exercise && s.range > 0).map((s, i) => ({ name: i + 1, range: s.range }));

  return (
    <>
      <p>
        Patient:{" "}
        <select value={patient} onChange={(e) => setPatient(e.target.value)}>
          {names.map((n) => <option key={n}>{n}</option>)}
        </select>{" "}
        <button className="primary" onClick={() => downloadReport(patient, sessions)}>Download PDF report</button>
      </p>
      <div className="stats">
        <div><span>Sessions</span><strong>{sessions.length}</strong></div>
        <div><span>Repetitions</span><strong>{total}</strong></div>
        <div><span>Average score</span><strong>{average}%</strong></div>
      </div>
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={chart}>
          <XAxis dataKey="name" />
          <YAxis domain={[0, 100]} />
          <Tooltip />
          <Bar dataKey="score" fill="#0b7a75" />
        </BarChart>
      </ResponsiveContainer>
      <h2>Movement range progress (degrees)</h2>
      <select value={exercise} onChange={(e) => setExercise(e.target.value)}>
        {["Deep Squat", "Shoulder Abduction", "Shoulder Scaption", "Elbow Bend", "Standing Knee Raise"].map((n) => <option key={n}>{n}</option>)}
      </select>
      {progress.length ? (
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={progress}>
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip />
            <Line dataKey="range" stroke="#0b7a75" strokeWidth={3} />
          </LineChart>
        </ResponsiveContainer>
      ) : <p>No sessions for this exercise yet.</p>}
      <table>
        <thead><tr><th>Date</th><th>Patient</th><th>Exercise</th><th>Reps</th><th>Score</th></tr></thead>
        <tbody>
          {sessions.slice(-10).reverse().map((s) => (
            <tr key={s.date}>
              <td>{new Date(s.date).toLocaleString()}</td><td>{s.patient}</td><td>{s.exercise}</td><td>{s.reps}</td><td>{s.score}%</td>
            </tr>
          ))}
        </tbody>
      </table>
      <button className="secondary" onClick={() => { if (confirm("Delete all session history?")) { clearSessions(); setSessions([]); } }}>
        Clear history
      </button>
    </>
  );
}

export default Dashboard;
