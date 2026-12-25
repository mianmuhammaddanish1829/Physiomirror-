const how = {
  "Seated knee extension": "Sit on a chair. Straighten one knee as far as is comfortable, then lower it.",
  "Straight leg raise": "Lie down with one knee bent. Keep the other leg straight and lift it to the height of the bent knee.",
  "Sit to stand": "Stand up from a sturdy chair and sit down slowly.",
  "Heel slide": "Lie on your back. Slide your heel toward you, then straighten the leg.",
  "Glute bridge": "Lie on your back, knees bent. Lift your hips, then lower.",
  "Bird dog": "On hands and knees, reach one arm and the opposite leg out, then swap.",
  "Hip hinge": "Stand sideways. Keep your back straight, bend forward at the hips, then stand up.",
  "Gentle neck rotation": "Slowly turn your head to one side as far as is comfortable, return, then do the other side.",
  "Neck side bend": "Face the camera. Slowly tilt your ear toward your shoulder as far as is comfortable, then return.",
  "Neck nod": "Stand sideways. Gently look down, then return to level.",
  "Chin tuck": "Sit sideways to the camera. Draw your chin straight back, then relax.",
  "Shoulder flexion": "Stand sideways. Raise your arm forward as far as is comfortable.",
  "Shoulder scaption": "Face the camera. Raise your arm diagonally forward only as far as is comfortable.",
  "Wall slide": "Stand sideways to the camera, facing a wall. Slide your hand up as far as is comfortable.",
  "Shoulder abduction": "Face the camera. Raise your arm out to the side as far as is comfortable.",
  "Table slide": "Sit beside a table and slide your hand forward on a cloth as far as is comfortable.",
  "Seated sciatic nerve glide": "Sitting, straighten the sore leg while looking up, then bend it while looking down. Move gently.",
  "Heel raises": "Hold a support, rise onto your toes, then lower slowly.",
  "Toe raises": "Hold a support. Lift your toes while your heels stay down.",
  "Knee-to-wall calf stretch": "Stand sideways, facing a wall. Bend your front knee toward the wall, keeping the heel down.",
  "Single leg balance": "Hold a support. Lift one foot, hold for 5 seconds, then lower.",
  "Gentle elbow bend": "Stand sideways. Bend and straighten your elbow without any weight.",
  "Wall push-up": "Stand sideways, hands on a wall. Bend your elbows, then push back.",
  "Wrist extension": "Sit sideways, forearm on a table, palm down. Lift your hand, then lower slowly.",
  "Wrist flexion": "Sit sideways, forearm on a table, palm up. Lift your hand, then lower slowly.",
  "Standing hip abduction": "Face the camera and hold a support. Lift one leg out to the side, then lower.",
  "Standing hip extension": "Stand sideways and hold a support. Move one straight leg back, then return.",
  "Standing knee raise": "Stand sideways, hold a support, lift one knee, then lower."
};
const plan = {
  "Knee osteoarthritis": [
    "Seated knee extension",
    "Straight leg raise",
    "Sit to stand",
    "Heel slide"
  ],
  "Low back pain": [
    "Glute bridge",
    "Bird dog",
    "Sit to stand",
    "Hip hinge"
  ],
  "Neck pain": [
    "Gentle neck rotation",
    "Neck side bend",
    "Neck nod",
    "Chin tuck"
  ],
  "Rotator cuff pain": [
    "Shoulder flexion",
    "Shoulder scaption",
    "Wall slide",
    "Shoulder abduction"
  ],
  "Frozen shoulder": [
    "Shoulder flexion",
    "Shoulder abduction",
    "Table slide",
    "Wall slide"
  ],
  "Sciatica": [
    "Seated sciatic nerve glide",
    "Glute bridge",
    "Bird dog",
    "Heel slide"
  ],
  "Plantar fasciitis": [
    "Heel raises",
    "Toe raises",
    "Knee-to-wall calf stretch",
    "Single leg balance"
  ],
  "Ankle sprain": [
    "Heel raises",
    "Toe raises",
    "Single leg balance",
    "Sit to stand"
  ],
  "Tennis or golfer's elbow": [
    "Gentle elbow bend",
    "Wall push-up",
    "Wrist extension",
    "Wrist flexion"
  ],
  "Hip osteoarthritis": [
    "Sit to stand",
    "Standing hip abduction",
    "Standing hip extension",
    "Standing knee raise"
  ]
};

export const conditions = Object.entries(plan).map(([name, list]) => ({
  name,
  exercises: list.map((n) => ({ name: n, how: how[n], sets: 1, reps: 10 })),
}));
