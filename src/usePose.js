import { useEffect, useRef, useState } from "react";
import { FilesetResolver, PoseLandmarker, DrawingUtils } from "@mediapipe/tasks-vision";

const MODEL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

// Starts the webcam and calls onPose(points) for every frame (points is null if nobody is seen)
export default function usePose(onPose) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const callback = useRef(onPose);
  const [error, setError] = useState("");

  useEffect(() => {
    callback.current = onPose;
  });

  useEffect(() => {
    let stopped = false;
    let frame, stream, landmarker;

    async function start() {
      const vision = await FilesetResolver.forVisionTasks("/wasm");
      landmarker = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: MODEL },
        runningMode: "VIDEO",
        numPoses: 1,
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
        // the callback may return a colour for the skeleton
        const color =
          callback.current(pose ? pose.map((p) => ({ x: p.x * w, y: p.y * h, v: p.visibility })) : null) || "white";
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
    };
  }, []);

  return { videoRef, canvasRef, error };
}
