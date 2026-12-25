import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { getSessions } from "../storage";

const average = (list) => Math.round(list.reduce((sum, s) => sum + s.score, 0) / list.length);

function Chart({ title, data, dataKey, color }) {
  return (
    <div className="panel">
      <h2>{title}</h2>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data}>
          <XAxis dataKey="name" fontSize={12} />
          <YAxis allowDecimals={false} width={32} />
          <Tooltip />
          <Bar dataKey={dataKey} fill={color} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function Overview({ onStart }) {
  const sessions = getSessions();
  if (!sessions.length)
    return (
      <>
        <h1>Dashboard</h1>
        <p>No sessions yet on this device.</p>
        <button className="primary" onClick={onStart}>Start a therapy session</button>
      </>
    );

  const latest = new Map(sessions.map((s) => [s.patient, s]));
  // same pain rule as the exercise screen
  const attention = [...latest.values()].filter(
    (s) => s.painAfter !== undefined && (s.painAfter >= 7 || s.painAfter - s.painBefore >= 2)
  );

  const week = [...Array(7)].map((_, i) => {
    const day = new Date();
    day.setDate(day.getDate() - 6 + i);
    return {
      name: day.toLocaleDateString("en", { weekday: "short" }),
      sessions: sessions.filter((s) => new Date(s.date).toDateString() === day.toDateString()).length,
    };
  });

  const byExercise = [...new Set(sessions.map((s) => s.exercise))].map((name) => ({
    name,
    score: average(sessions.filter((s) => s.exercise === name)),
  }));

  const cards = [
    ["Total patients", latest.size],
    ["Completed sessions", sessions.length],
    ["Need attention", attention.length],
    ["Average score", `${average(sessions)}%`],
  ];

  return (
    <>
      <h1>Dashboard</h1>
      <div className="cards">
        {cards.map(([label, value]) => (
          <div key={label} className="panel"><span>{label}</span><strong>{value}</strong></div>
        ))}
      </div>
      {attention.length > 0 && (
        <p className="warning">
          High or rising pain: {attention.map((s) => `${s.patient} (${s.painBefore} to ${s.painAfter})`).join(", ")}
        </p>
      )}
      <div className="charts">
        <Chart title="Sessions this week" data={week} dataKey="sessions" color="#0b7a75" />
        <Chart title="Average score by exercise" data={byExercise} dataKey="score" color="#6d5bd0" />
      </div>
      <div className="panel">
        <h2>Recent activity</h2>
        {sessions.slice(-5).reverse().map((s) => (
          <p key={s.date}>{s.patient}: {s.exercise}, {s.reps} reps, {s.score}% on {new Date(s.date).toLocaleDateString()}</p>
        ))}
      </div>
    </>
  );
}
