const reps = (name, how, sets = 2, count = 10) => ({ name, how, sets, reps: count });
const hold = (name, how, seconds = 30, sets = 3) => ({ name, how, sets, seconds });

const chinSqueeze = reps("Shoulder blade squeeze", "Sit tall. Gently draw your shoulder blades back and together, then relax.");
const pelvicTilt = reps("Pelvic tilt", "Lie on your back, knees bent. Tighten your stomach and press your lower back into the floor, then release.");
const calfStretch = hold("Towel calf stretch", "Sit with your leg straight. Loop a towel around the ball of your foot and pull gently toward you.");

export const conditions = [
  { name: "Knee osteoarthritis", exercises: [
    reps("Quad sets", "Sit with your leg straight. Tighten the thigh, pushing the knee down for 5 seconds, then relax."),
    reps("Straight leg raise", "Lie down with one knee bent. Keep the other leg straight and lift it to the height of the bent knee."),
    reps("Sit to stand", "Stand up from a sturdy chair and sit down slowly. Use your hands if needed."),
  ]},
  { name: "Low back pain", exercises: [
    pelvicTilt,
    reps("Glute bridge", "Lie on your back, knees bent. Lift your hips until shoulders, hips and knees line up, then lower."),
    reps("Bird dog", "On hands and knees, reach one arm and the opposite leg out. Keep your back still, then swap."),
  ]},
  { name: "Neck pain", exercises: [
    reps("Chin tuck", "Looking straight ahead, draw your chin straight back, then relax."),
    reps("Gentle neck rotation", "Slowly turn your head to one side as far as is comfortable, return, then do the other side."),
    chinSqueeze,
  ]},
  { name: "Rotator cuff pain", exercises: [
    hold("Isometric external rotation", "Elbow bent at your side, press the back of your wrist gently into a wall without moving.", 10, 5),
    reps("Side-lying external rotation", "Lie on your good side, top elbow bent against your body. Raise the forearm slowly, then lower."),
    chinSqueeze,
  ]},
  { name: "Frozen shoulder", exercises: [
    hold("Pendulum", "Lean on a table with your good arm. Let the sore arm hang and swing in small, relaxed circles."),
    reps("Table slide", "Sit beside a table and slide your hand forward on a cloth as far as is comfortable."),
    hold("Towel stretch behind back", "Hold a towel behind you, one hand high and one low. Gently pull the sore arm upward.", 20),
  ]},
  { name: "Sciatica", exercises: [
    reps("Seated sciatic nerve glide", "Sitting, straighten the sore leg while looking up, then bend it while looking down. Move gently.", 1),
    pelvicTilt,
    hold("Piriformis stretch", "Lie down, cross the sore ankle over the other knee and gently draw that thigh toward you.", 20),
  ]},
  { name: "Plantar fasciitis", exercises: [
    calfStretch,
    hold("Plantar fascia stretch", "Sitting, pull your toes back toward your shin until you feel the arch stretch."),
    reps("Heel raises", "Holding a support, rise onto your toes, then lower slowly."),
  ]},
  { name: "Ankle sprain", exercises: [
    reps("Ankle alphabet", "Draw the letters A to Z in the air with your big toe.", 1, 1),
    calfStretch,
    hold("Single leg balance", "Stand on the sore leg next to a support. Start only once standing on it is comfortable."),
  ]},
  { name: "Tennis or golfer's elbow", exercises: [
    hold("Wrist extensor stretch", "Arm straight, palm down. Gently bend your wrist down with the other hand.", 20),
    hold("Wrist flexor stretch", "Arm straight, palm up. Gently bend your wrist down with the other hand.", 20),
    reps("Slow wrist lowering", "Forearm on a table, holding a light weight. Lift with the other hand, lower slowly. Palm down for tennis elbow, palm up for golfer's elbow."),
  ]},
];
