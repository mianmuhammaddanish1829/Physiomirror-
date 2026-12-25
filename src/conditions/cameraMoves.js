// Exercises the camera can follow. Keys match names in exercises.js
const move = (id, camera, sides, label, parts, movement) => ({ id, camera, target: 10, setup: { sides, label, parts, movement } });

const HIP = [[11, 23, 25], [12, 24, 26]];
const KNEE = [[23, 25, 27], [24, 26, 28]];
const SHOULDER = [[23, 11, 13], [24, 12, 14]];
const above = (rest) => (a) => Math.max(0, a - rest);

const deg = (y, x) => (Math.atan2(y, x) * 180) / Math.PI;
// measures that are not a three-joint angle; min = smallest movement accepted in calibration
const custom = (id, camera, sides, label, parts, min, measure) => ({
  id, camera, target: 10, setup: { sides, label, parts, min, measure, movement: (a) => a },
});
const FACE = [[0, 7, 8]];
const FEET = [[29, 31], [30, 32]];

const LEG = [[23, 27], [24, 28]];
const legAngle = (p, [hip, ankle]) => deg(Math.abs(p[ankle].x - p[hip].x), p[ankle].y - p[hip].y);

const WRIST = [[13, 15, 42], [14, 16, 42]]; // 33-53 are hand landmarks, 42 = middle knuckle
const wrist = (id) => {
  const m = move(id, "side view", WRIST, "Wrist angle", "elbow, wrist and hand", (a) => 180 - a);
  m.setup.hand = true;
  m.setup.min = 20;
  return m;
};
const chin = custom("chintuck", "side view", [[11, 7], [12, 8]], "Head position", "ear and shoulder", 6,
  (p, [s, e]) => deg(Math.abs(p[e].x - p[s].x), p[s].y - p[e].y));
chin.setup.fromStart = true; // movement = change from the starting posture

export const cameraMoves = {
  "Wrist extension": wrist("wristext"),
  "Wrist flexion": wrist("wristflex"),
  "Chin tuck": chin,
  "Heel slide": move("heelslide", "side view", KNEE, "Knee angle", "hips, knees and ankles", (a) => 180 - a),
  "Hip hinge": move("hinge", "side view", HIP, "Hip angle", "shoulders, hips and knees", (a) => 180 - a),
  "Standing knee raise": move("kneeraise", "side view", HIP, "Hip angle", "shoulders, hips and knees", (a) => 180 - a),
  "Seated knee extension": move("kneeext", "side view", KNEE, "Knee angle", "hips, knees and ankles", above(90)),
  "Wall slide": move("wallslide", "side view", SHOULDER, "Shoulder angle", "hips, shoulders and elbows", above(30)),
  "Neck nod": custom("nod", "side view", [[0, 7], [0, 8]], "Head angle", "face", 10,
    (p, [nose, ear]) => Math.abs(deg(p[nose].y - p[ear].y, Math.abs(p[nose].x - p[ear].x)))),
  "Toe raises": custom("toes", "side view", FEET, "Foot angle", "heels and toes", 10,
    (p, [heel, toe]) => Math.max(0, deg(p[heel].y - p[toe].y, Math.abs(p[toe].x - p[heel].x)))),
  "Knee-to-wall calf stretch": custom("kneewall", "side view", KNEE, "Knee bend", "hips, knees and ankles", 15,
    (p, [h, k, a]) => {
      const d = Math.abs(deg(p[a].y - p[k].y, p[a].x - p[k].x) - deg(p[h].y - p[k].y, p[h].x - p[k].x));
      return 180 - (d > 180 ? 360 - d : d);
    }),
  "Single leg balance": move("balance", "side view", KNEE, "Knee bend", "hips, knees and ankles", (a) => 180 - a),
  "Wall push-up": move("pushup", "side view", [[11, 13, 15], [12, 14, 16]], "Elbow angle", "shoulders, elbows and hands", (a) => 180 - a),
  "Standing hip abduction": custom("hipabd", "front view", LEG, "Leg angle", "hips and ankles", 15, legAngle),
  "Standing hip extension": custom("hipext", "side view", LEG, "Leg angle", "hips and ankles", 10, legAngle),
  "Shoulder scaption": { id: "scaption", camera: "front view", target: 10 },
  "Gentle neck rotation": custom("neckturn", "front view", FACE, "Head turn", "face", 15,
    (p) => deg(Math.abs(p[0].x - (p[7].x + p[8].x) / 2), Math.abs(p[7].x - p[8].x) / 2)),
  "Neck side bend": custom("neckbend", "front view", FACE, "Head tilt", "face", 10,
    (p) => deg(Math.abs(p[7].y - p[8].y), Math.abs(p[7].x - p[8].x))),
  "Heel raises": custom("heel", "side view", FEET, "Foot angle", "heels and toes", 10,
    (p, [heel, toe]) => Math.max(0, deg(p[toe].y - p[heel].y, Math.abs(p[toe].x - p[heel].x)))),
  // uses the same tracking as the main elbow exercise
  "Gentle elbow bend": { id: "elbow", camera: "side view", target: 10 },
  "Straight leg raise": move("slr", "side view", HIP, "Hip angle", "shoulders, hips and knees", (a) => 180 - a),
  "Sit to stand": move("sitstand", "side view", KNEE, "Knee angle", "hips, knees and ankles", above(90)),
  "Glute bridge": move("bridge", "side view", HIP, "Hip angle", "shoulders, hips and knees", above(125)),
  "Bird dog": move("birddog", "side view", SHOULDER, "Arm angle", "hips, shoulders and elbows", above(90)),
  "Seated sciatic nerve glide": move("glide", "side view", KNEE, "Knee angle", "hips, knees and ankles", above(90)),
  "Table slide": move("slide", "side view", SHOULDER, "Shoulder angle", "hips, shoulders and elbows", above(30)),
  "Shoulder flexion": move("flexion", "side view", SHOULDER, "Shoulder angle", "hips, shoulders and elbows", (a) => a),
  // uses the same tracking as the main abduction exercise
  "Shoulder abduction": { id: "abduction", camera: "front view", target: 10 },
};

const checks = {
  knee: ["Straight leg raise", "Standing hip abduction", "Standing hip extension"],
  elbow: ["Shoulder flexion", "Wall slide"],
  trunk: ["Standing hip abduction", "Standing hip extension", "Shoulder flexion", "Seated knee extension", "Heel raises"],
};
for (const [check, names] of Object.entries(checks))
  for (const n of names) (cameraMoves[n].setup.checks ||= []).push(check);
