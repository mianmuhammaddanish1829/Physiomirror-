import { useEffect, useState } from "react";
import { conditions } from "./exercises";
import "./conditions.css";

function Tracker({ ex }) {
  const [count, setCount] = useState(0);
  const [left, setLeft] = useState(ex.seconds || 0);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    if (left === 0) { setRunning(false); setCount((c) => c + 1); setLeft(ex.seconds); return; }
    const id = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(id);
  }, [running, left, ex.seconds]);

  const total = ex.seconds ? ex.sets : ex.sets * ex.reps;
  const done = count >= total;

  return (
    <div className="ce-tracker">
      <strong>{Math.min(count, total)} of {total} {ex.seconds ? "holds" : "reps"}</strong>
      {ex.seconds ? (
        <button disabled={done} onClick={() => setRunning(!running)}>
          {running ? `Pause (${left}s)` : `Start ${left}s hold`}
        </button>
      ) : (
        <button disabled={done} onClick={() => setCount(count + 1)}>Count one rep</button>
      )}
      <button className="ce-plain" onClick={() => { setCount(0); setRunning(false); setLeft(ex.seconds || 0); }}>Restart</button>
    </div>
  );
}

export default function ConditionExercises() {
  const [open, setOpen] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [selected, setSelected] = useState(null);

  if (!open) return <button className="ce-launch" onClick={() => setOpen(true)}>Exercises by condition</button>;

  return (
    <div className="ce-screen">
      <div className="ce-page">
        <button className="ce-plain" onClick={() => (selected ? setSelected(null) : setOpen(false))}>
          {selected ? "Back to conditions" : "Close"}
        </button>
        {!agreed ? (
          <>
            <h1>Before you start</h1>
            <p>This is not a diagnosis. Stop if pain is sharp, rises above 4 out of 10, or is still worse the next day.</p>
            <p>See a doctor first after a fall or injury, or with numbness, weakness, fever or swelling.</p>
            <p><b>Loss of bladder or bowel control, or numbness between the legs, is an emergency. Go to hospital now.</b></p>
            <button onClick={() => setAgreed(true)}>I understand</button>
          </>
        ) : !selected ? (
          <>
            <h1>Where does it hurt?</h1>
            <div className="ce-list">
              {conditions.map((c) => <button key={c.name} onClick={() => setSelected(c)}>{c.name}</button>)}
            </div>
          </>
        ) : (
          <>
            <h1>{selected.name}</h1>
            {selected.exercises.map((ex) => (
              <section key={selected.name + ex.name}>
                <h2>{ex.name}</h2>
                <p>{ex.how}</p>
                <p className="ce-dose">{ex.seconds ? `${ex.sets} holds of ${ex.seconds} seconds` : `${ex.sets} sets of ${ex.reps}`}</p>
                <Tracker ex={ex} />
              </section>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
