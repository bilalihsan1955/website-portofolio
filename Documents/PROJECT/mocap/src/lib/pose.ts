"use client";

import type { Results } from "@mediapipe/pose";

export type PoseResults = Results;

export type PoseInitOptions = {
  locateFileBaseUrl?: string;
  modelComplexity?: 0 | 1 | 2;
  smoothLandmarks?: boolean;
};

async function loadScriptOnce(url: string, globalCheck: () => any) {
  if (globalCheck()) return;
  await new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = url;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(`Failed to load script: ${url}`));
    document.head.appendChild(s);
  });
}

export async function createPoseDetector(
  onResults: (results: PoseResults) => void,
  options: PoseInitOptions = {}
) {
  const locateFileBaseUrl = options.locateFileBaseUrl ?? "https://cdn.jsdelivr.net/npm/@mediapipe/pose@0.5.1675469404/";
  let PoseCtor: any = undefined;
  try {
    const mpPose = await import("@mediapipe/pose");
    if (mpPose && typeof (mpPose as any).Pose === "function") {
      PoseCtor = (mpPose as any).Pose;
    }
  } catch {}

  if (!PoseCtor) {
    // Fallback: load UMD bundle and use global Pose from window
    await loadScriptOnce(`${locateFileBaseUrl}pose.js`, () => (window as any).Pose);
    PoseCtor = (window as any).Pose;
  }

  if (typeof PoseCtor !== "function") {
    throw new Error("MediaPipe Pose constructor not available");
  }

  const pose = new PoseCtor({
    locateFile: (file: string) => `${locateFileBaseUrl}${file}`,
  });

  pose.setOptions({
    modelComplexity: options.modelComplexity ?? 2,  // 2 = highest accuracy (Heavy, Full, Accurate)
    smoothLandmarks: options.smoothLandmarks ?? true,
    enableSegmentation: false,
    smoothSegmentation: false,
    minDetectionConfidence: 0.7,  // Higher confidence = more accurate but may skip frames
    minTrackingConfidence: 0.7,   // Higher tracking = smoother but requires good lighting
  });

  pose.onResults(onResults);
  return pose;
}

export async function createCameraStream(video: HTMLVideoElement) {
  const mpCamera = await import("@mediapipe/camera_utils");
  const camera = new mpCamera.Camera(video, {
    onFrame: async () => {},
    width: 640,
    height: 480,
  });
  return camera;
}



