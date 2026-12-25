import { useState } from "react";
import "./App.css";
import Camera from "./components/Camera";
import Dance from "./components/Dance";
import Dashboard from "./components/Dashboard";
import ConditionExercises from "./conditions/ConditionExercises";

const exercises = [
  { id: "squat", name: "Deep Squat", code: "m01", description: "Lower body movement and knee tracking", camera: "side view", target: 10, icon: "🦵" },
  { id: "abduction", name: "Shoulder Abduction", code: "m07", description: "Raise your arm out to the side", camera: "front view", target: 10, icon: "🙆" },
  { id: "scaption", name: "Shoulder Scaption", code: "m10", description: "Raise your arm diagonally forward", camera: "front view", target: 10, icon: "💪" },
  { id: "elbow", name: "Elbow Bend", description: "Bend and straighten your elbow, no weight", camera: "side view", target: 10, icon: "✊" },
  { id: "knee", name: "Standing Knee Raise", description: "Lift your knee while holding a support", camera: "side view", target: 10, icon: "🚶" },
];

function App() {
  const [patient, setPatient] = useState("");
  const [screen, setScreen] = useState("home");
  const [selected, setSelected] = useState(exercises[0]);
  const next = exercises[exercises.indexOf(selected) + 1];

  function start(exercise) {
    setSelected(exercise);
    setScreen("exercise");
  }

  return (
    <div className="app">
      <header className="header">
        <div className="logo">PhysioMirror AI</div>
        <nav>
          <button onClick={() => setScreen("home")}>Exercises</button>
          <button onClick={() => setScreen("dashboard")}>Dashboard</button>
        </nav>
      </header>

      <main className="container">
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

        {screen === "exercise" && (
          <section className="session">
            <h1>{selected.name}</h1>
            <p>{patient}, use a {selected.camera} and keep your body in the frame.</p>
            <Camera key={selected.id} exercise={selected} patient={patient} next={next}
              onNext={() => (next ? setSelected(next) : setScreen("dashboard"))} />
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
            <h1>Patient dashboard</h1>
            <Dashboard />
          </section>
        )}
      </main>

      <div className="credit">Developed by Mian Muhammad Danish</div>
      <ConditionExercises />
    </div>
  );
}

export default App;
