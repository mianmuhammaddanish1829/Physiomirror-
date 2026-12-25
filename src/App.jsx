import { useState } from "react";
import "./App.css";
import Camera from "./components/Camera";
import Dance from "./components/Dance";
import Dashboard from "./components/Dashboard";
import Clinic from "./components/Clinic";
import Overview from "./components/Overview";
import "./components/shell.css";
import { conditions } from "./conditions/exercises";
import ConditionPage from "./conditions/ConditionExercises";

const exercises = [
  { id: "squat", name: "Deep Squat", code: "m01", description: "Lower body movement and knee tracking", camera: "side view", target: 10, icon: "🦵" },
  { id: "abduction", name: "Shoulder Abduction", code: "m07", description: "Raise your arm out to the side", camera: "front view", target: 10, icon: "🙆" },
  { id: "scaption", name: "Shoulder Scaption", code: "m10", description: "Raise your arm diagonally forward", camera: "front view", target: 10, icon: "💪" },
  { id: "elbow", name: "Elbow Bend", description: "Bend and straighten your elbow, no weight", camera: "side view", target: 10, icon: "✊" },
  { id: "knee", name: "Standing Knee Raise", description: "Lift your knee while holding a support", camera: "side view", target: 10, icon: "🚶" },
];

function App({ role = "patient" }) {
  const [patient, setPatient] = useState("");
  const [screen, setScreen] = useState(() => (localStorage.getItem("plan-invite") ? "clinic" : role === "doctor" ? "clinic" : "overview"));
  const [selected, setSelected] = useState(exercises[0]);
  const [list, setList] = useState(exercises);
  const [condition, setCondition] = useState(null);
  const next = list[list.indexOf(selected) + 1];

  function start(exercise, from = exercises) {
    setList(from);
    setSelected(exercise);
    setScreen("exercise");
  }

  return (
    <div className="app shell">
      <nav className="sidebar">
        <div className="logo">PhysioMirror AI</div>
        {[["overview", "Dashboard"], ["home", "Live AI Therapy"], ["dashboard", "Progress Reports"], ["clinic", role === "doctor" ? "My Patients" : "My Exercises"]].map(([id, label]) => (
          <button key={id} className={screen === id ? "active" : ""} onClick={() => setScreen(id)}>{label}</button>
        ))}
      </nav>

      <main className="container">
        {screen === "overview" && <Overview onStart={() => setScreen("home")} />}

        {screen === "clinic" && <Clinic role={role} onStart={(ex, from, name) => { setPatient(name); start(ex, from); }} />}

        {screen === "home" && (
          <>
            <section>
              <h1>Move better. Recover smarter.</h1>
              <p>Your camera tracks each movement, calibrates to your range and scores it.</p>
              <label htmlFor="patient">Patient name</label>
              <input id="patient" value={patient} placeholder="Enter patient name" onChange={(e) => setPatient(e.target.value)} />
            </section>
            <section>
              <h2>Choose an activity</h2>
              <div className="exercise-grid">
                {exercises.map((ex) => (
                  <button key={ex.id} className="exercise" disabled={!patient.trim()} onClick={() => start(ex)}>
                    <span className="icon">{ex.icon}</span>
                    <strong>{ex.name}</strong>
                    <span>{ex.description}</span>
                    <small>{ex.camera}, {ex.target} reps{ex.code && ` (UI-PRMD ${ex.code})`}</small>
                  </button>
                ))}
                <button className="exercise" disabled={!patient.trim()} onClick={() => setScreen("dance")}>
                  <span className="icon">🎵</span>
                  <strong>Rhythm challenge</strong>
                  <span>Follow the movements in time</span>
                  <small>front view, 30 sec to 15 min</small>
                </button>
              </div>
            </section>
          </>
        )}

        {screen === "home" && (
          <section>
            <h2>Choose your condition</h2>
            {!patient.trim() && <p>Enter the patient name first.</p>}
            <div className="exercise-grid">
              {conditions.map((c) => (
                <button key={c.name} className="exercise" disabled={!patient.trim()}
                  onClick={() => { setCondition(c); setScreen("condition"); window.scrollTo(0, 0); }}>
                  <span className="icon">🩺</span>
                  <strong>{c.name}</strong>
                  <span>{c.exercises.length} exercises</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {screen === "condition" && (
          <ConditionPage condition={condition} onStart={start} onBack={() => setScreen("home")} />
        )}

        {screen === "exercise" && (
          <section className="session">
            <h1>{selected.name}</h1>
            <p>{patient}, use a {selected.camera} and keep your body in the frame.</p>
            <Camera key={selected.id} exercise={selected} patient={patient} next={next}
              onNext={() => (next ? setSelected(next) : setScreen(selected.planId ? "clinic" : "dashboard"))} />
          </section>
        )}

        {screen === "dance" && (
          <section className="session">
            <h1>Rhythm challenge</h1>
            <Dance patient={patient} />
          </section>
        )}

        {screen === "dashboard" && (
          <section>
            <h1>Progress reports</h1>
            <Dashboard />
          </section>
        )}
      </main>

      <div className="credit">Developed by Mian Muhammad Danish</div>
    </div>
  );
}

export default App;
