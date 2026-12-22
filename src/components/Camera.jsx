import { useRef, useState } from "react";
import usePose from "../usePose";
import { saveSession } from "../storage";
import { speak, textFor } from "../speech";
import Demo from "./Demo";

function getAngle(a, b, c) {
  const rad = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
  const deg = Math.abs((rad * 180) / Math.PI);
  return deg > 180 ? 360 - deg : deg;
}

// joints for [left, right]; the angle is measured at the middle joint
const SETUP = {
  squat: { sides: [[23, 25, 27], [24, 26, 28]], label: "Knee angle", parts: "hips, knees and ankles", movement: (a) => Math.max(0, 175 - a) },
  shoulder: { sides: [[23, 11, 13], [24, 12, 14]], label: "Shoulder angle", parts: "hips, shoulders and elbows", movement: (a) => a },
  elbow: { sides: [[11, 13, 15], [12, 14, 16]], label: "Elbow angle", parts: "shoulder, elbow and hand", movement: (a) => 180 - a },
  knee: { sides: [[11, 23, 25], [12, 24, 26]], label: "Hip angle", parts: "shoulders, hips and knees", movement: (a) => 180 - a },
};

function Session({ exercise, lang, onEnd }) {
  const setup = SETUP[exercise.id] || SETUP.shoulder;
  const [view, setView] = useState({ angle: null, reps: 0, score: 0, message: "Starting camera..." });
  const data = useRef({ start: 0, best: null, smooth: null, active: false, peak: 0, scores: [], tip: "", hint: "", said: "", saidAt: 0, over: false, range: 0 });

  // say a phrase once, and do not repeat corrections too often
  function coach(key) {
    const d = data.current;
    if (key === d.said && performance.now() - d.saidAt < 6000) return;
    d.said = key;
    d.saidAt = performance.now();
    speak(key, lang);
  }

  function end() {
    const d = data.current;
    d.over = true;
    const reps = d.scores.length;
    const score = reps ? Math.round(d.scores.reduce((a, b) => a + b, 0) / reps) : 0;
    onEnd({ reps, score, range: Math.round(d.best || 0) });
  }

  const { videoRef, canvasRef, error } = usePose((p) => {
    const d = data.current;
    if (d.over) return;

    const seen = p ? setup.sides.filter((s) => s.every((i) => p[i].v > 0.5)) : [];
    if (!seen.length) {
      if (d.best === null) d.start = 0;
      coach("visible");
      setView((v) => ({ ...v, angle: null, message: `Step back until your ${setup.parts} are visible` }));
      return "red";
    }

    // use the side that has moved furthest
    const measured = seen.map((s) => ({ s, a: getAngle(p[s[0]], p[s[1]], p[s[2]]) }));
    const main = measured.reduce((x, y) => (setup.movement(y.a) > setup.movement(x.a) ? y : x));
    d.smooth = d.smooth === null ? main.a : d.smooth * 0.7 + main.a * 0.3;
    const angle = d.smooth;
    // movement = how far from the resting position, in degrees
    const movement = setup.movement(angle);
    let message;
    let color = "white";

    if (d.best === null) {
      // calibration: 3 s to get ready, then 8 s to record the comfortable range
      if (!d.start) d.start = performance.now();
      const t = (performance.now() - d.start) / 1000;
      if (t < 3) {
        d.peak = 0;
        coach("ready");
        message = `Calibration starts in ${Math.ceil(3 - t)}...`;
      } else if (t < 11) {
        d.peak = Math.max(d.peak, movement);
        coach("calibrate");
        message = `Calibrating: move as far as is comfortable (${Math.ceil(11 - t)} s)`;
      } else if (d.peak < 30) {
        d.start = 0;
        message = "Movement too small. Let's try calibration again.";
      } else {
        d.best = d.peak;
        d.peak = 0;
        coach("calibrated");
        message = "Calibration done. Return to the start position.";
      }
    } else {
      // posture tips
      const left = main.s[0] % 2 === 1;
      const [shoulder, elbow, wrist, hip] = left ? [11, 13, 15, 23] : [12, 14, 16, 24];
      const tilt = (from, to) => (Math.abs(Math.atan2(p[to].x - p[from].x, p[from].y - p[to].y)) * 180) / Math.PI;
      const lean = p[hip].v > 0.5 ? tilt(hip, shoulder) : 0;
      let fault = "";
      if (lean > (exercise.id === "squat" ? 45 : 15)) fault = exercise.id === "squat" ? "chest" : "trunk";
      if (exercise.id === "elbow" && 180 - tilt(shoulder, elbow) > 30) fault = "side";
      const raising = exercise.id === "abduction" || exercise.id === "scaption";
      if (raising && movement > 40 && p[wrist].v > 0.5 && getAngle(p[shoulder], p[elbow], p[wrist]) < 140)
        fault = "elbow";
      color = fault ? "red" : "#22c55e";
      if (fault) {
        d.tip = fault;
        coach(fault);
      }

      if (movement > d.best * 0.4) {
        d.active = true;
        d.hint = "";
      }
      d.peak = Math.max(d.peak, movement);
      message = textFor(fault || d.tip || d.hint) || (d.active ? "Good, keep going" : "Start your next repetition");

      if (d.active && movement < d.best * 0.25) {
        const reached = Math.min(100, Math.round((d.peak / d.best) * 100));
        if (reached >= 70) {
          d.scores.push(d.tip ? Math.max(0, reached - 15) : reached);
          speak(d.scores.length, lang);
        } else {
          d.hint = "further";
          coach("further");
        }
        d.tip = "";
        d.active = false;
        d.peak = 0;
      }
    }

    const reps = d.scores.length;
    const score = reps ? Math.round(d.scores.reduce((a, b) => a + b, 0) / reps) : 0;
    setView({ angle: Math.round(angle), reps, score, message });
    if (reps >= exercise.target) {
      coach("complete");
      end();
    }
    return color;
  });

  return (
    <div className="camera-panel">
      <div className="stats">
        <div><span>{setup.label}</span><strong>{view.angle === null ? "--" : `${view.angle}°`}</strong></div>
        <div><span>Repetitions</span><strong>{view.reps} / {exercise.target}</strong></div>
        <div><span>Score</span><strong>{view.score}%</strong></div>
      </div>
      <p className="message" role="status">{error || view.message}</p>
      <div className="video-box">
        <video ref={videoRef} playsInline muted />
        <canvas ref={canvasRef} />
      </div>
      <button className="secondary" onClick={end}>Stop exercise</button>
    </div>
  );
}

function PainScale({ value, onChange }) {
  return (
    <div className="options">
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
        <button key={n} className={value === n ? "primary" : "secondary"} onClick={() => onChange(n)}>{n}</button>
      ))}
    </div>
  );
}

function Camera({ exercise, patient, next, onNext }) {
  const [stage, setStage] = useState("before");
  const [before, setBefore] = useState(null);
  const [after, setAfter] = useState(null);
  const [lang, setLang] = useState("en");
  const [result, setResult] = useState(null);
  const warning = after !== null && (after - before >= 2 || after >= 7);

  function saveAfter(n) {
    saveSession({ patient, exercise: exercise.name, ...result, painBefore: before, painAfter: n });
    setAfter(n);
  }

  if (stage === "before")
    return (
      <div className="camera-panel">
        <Demo id={exercise.id} />
        <h2>Pain right now? (0 = none, 10 = worst)</h2>
        <PainScale value={before} onChange={setBefore} />
        {before >= 7 && <p className="warning">Your pain is high. Please talk to a physiotherapist before exercising.</p>}
        <h2>Voice coach</h2>
        <div className="options">
          {[["en", "English"], ["ur", "Urdu"], ["off", "Off"]].map(([v, label]) => (
            <button key={v} className={lang === v ? "primary" : "secondary"} onClick={() => setLang(v)}>{label}</button>
          ))}
        </div>
        <button className="primary" disabled={before === null || before >= 7} onClick={() => setStage("run")}>Start exercise</button>
      </div>
    );

  if (stage === "run")
    return <Session exercise={exercise} lang={lang} onEnd={(r) => { setResult(r); setStage("after"); }} />;

  return (
    <div className="camera-panel">
      <h2>{result.reps} repetitions, score {result.score}%</h2>
      {after === null ? (
        <>
          <p>How is your pain now? Choose a number to save this session.</p>
          <PainScale value={after} onChange={saveAfter} />
        </>
      ) : warning ? (
        <p className="warning">Saved. Your pain is high or has risen. Stop exercising and see a physiotherapist.</p>
      ) : (
        <>
          <p>Saved to your dashboard.</p>
          <button className="primary" onClick={onNext}>{next ? `Next: ${next.name}` : "Finish session"}</button>
        </>
      )}
    </div>
  );
}

export default Camera;
