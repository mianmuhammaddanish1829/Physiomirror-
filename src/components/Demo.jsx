const HELP = {
  squat: "Stand sideways. Bend your hips and knees, then stand up.",
  abduction: "Face the camera. Raise your arm out to the side, then lower it.",
  scaption: "Face the camera. Raise your arm about 30° forward of your side, then lower it.",
  elbow: "Stand or sit sideways. Keep your elbow by your side and bend it, then straighten.",
  knee: "Stand sideways and hold a support. Lift your knee, then lower it.",
};

// repeats: start -> end -> start
const loop = { dur: "3s", repeatCount: "indefinite" };
const Turn = ({ to, x, y }) => (
  <animateTransform attributeName="transform" type="rotate" values={`0 ${x} ${y}; ${to} ${x} ${y}; 0 ${x} ${y}`} {...loop} />
);
const Move = ({ name, a, b }) => <animate attributeName={name} values={`${a};${b};${a}`} {...loop} />;

function Figure({ id }) {
  if (id === "squat")
    return (
      <>
        <circle cx="100" cy="25" r="12">
          <Move name="cx" a="100" b="112" />
          <Move name="cy" a="25" b="60" />
        </circle>
        <polyline points="100,40 100,95 100,132 100,170">
          <Move name="points" a="100,40 100,95 100,132 100,170" b="108,75 72,125 112,135 100,170" />
        </polyline>
      </>
    );

  return (
    <>
      <circle cx="100" cy="25" r="12" />
      <path d="M100 37 V100" />
      {id === "knee" ? (
        <>
          <path d="M100 100 V170 M100 50 V100" />
          <g>
            <Turn to={-80} x={100} y={100} />
            <path d="M100 100 V135" />
            <g>
              <Turn to={80} x={100} y={135} />
              <path d="M100 135 V170" />
            </g>
          </g>
        </>
      ) : (
        <path d="M100 100 L85 170 M100 100 L115 170" />
      )}
      {id === "elbow" && (
        <>
          <path d="M100 50 V88" />
          <g>
            <Turn to={-130} x={100} y={88} />
            <path d="M100 88 V124" />
          </g>
        </>
      )}
      {(id === "abduction" || id === "scaption") && (
        <>
          <path d="M100 50 L122 110" />
          <g>
            <Turn to={id === "abduction" ? 90 : 75} x={100} y={50} />
            <path d="M100 50 V115" />
          </g>
        </>
      )}
    </>
  );
}

function Demo({ id }) {
  return (
    <figure className="demo">
      <svg viewBox="0 0 200 180" role="img" aria-label={HELP[id]}>
        <g fill="none" stroke="#0b7a75" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
          <Figure id={id} />
        </g>
      </svg>
      <figcaption>{HELP[id]}</figcaption>
    </figure>
  );
}

export default Demo;
