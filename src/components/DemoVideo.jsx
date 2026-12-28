import { useState } from "react";
import Animation from "./Animation";

export const videoName = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".mp4";

// plays public/videos/<exercise-name>.mp4, and shows the animation if that file is missing
export default function DemoVideo({ name, setup }) {
  const [missing, setMissing] = useState(false);
  if (missing) return <Animation name={name} setup={setup} />;
  return (
    <video key={name} src={`/videos/${videoName(name)}`} controls autoPlay loop muted playsInline
      onError={() => setMissing(true)} style={{ width: "100%", borderRadius: 12, marginBottom: 12 }} />
  );
}
