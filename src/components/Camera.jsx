import { useEffect, useRef, useState } from "react";
import usePose from "../usePose";
import sendMail from "../sendMail";
import { supabase } from "../supabase";
import { saveSession } from "../storage";
import { saveSession as saveCloud } from "../saveSession";
import { speak, textFor } from "../speech";
import DemoVideo from "./DemoVideo";
import "./Camera.css";

function getAngle(a, b, c) {
  const rad = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
  const deg = Math.abs((rad * 180) / Math.PI);
  return deg > 180 ? 360 - deg : deg;
}

// true if the person faces the camera and one shoulder is clearly higher than the other
function shouldersTilted(p) {
  const l = p[11], r = p[12], hip = p[23];
  if (l.v < 0.5 || r.v < 0.5 || hip.v < 0.5) return false;
  const width = Math.abs(l.x - r.x);
  if (width < Math.abs(hip.y - l.y) * 0.4) return false; // standing sideways
  return (Math.atan2(Math.abs(l.y - r.y), width) * 180) / Math.PI > 12;
}

// joints for [left, right]; the angle is measured at the middle joint
const SETUP = {
  squat: { sides: [[23, 25, 27], [24, 26, 28]], label: "Knee angle", parts: "hips, knees and ankles", movement: (a) => Math.max(0, 175 - a) },
  shoulder: { sides: [[23, 11, 13], [24, 12, 14]], label: "Shoulder angle", parts: "hips, shoulders and elbows", movement: (a) => a },
  elbow: { sides: [[11, 13, 15], [12, 14, 16]], label: "Elbow angle", parts: "shoulder, elbow and hand", movement: (a) => 180 - a },
  knee: { sides: [[11, 23, 25], [12, 24, 26]], label: "Hip angle", parts: "shoulders, hips and knees", movement: (a) => 180 - a },
};

// small red "Live" badge shown over the camera feed while a physio is watching
function LiveBadge({ physioName }) {
  return (
    <div className="live-badge">
      <span className="live-dot" />
      Live — {physioName || "your physiotherapist"} watching
    </div>
  );
}

function Session({ exercise, lang, onEnd, liveChannel, physioName }) {
  const setup = exercise.setup || SETUP[exercise.id] || SETUP.shoulder;
  const [view, setView] = useState({ angle: null, reps: 0, score: 0, message: "Starting camera..." });
  const data = useRef({ start: 0, best: null, smooth: null, active: false, peak: 0, scores: [], tip: "", hint: "", said: "", saidAt: 0, over: false, range: 0, cheated: false, lastSent: 0 });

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

    const seen = p ? setup.sides.filter((s) => s.every((i) => p[i].v > 0.5) &&
      // the tracked hand must belong to this arm
      (!setup.hand || Math.hypot(p[33].x - p[s[1]].x, p[33].y - p[s[1]].y) < 80)) : [];
    if (!seen.length) {
      if (d.best === null) d.start = 0;
      coach("visible");
      setView((v) => ({ ...v, angle: null, state: "Tracking lost", message: `Step back until your ${setup.parts} are visible` }));
      return "red";
    }

    // use the side that has moved furthest
    const measured = seen.map((s) => ({ s, a: setup.measure ? setup.measure(p, s) : getAngle(p[s[0]], p[s[1]], p[s[2]]) }));
    const main = measured.reduce((x, y) => (setup.movement(y.a) > setup.movement(x.a) ? y : x));
    d.smooth = d.smooth === null ? main.a : d.smooth * 0.7 + main.a * 0.3;
    if (setup.fromStart && d.zero === undefined) d.zero = main.a;
    const angle = setup.fromStart ? Math.max(0, d.zero - d.smooth) : d.smooth;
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
      } else if (d.peak < (setup.min || 30)) {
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

      if (exercise.setup) {
        const bent = (a, b, c) => [a, b, c].every((i) => p[i].v > 0.5) && getAngle(p[a], p[b], p[c]) < 150;
        const need = setup.checks || [];
        fault = "";
        if (need.includes("knee") && bent(hip, hip + 2, hip + 4)) fault = "knee";
        if (need.includes("elbow") && movement > 40 && bent(shoulder, elbow, wrist)) fault = "elbow";
        if (need.includes("trunk") && lean > 20) fault = "trunk";
      }

      // cheat detector: only for arm raises
      const cheating = setup === SETUP.shoulder && movement > 40 && shouldersTilted(p);
      if (cheating) d.cheated = true;

      color = fault || cheating ? "red" : "#22c55e";
      if (fault) {
        d.tip = fault;
        coach(fault);
      }

      if (movement > d.best * 0.4) {
        if (!d.active) d.since = performance.now();
        d.active = true;
        d.hint = "";
      }
      d.peak = Math.max(d.peak, movement);
      message = cheating
        ? "Cheat detected: keep your shoulders level"
        : textFor(fault || d.tip || d.hint) || (d.active ? "Good, keep going" : "Start your next repetition");

      if (d.active && movement < d.best * 0.25) {
        const reached = Math.min(100, Math.round((d.peak / d.best) * 100));
        if (reached >= 70 && performance.now() - d.since < 800) {
          d.hint = "slow";
          coach("slow");
        } else if (reached >= 70) {
          d.scores.push(d.tip || d.cheated ? Math.max(0, reached - 15) : reached);
          speak(d.scores.length, lang);
        } else {
          d.hint = "further";
          coach("further");
        }
        d.tip = "";
        d.cheated = false;
        d.active = false;
        d.peak = 0;
      }
    }

    const reps = d.scores.length;
    const score = reps ? Math.round(d.scores.reduce((a, b) => a + b, 0) / reps) : 0;
    if (exercise.goal && movement >= exercise.goal) message = "Therapist target reached";
    setView({ angle: Math.round(angle), reps, score, message, state: color === "red" ? "Correct your position" : "Tracking movement" });

    // live view for the physiotherapist: only sent when a channel was created,
    // which only happens when the patient has given consent (see Camera() below)
    if (liveChannel) {
      const now = performance.now();
      if (now - d.lastSent > 150) { // about 6-7 updates per second, not every frame
        d.lastSent = now;
        liveChannel.send({
          type: "broadcast",
          event: "pose",
          payload: { landmarks: p, reps, score, message, angle: Math.round(angle), exercise: exercise.id },
        });
      }
    }

    if (reps >= exercise.target) {
      coach("complete");
      end();
    }
    return color;
  }, { hand: !!setup.hand });

  return (
    <div className="camera-panel run">
      <div className="stats">
        <div><span>{setup.label}</span><strong>{view.angle === null ? "--" : `${view.angle}°`}</strong></div>
        <div><span>Repetitions</span><strong>{view.reps} / {exercise.target}</strong></div>
        <div><span>Score</span><strong>{view.score}%</strong></div>
      </div>
      <p><strong>{view.state}</strong>{exercise.goal ? ` | Target: ${exercise.goal}°` : ""}</p>
      <p className="message" role="status">{error || view.message}</p>
      <div className="side-by-side">
        <div>
          <DemoVideo name={exercise.name} setup={setup} />
        </div>
        <div className="video-box">
          {liveChannel && <LiveBadge physioName={physioName} />}
          <video ref={videoRef} playsInline muted />
          <canvas ref={canvasRef} />
        </div>
      </div>
      <button className="secondary" onClick={end}>Stop exercise</button>
      <button className="secondary warning" onClick={() => { alert("Stop exercising. Rate your pain next, and tell your physiotherapist."); end(); }}>I feel pain, stop</button>
    </div>
  );
}

// shows the healthy half of the camera picture and its reflection
function MirrorTherapy({ onBack }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [side, setSide] = useState("right");
  const [error, setError] = useState("");
  const sideRef = useRef(side);

  useEffect(() => {
    sideRef.current = side;
  }, [side]);

  useEffect(() => {
    let stopped = false;
    let frame, stream;

    async function start() {
      stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (stopped) return stream.getTracks().forEach((t) => t.stop());
      const video = videoRef.current;
      video.srcObject = stream;
      await video.play();
      if (stopped) return;

      const canvas = canvasRef.current;
      const { videoWidth: w, videoHeight: h } = video;
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      const half = w / 2;

      function loop() {
        if (stopped) return;
        const x = sideRef.current === "right" ? 0 : half;
        ctx.drawImage(video, x, 0, half, h, x, 0, half, h);
        ctx.save();
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(video, x, 0, half, h, x, 0, half, h);
        ctx.restore();
        frame = requestAnimationFrame(loop);
      }
      loop();
    }

    start().catch((e) => !stopped && setError("Camera error: " + e.message));

    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return (
    <div className="camera-panel">
      <h2>Virtual Mirror Therapy</h2>
      <p>Sit in the middle. Move your healthy arm slowly and watch both sides move.</p>
      <p>Which is your healthy arm?</p>
      <div className="options">
        {["right", "left"].map((v) => (
          <button key={v} className={side === v ? "primary" : "secondary"} onClick={() => setSide(v)}>{v === "right" ? "Right" : "Left"}</button>
        ))}
      </div>
      {error && <p className="warning">{error}</p>}
      <video ref={videoRef} playsInline muted style={{ display: "none" }} />
      <canvas ref={canvasRef} style={{ width: "100%", transform: "none", borderRadius: 12 }} />
      <p>A practice aid, not a treatment. Ask your physiotherapist how to use it.</p>
      <button className="secondary" onClick={onBack}>Back</button>
    </div>
  );
}

// approximate energy used: MET x 3.5 x weight (kg) / 200 per minute
function ResultCard({ name, id, result, painBefore, painAfter }) {
  const [weight, setWeight] = useState(70);
  const met = id === "squat" ? 3.8 : 2.8;
  const calories = ((met * 3.5 * weight) / 200) * (result.seconds / 60);
  const rows = [
    ["Repetitions", result.reps],
    ["Score", `${result.score}%`],
    ["Pain before / after", `${painBefore} / ${painAfter}`],
    ["Calories burned (approx.)", `${calories.toFixed(1)} kcal`],
  ];

  return (
    <div style={{ width: "100%", maxWidth: 420, margin: "0 auto", padding: 20, border: "2px solid #0b7a75", borderRadius: 16, background: "#fff" }}>
      <h3>{name}</h3>
      {rows.map(([label, value]) => (
        <div key={label} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "8px 0" }}>
          <span>{label}</span>
          <strong>{value}</strong>
        </div>
      ))}
      <label>
        Your weight (kg):{" "}
        <input type="number" min="20" max="200" value={weight} onChange={(e) => setWeight(Number(e.target.value))} style={{ width: 80 }} />
      </label>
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
  const [agreed, setAgreed] = useState(false);
  const [after, setAfter] = useState(null);
  const [lang, setLang] = useState("en");
  const [result, setResult] = useState(null);
  const [reps, setReps] = useState(exercise.target);
  const startedAt = useRef(0);
  const liveChannel = useRef(null);
  const [live, setLive] = useState(null); // the subscribed channel, once ready
  const [planInfo, setPlanInfo] = useState(null); // { live_sharing_consent, physio_name }

  // Fetch the plan's own consent flag and physio name straight from Supabase
  // (they live on the "plans" row, not on the patient object).
  useEffect(() => {
    if (!exercise.planId) {
      setPlanInfo(null);
      return;
    }
    let cancelled = false;
    supabase.from("plans").select("live_sharing_consent, physio_name")
      .eq("id", exercise.planId).single()
      .then(({ data, error }) => {
        if (!cancelled && !error) setPlanInfo(data);
      });
    return () => { cancelled = true; };
  }, [exercise.planId]);

  // Only create a live broadcast channel when:
  //  - this exercise belongs to a real plan (exercise.planId), and
  //  - that plan's row says the patient consented to live sharing.
  // Consent is a ONE-TIME setting stored in Supabase (plans.live_sharing_consent),
  // set from the patient's profile/settings screen, not asked again every session.
  useEffect(() => {
    if (!planInfo?.live_sharing_consent || !exercise.planId) {
      liveChannel.current = null;
      setLive(null);
      return;
    }
    const ch = supabase.channel(`session:${exercise.planId}`, { config: { private: true } });
    ch.subscribe((status) => {
      if (status === "SUBSCRIBED") {
        liveChannel.current = ch;
        setLive(ch);
      }
    });
    return () => {
      supabase.removeChannel(ch);
      liveChannel.current = null;
      setLive(null);
    };
  }, [planInfo?.live_sharing_consent, exercise.planId]);

  // with high pain, extra repetitions are not offered
  const choices = [...new Set(exercise.planId ? [exercise.target] : [5, 10, 15, 20, exercise.target])]
    .filter((n) => before < 7 || n <= exercise.target)
    .sort((a, b) => a - b);
  const target = choices.includes(reps) ? reps : exercise.target;
  const warning = after !== null && (after - before >= 2 || after >= 7);
  const canStart = before !== null && (before < 7 || (before < 10 && agreed));
  const mirrorAllowed = ["abduction", "scaption", "elbow"].includes(exercise.id); // arm exercises only

  function choosePain(n) {
    setBefore(n);
    setAgreed(false); // consent must be given again for a new pain level
  }

  function saveAfter(n) {
    saveSession({ patient, exercise: exercise.name, ...result, painBefore: before, painAfter: n });
    if (!exercise.planId) saveCloud(exercise.name, result.reps, result.score);
    if (exercise.planId) {
      supabase.from("sessions").insert({
        plan_id: exercise.planId, exercise: exercise.name, reps: result.reps, score: result.score,
        range: result.range, pain_before: before, pain_after: n,
      }).select("id").single().then(async ({ data, error }) => {
        if (error) return alert("Not sent to your doctor: " + error.message);
        if (!(await sendMail({ sessionId: data.id }))) alert("Result saved for your doctor, but the report email was not sent.");
      });
    }
    setAfter(n);
  }

  function restart() {
    setBefore(null); // pain is checked again before every attempt
    setAgreed(false);
    setAfter(null);
    setResult(null);
    setStage("before");
  }

  if (stage === "before")
    return (
      <div className="camera-panel">
        <DemoVideo key={exercise.name} name={exercise.name} setup={exercise.setup || SETUP[exercise.id] || SETUP.shoulder} />
        {(exercise.setup || exercise.planId) && <p dir="auto">{exercise.description}</p>}
        {exercise.setup && <p>Camera: {exercise.camera}. Keep your {exercise.setup.parts} in the frame, in good light.</p>}
        <h2>Pain right now? (0 = none, 10 = worst)</h2>
        <PainScale value={before} onChange={choosePain} />
        {before === 10 && <p className="warning">Your pain is high. Please talk to a physiotherapist before exercising.</p>}
        {before >= 7 && before <= 9 && (
          <div className="warning">
            <p>Warning: your pain is high. A physiotherapist's advice is recommended before exercising.</p>
            <label>
              <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />{" "}
              I understand. I will go gently and stop if the pain gets worse.
            </label>
          </div>
        )}
        <h2>How many repetitions?</h2>
        <div className="options">
          {choices.map((n) => (
            <button key={n} className={target === n ? "primary" : "secondary"} onClick={() => setReps(n)}>{n}</button>
          ))}
        </div>
        <h2>Voice coach</h2>
        <div className="options">
          {[["en", "English"], ["ur", "Urdu"], ["off", "Off"]].map(([v, label]) => (
            <button key={v} className={lang === v ? "primary" : "secondary"} onClick={() => setLang(v)}>{label}</button>
          ))}
        </div>
        {planInfo?.live_sharing_consent && exercise.planId && (
          <p className="message">Your physiotherapist will be able to watch this session live.</p>
        )}
        <button className="primary" disabled={!canStart} onClick={() => { startedAt.current = performance.now(); setStage("run"); }}>Start exercise</button>
        {mirrorAllowed && (
          <button className="secondary" disabled={!canStart} onClick={() => setStage("mirror")}>Mirror therapy</button>
        )}
      </div>
    );

  if (stage === "mirror") return <MirrorTherapy onBack={() => setStage("before")} />;

  if (stage === "run")
    return (
      <Session
        exercise={{ ...exercise, target }}
        lang={lang}
        liveChannel={live}
        physioName={planInfo?.physio_name}
        onEnd={(r) => { setResult({ ...r, seconds: (performance.now() - startedAt.current) / 1000 }); setStage("after"); }}
      />
    );

  return (
    <div className="camera-panel">
      <h2>{result.reps} repetitions, score {result.score}%</h2>
      {after === null ? (
        <>
          <p>How is your pain now? Choose a number to save this session.</p>
          <PainScale value={after} onChange={saveAfter} />
        </>
      ) : (
        <>
          <ResultCard name={exercise.name} id={exercise.id} result={result} painBefore={before} painAfter={after} />
          {warning ? (
            <p className="warning">Saved. Your pain is high or has risen. Stop exercising and see a physiotherapist.</p>
          ) : (
            <>
              <p>Saved to your dashboard.</p>
              <div className="actions">
                <button className="restart" onClick={restart}>↻ Restart exercise</button>
                <button className="primary" onClick={onNext}>{next ? `Next: ${next.name}` : "Finish session"}</button>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

export default Camera;
