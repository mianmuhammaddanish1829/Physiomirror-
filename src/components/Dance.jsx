import { useEffect, useRef, useState } from "react";
import usePose from "../usePose";
import { saveSession } from "../storage";

import startBeat from "../music";

const TIMES = [["30 sec", 30], ["1 min", 60], ["3 min", 180], ["5 min", 300], ["10 min", 600], ["15 min", 900]];
const ARMS = ["Left arm up", "Right arm up", "Both arms up", "Arms down"];
const LEGS = ["Left knee up", "Right knee up", "Feet wide apart"];
const MOVE_MS = 3000;
const UP = 80; // shoulder angle needed for "arm up"

// angle of the upper arm away from hanging straight down
const armAngle = (p, s, e) => (Math.atan2(Math.abs(p[e].x - p[s].x), p[e].y - p[s].y) * 180) / Math.PI;
const seen = (p, ids) => p && ids.every((i) => p[i].v > 0.5);

// Returns { ok, angle } or null when the needed body parts are not visible
function check(move, p) {
  if (ARMS.includes(move)) {
    if (!seen(p, [11, 12, 13, 14])) return null;
    const l = armAngle(p, 11, 13);
    const r = armAngle(p, 12, 14);
    if (move === "Arms down") return { ok: l < 35 && r < 35 };
    if (move === "Both arms up") return { ok: l >= UP && r >= UP, angle: Math.min(l, r) };
    const [active, other] = move === "Left arm up" ? [l, r] : [r, l];
    return { ok: active >= UP && other < 50, angle: active };
  }
  if (!seen(p, [11, 12, 23, 24, 25, 26])) return null;
  if (move === "Feet wide apart") {
    if (!seen(p, [27, 28])) return null;
    return { ok: Math.abs(p[27].x - p[28].x) > 1.6 * Math.abs(p[11].x - p[12].x) };
  }
  const [s, h, k] = move === "Left knee up" ? [11, 23, 25] : [12, 24, 26];
  return { ok: p[k].y - p[h].y < 0.55 * (p[h].y - p[s].y) };
}

function Game({ seconds, standing, onFinish }) {
  const [view, setView] = useState({ cue: "Get ready", left: seconds, done: 0, hits: 0, note: "" });
  const data = useRef({ start: 0, index: -1, move: "", hit: false, best: null, done: 0, hits: 0, short: [], over: false });
  const moves = standing ? [...ARMS, ...LEGS] : ARMS;

  function closeMove() {
    const d = data.current;
    if (!d.move) return;
    d.done++;
    if (d.hit) d.hits++;
    else if (d.best !== null && d.best < UP) d.short.push(UP - d.best);
    d.move = "";
  }

  function finish() {
    const d = data.current;
    if (d.over) return;
    d.over = true;
    const elapsed = d.start ? Math.min(seconds, Math.max(0, (performance.now() - d.start - 5000) / 1000)) : 0;
    onFinish({ done: d.done, hits: d.hits, short: d.short, elapsed });
  }

  const { videoRef, canvasRef, error } = usePose((p) => {
    const d = data.current;
    if (d.over) return;
    if (!d.start) d.start = performance.now();
    const t = performance.now() - d.start - 5000; // 5 s to get into position
    if (t < 0) return setView((v) => ({ ...v, cue: `Get ready: ${Math.ceil(-t / 1000)}` }));

    const index = Math.floor(t / MOVE_MS);
    if (index !== d.index || t >= seconds * 1000) {
      closeMove();
      if (t >= seconds * 1000) return finish();
      const options = moves.filter((m) => m !== d.last);
      d.move = d.last = options[Math.floor(Math.random() * options.length)];
      d.index = index;
      d.hit = false;
      d.best = null;
    }
    const result = check(d.move, p);
    if (result) {
      if (result.ok) d.hit = true;
      if (result.angle !== undefined) d.best = Math.max(d.best ?? 0, result.angle);
    }
    const note = !result ? "Step back so the camera can see you" : d.hit ? "Matched!" : "";
    setView({ cue: d.move, left: Math.ceil(seconds - t / 1000), done: d.done, hits: d.hits, note });
  });

  const playing = !view.cue.startsWith("Get ready");
  useEffect(() => {
    if (playing) return startBeat();
  }, [playing]);

  return (
    <>
      <div className="cue" role="status">{error || view.cue}</div>
      <p>Time left: {Math.floor(view.left / 60)}:{String(view.left % 60).padStart(2, "0")} | Matched: {view.hits} of {view.done} {view.note}</p>
      <div className="video-box">
        <video ref={videoRef} playsInline muted />
        <canvas ref={canvasRef} />
      </div>
      <button className="secondary" onClick={() => { closeMove(); finish(); }}>Stop and see results</button>
    </>
  );
}

function Dance({ patient }) {
  const [seconds, setSeconds] = useState(60);
  const [standing, setStanding] = useState(false);
  const [weight, setWeight] = useState(70);
  const [playing, setPlaying] = useState(false);
  const [result, setResult] = useState(null);

  function finish({ done, hits, short, elapsed }) {
    const score = done ? Math.round((hits / done) * 100) : 0;
    // rough estimate: kcal = MET x body weight x hours, scaled by how many moves were matched
    const met = 1.3 + ((standing ? 3.5 : 2.5) - 1.3) * (score / 100);
    const calories = ((met * (Number(weight) || 70) * elapsed) / 3600).toFixed(1);
    const avgShort = short.length ? Math.round(short.reduce((a, b) => a + b, 0) / short.length) : 0;
    if (done) saveSession({ patient, exercise: `Rhythm (${standing ? "standing" : "sitting"})`, reps: hits, score });
    if (done) {
  saveSession({ patient, exercise: `Rhythm (${standing ? "standing" : "sitting"})`, reps: hits, score });
  saveCloud(`Rhythm (${standing ? "standing" : "sitting"})`, hits, score);
}
    setResult({ done, hits, score, calories, wrong: short.length, avgShort, elapsed: Math.round(elapsed) });
    setPlaying(false);
  }

  if (playing) return <div className="camera-panel"><Game seconds={seconds} standing={standing} onFinish={finish} /></div>;

  if (result)
    return (
      <div className="camera-panel">
        <h2>Your results</h2>
        <div className="stats">
          <div><span>Moves matched</span><strong>{result.hits} / {result.done}</strong></div>
          <div><span>Score</span><strong>{result.score}%</strong></div>
          <div><span>Calories (estimate)</span><strong>{result.calories}</strong></div>
        </div>
        <p>Active time: {result.elapsed} seconds</p>
        <p>{result.wrong ? `Arm angle was too low in ${result.wrong} moves, by about ${result.avgShort}° on average.` : "No low arm angles recorded."}</p>
        <button className="primary" onClick={() => setResult(null)}>Play again</button>
      </div>
    );

  return (
    <div className="camera-panel">
      <h2>How long?</h2>
      <div className="options">
        {TIMES.map(([label, value]) => (
          <button key={value} className={seconds === value ? "primary" : "secondary"} onClick={() => setSeconds(value)}>{label}</button>
        ))}
      </div>
      <h2>Your position</h2>
      <div className="options">
        <button className={!standing ? "primary" : "secondary"} onClick={() => setStanding(false)}>Sitting (arms only)</button>
        <button className={standing ? "primary" : "secondary"} onClick={() => setStanding(true)}>Standing (arms and legs)</button>
      </div>
      <label htmlFor="weight">Body weight (kg), for the calorie estimate</label>
      <input id="weight" type="number" min="20" max="250" value={weight} onChange={(e) => setWeight(e.target.value)} />
      <p>Stop if you feel pain, dizziness or unusual tiredness.</p>
      <button className="primary" onClick={() => setPlaying(true)}>Start challenge</button>
    </div>
  );
}

export default Dance;
