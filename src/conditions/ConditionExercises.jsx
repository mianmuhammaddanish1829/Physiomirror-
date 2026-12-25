import { useEffect, useState } from "react";
import usePose from "../usePose";
import { cameraMoves } from "./cameraMoves";
import "./conditions.css";

function Tracker({ ex, seen }) {
  const [count, setCount] = useState(0);
  const [left, setLeft] = useState(ex.seconds || 0);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running || !seen) return; // hold timer waits until the person is in view
    const id = setTimeout(() => {
      if (left > 1) return setLeft(left - 1);
      setRunning(false);
      setCount((c) => c + 1);
      setLeft(ex.seconds);
    }, 1000);
    return () => clearTimeout(id);
  }, [running, seen, left, ex.seconds]);

  const total = ex.seconds ? ex.sets : ex.sets * ex.reps;
  return (
    <div className="ce-tracker">
      <strong>{count} of {total} {ex.seconds ? "holds" : "reps"}</strong>
      <button className="secondary" disabled={count >= total}
        onClick={() => (ex.seconds ? setRunning(!running) : setCount(count + 1))}>
        {!ex.seconds ? "Count one rep" : running ? `Pause (${left}s)` : `Start ${left}s hold`}
      </button>
      <button className="secondary" onClick={() => { setCount(0); setRunning(false); setLeft(ex.seconds || 0); }}>Restart</button>
    </div>
  );
}

// live camera with skeleton, for movements the app cannot score
function GuidedCamera({ ex, onClose }) {
  const [seen, setSeen] = useState(false);
  const { videoRef, canvasRef, error } = usePose((p) => {
    const visible = !!p && p.filter((point) => point.v > 0.5).length >= 6;
    setSeen(visible);
    return visible ? "#22c55e" : "red";
  });

  return (
    <div className="camera-panel">
      <button className="secondary" onClick={onClose}>Back to exercises</button>
      <h2>{ex.name}</h2>
      <p>{ex.how}</p>
      <p className="message" role="status">{error || (seen ? "You are in view" : "Move back so the camera can see you")}</p>
      <div className="video-box">
        <video ref={videoRef} playsInline muted />
        <canvas ref={canvasRef} />
      </div>
      <p>The camera shows your movement but does not score this exercise.</p>
      <Tracker ex={ex} seen={seen} />
    </div>
  );
}

export default function ConditionPage({ condition, onStart, onBack }) {
  const [guided, setGuided] = useState(null);
  const camera = condition.exercises
    .filter((ex) => cameraMoves[ex.name])
    .map((ex) => ({ ...cameraMoves[ex.name], name: ex.name, description: ex.how }));

  if (guided) return <GuidedCamera ex={guided} onClose={() => setGuided(null)} />;

  return (
    <section>
      <button className="secondary" onClick={onBack}>Back</button>
      <h1>{condition.name}</h1>
      <p className="warning">
        This is not a diagnosis. Follow your physiotherapist's advice. Stop if pain is sharp or above 4 out of 10.
        See a doctor first after an injury, or with numbness, weakness, fever or swelling. Loss of bladder or
        bowel control, or numbness between the legs, is an emergency.
      </p>
      <div className="exercise-grid">
        {condition.exercises.map((ex) => (
          <div key={ex.name} className="exercise ce-card">
            <strong>{ex.name}</strong>
            <span>{ex.how}</span>
            {cameraMoves[ex.name] ? (
              <>
                <small>AI camera, {cameraMoves[ex.name].camera}</small>
                <button className="primary" onClick={() => onStart(camera.find((c) => c.name === ex.name), camera)}>Start with AI camera</button>
              </>
            ) : (
              <>
                <small>{ex.seconds ? `${ex.sets} holds of ${ex.seconds} seconds` : `${ex.sets} sets of ${ex.reps}`}, camera guide</small>
                <button className="primary" onClick={() => setGuided(ex)}>Start with camera</button>
              </>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
