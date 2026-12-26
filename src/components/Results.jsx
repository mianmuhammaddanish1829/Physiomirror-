import { useState } from "react";

const HIDE = ["id", "plan_id", "user_id", "patient_id", "created_at"];
const label = (k) => k.replaceAll("_", " ");
const show = (v) => (v === null || v === undefined || v === "" ? "–" : typeof v === "object" ? JSON.stringify(v) : String(v));
const average = (rows, k) => {
  const n = rows.map((r) => r[k]).filter((v) => typeof v === "number");
  return n.length ? Math.round(n.reduce((a, b) => a + b, 0) / n.length) : "–";
};

// every result from every patient
export default function Results({ patients }) {
  const [who, setWho] = useState("");
  const rows = patients
    .filter((p) => !who || String(p.id) === who)
    .flatMap((p) => p.sessions.map((s) => ({ ...s, patient: p.patient_name })))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  const columns = [...new Set(rows.flatMap(Object.keys))].filter((k) => !HIDE.includes(k) && k !== "patient");

  return (
    <div className="panel">
      <h2>Exercise results</h2>
      <label>Patient{" "}
        <select value={who} onChange={(e) => setWho(e.target.value)}>
          <option value="">All patients</option>
          {patients.map((p) => <option key={p.id} value={String(p.id)}>{p.patient_name}</option>)}
        </select>
      </label>
      <p>{rows.length} sessions. Average range: {average(rows, "range")}°. Average pain after: {average(rows, "pain_after")}/10.</p>
      {!rows.length ? <p>No results yet. They appear after a patient finishes an exercise.</p> : (
        <div style={{ overflow: "auto", maxHeight: 420 }}>
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
            <thead>
              <tr>{["patient", "date", ...columns].map((c) => <th key={c} style={{ padding: 8 }}>{label(c)}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} style={{ borderTop: "1px solid #d5e5e4" }}>
                  <td style={{ padding: 8 }}>{r.patient}</td>
                  <td style={{ padding: 8 }}>{new Date(r.created_at).toLocaleString()}</td>
                  {columns.map((c) => <td key={c} style={{ padding: 8 }}>{show(r[c])}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
