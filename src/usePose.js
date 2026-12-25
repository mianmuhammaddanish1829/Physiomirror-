import { useEffect, useRef, useState } from "react";
import { FilesetResolver, PoseLandmarker, HandLandmarker, DrawingUtils } from "@mediapipe/tasks-vision";

const MODEL =
  "/models/pose_landmarker_lite.task";

// Starts the webcam and calls onPose(points) for every frame (points is null if nobody is seen)
export default function usePose(onPose, { hand = false } = {}) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const callback = useRef(onPose);
  const [error, setError] = useState("");

  useEffect(() => {
    callback.current = onPose;
  });

  useEffect(() => {
    let stopped = false;
    let frame, stream, landmarker, hands;

    async function start() {
      const vision = await FilesetResolver.forVisionTasks("/wasm");
      landmarker = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: MODEL },
        runningMode: "VIDEO",
        numPoses: 1,
      });
      if (hand) hands = await HandLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task" },
        runningMode: "VIDEO",
        numHands: 1,
      });
      if (stopped) return landmarker.close();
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
      const draw = new DrawingUtils(ctx);

      function loop() {
        if (stopped) return;
        const pose = landmarker.detectForVideo(video, performance.now()).landmarks[0];
        ctx.clearRect(0, 0, w, h);
        const points = pose ? pose.map((p) => ({ x: p.x * w, y: p.y * h, v: p.visibility })) : null;
        if (points && hands) {
          const found = hands.detectForVideo(video, performance.now()).landmarks[0];
          for (let i = 0; i < 21; i++)
            points.push(found ? { x: found[i].x * w, y: found[i].y * h, v: 1 } : { x: 0, y: 0, v: 0 });
          if (found) draw.drawLandmarks(found, { color: "#6d5bd0", radius: 3 });
        }
        // the callback may return a colour for the skeleton
        const color =
          callback.current(points) || "white";
        if (pose) {
          draw.drawConnectors(pose, PoseLandmarker.POSE_CONNECTIONS, { color });
          draw.drawLandmarks(pose, { color, radius: 3 });
        }
        frame = requestAnimationFrame(loop);
      }
      loop();
    }

    start().catch((e) => {
      console.error("Camera start failed:", e);
      const reason = e?.message || (e?.target?.src && `could not load ${e.target.src}`) || e?.type || String(e);
      if (!stopped) setError(`Camera error: ${reason}`);
    });

    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((t) => t.stop());
      landmarker?.close();
      hands?.close();
    };
  }, [hand]);

  return { videoRef, canvasRef, error };
}
