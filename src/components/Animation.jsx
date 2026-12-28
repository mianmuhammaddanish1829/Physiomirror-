import { useEffect, useState } from "react";
// Stick-figure demos. h head, n nose, s shoulder, p hip, e/w/f arm, k/a/t leg; capitals = other limb
const limbs = (o) => ({ ...o, E: o.e, W: o.w, F: o.f, K: o.k, A: o.a, T: o.t });
const poses = {
  stand: limbs({ h: [100,30], n: [110,30], s: [100,50], p: [100,100], e: [100,78], w: [100,104], f: [100,112], k: [100,135], a: [100,170], t: [114,170] }),
  front: { h: [100,30], n: [100,33], s: [100,50], p: [100,100], e: [86,78], w: [82,104], f: [81,112], E: [114,78], W: [118,104], F: [119,112], k: [90,135], a: [86,170], t: [76,170], K: [110,135], A: [114,170], T: [124,170] },
  sit: limbs({ h: [80,45], n: [90,45], s: [80,65], p: [80,115], e: [85,90], w: [105,105], f: [113,105], k: [120,115], a: [120,170], t: [134,170] }),
  lie: limbs({ h: [30,157], n: [30,147], s: [48,160], p: [100,160], e: [70,166], w: [92,167], f: [100,167], k: [130,125], a: [145,168], t: [157,168] }),
  fours: limbs({ h: [48,82], n: [40,90], s: [68,92], p: [125,95], e: [68,128], w: [68,164], f: [60,166], k: [128,140], a: [165,166], t: [175,166] }),
};
const arms = (e, w, f) => ({ e, w, f, E: e, W: w, F: f });
const legs = (k, a, t) => ({ k, a, t, K: k, A: a, T: t });

const squat = ["stand", {}, { h: [108,62], n: [118,62], s: [102,82], p: [76,126], ...arms([126,90],[150,92],[158,92]), ...legs([114,135],[100,170],[114,170]) }];
const sitStand = ["sit", { k: [120,115], K: [120,115] }, { h: [118,30], n: [128,30], s: [118,50], p: [118,100], ...arms([120,78],[122,104],[122,112]), ...legs([120,135],[120,170],[134,170]) }];
const kneeUp = ["stand", {}, { k: [132,102], a: [132,138], t: [146,140] }];
const flexion = ["stand", {}, { e: [128,48], w: [153,44], f: [161,43] }];
const elbow = ["stand", {}, { w: [116,56], f: [120,49] }];
const wrist = (dy) => ["sit", { e: [95,100], w: [125,100], f: [141,100] }, { e: [95,100], w: [125,100], f: [137,100 + dy] }];

const demos = {
  "deep squat": squat,
  "sit to stand": sitStand,
  "standing knee raise": kneeUp,
  "single leg balance": kneeUp,
  "shoulder flexion": flexion,
  "wall slide": ["stand", { e: [118,70], w: [128,48], f: [128,40] }, { e: [120,34], w: [128,8], f: [128,0] }],
  "shoulder abduction": ["front", {}, { e: [66,50], w: [40,50], f: [32,50] }],
  "shoulder scaption": ["front", {}, { e: [72,34], w: [52,18], f: [46,12] }],
  "elbow bend": elbow,
  "gentle elbow bend": elbow,
  "seated knee extension": ["sit", {}, { a: [172,120], t: [174,106] }],
  "seated sciatic nerve glide": ["sit", { h: [88,50], n: [96,58] }, { h: [74,46], n: [82,38], a: [170,125], t: [170,110] }],
  "straight leg raise": ["lie", { k: [135,160], a: [170,162], t: [172,150] }, { k: [128,132], a: [153,108], t: [146,98] }],
  "heel slide": ["lie", { ...legs([135,160],[170,166],[182,160]) }, { k: [122,122], a: [130,166], t: [142,166] }],
  "glute bridge": ["lie", {}, { ...legs([138,118],[145,168],[157,168]), p: [100,130], s: [50,160] }],
  "bird dog": ["fours", {}, { e: [40,84], w: [14,78], f: [6,76], K: [155,96], A: [185,96], T: [194,100] }],
  "hip hinge": ["stand", {}, { h: [152,72], n: [152,84], s: [134,68], p: [88,100], ...arms([136,94],[138,118],[138,126]) }],
  "gentle neck rotation": ["front", { n: [90,32] }, { n: [110,32] }],
  "neck side bend": ["front", {}, { h: [84,34], n: [84,37] }],
  "neck nod": ["stand", {}, { h: [106,35], n: [112,44] }],
  "chin tuck": ["stand", { h: [114,32], n: [124,32] }, { h: [100,30], n: [110,30] }],
  "table slide": ["sit", { e: [100,92], w: [116,100], f: [124,100] }, { s: [90,70], h: [96,50], n: [106,52], e: [118,86], w: [148,96], f: [156,97] }],
  "heel raises": ["stand", {}, { h: [100,18], n: [110,18], s: [100,38], p: [100,88], ...arms([100,66],[100,92],[100,100]), ...legs([100,123],[100,156],[114,170]) }],
  "toe raises": ["stand", {}, { ...legs([100,135],[100,170],[113,157]) }],
  "knee-to-wall calf stretch": ["stand", { a: [112,170], t: [126,170], A: [78,170], T: [92,170] }, { a: [112,170], t: [126,170], k: [132,138], A: [78,170], T: [92,170], p: [108,103], s: [112,54], h: [113,34], n: [123,34] }],
  "wall push-up": ["stand", { s: [112,52], h: [114,32], n: [124,32], ...arms([122,74],[150,62],[156,56]) }, { s: [128,56], h: [132,36], n: [142,36], p: [112,103], ...arms([112,80],[150,62],[156,56]) }],
  "wrist extension": wrist(-13),
  "wrist flexion": wrist(13),
  "standing hip abduction": ["front", {}, { k: [66,130], a: [38,158], t: [28,156] }],
  "standing hip extension": ["stand", {}, { k: [78,132], a: [56,164], t: [66,170] }],
};

const chains = ["SEWF", "PKAT", "sp", "sewf", "pkat"];

// MediaPipe joint numbers -> stick figure joints
const JOINT = { 11: "s", 12: "s", 13: "e", 14: "e", 15: "w", 16: "w", 23: "p", 24: "p", 25: "k", 26: "k", 27: "a", 28: "a" };

function angleAt(a, b, c) {
  const deg = Math.abs(((Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(a[1] - b[1], a[0] - b[0])) * 180) / Math.PI);
  return Math.round(deg > 180 ? 360 - deg : deg);
}

// 4 s loop: hold start, move, hold end, return
function useLoop() {
  const [t, setT] = useState(0);
  useEffect(() => {
    let frame;
    const tick = (now) => {
      const x = (now % 4000) / 4000;
      setT(x < 0.1 ? 0 : x < 0.45 ? (x - 0.1) / 0.35 : x < 0.65 ? 1 : 1 - (x - 0.65) / 0.35);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);
  return t;
}

export default function Animation({ name, setup }) {
  const t = useLoop();
  const demo = demos[name.toLowerCase()];
  if (!demo) return null;
  const [base, start, end] = demo;
  const from = { ...poses[base], ...start };
  const to = { ...from, ...end };
  from.P = from.p; to.P = to.p; from.S = from.s; to.S = to.s;
  const at = (j) => [0, 1].map((i) => from[j][i] + (to[j][i] - from[j][i]) * t);

  // only show an angle when the camera measures the same three joints
  const joints = setup && !setup.measure ? setup.sides[0].map((i) => JOINT[i]) : null;
  const angle = joints?.every(Boolean) ? angleAt(...joints.map(at)) : null;
  const [x, y] = angle === null ? [0, 0] : at(joints[1]);

  return (
    <figure style={{ margin: "0 auto 12px", maxWidth: 320 }}>
      <svg viewBox="0 -8 200 186" role="img" aria-label={`Demonstration: ${name}`} style={{ width: "100%" }}>
        <line x1="0" y1="175" x2="200" y2="175" stroke="#d5e4e5" strokeWidth="3" />
        {chains.map((c) => (
          <polyline key={c} fill="none" stroke={c[0] === "S" || c[0] === "P" ? "#9bc7c3" : "#0b7a75"} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"
            points={[...c].map((j) => at(j).join(",")).join(" ")} />
        ))}
        <circle cx={at("h")[0]} cy={at("h")[1]} r="12" fill="#0b7a75" />
        <circle cx={at("n")[0]} cy={at("n")[1]} r="3" fill="#f0a500" />
        {angle !== null && (
          <>
            <circle cx={x} cy={y} r="6" fill="#f0a500" />
            <text x={x > 140 ? x - 10 : x + 10} y={y - 8} textAnchor={x > 140 ? "end" : "start"} fontSize="15" fontWeight="700"
              fill="#12303a" stroke="#fff" strokeWidth="4" paintOrder="stroke">{angle}°</text>
          </>
        )}
      </svg>
      <figcaption>Demo{angle !== null && `: ${setup.label.toLowerCase()} ${angle}°`}. Move only as far as is comfortable.</figcaption>
    </figure>
  );
}
