import type { FaceLandmarker } from "@mediapipe/tasks-vision";

/** Carrega o detector de rosto (MediaPipe) servido do próprio domínio. Só roda no navegador. */
export async function criarDetector(modo: "VIDEO" | "IMAGE"): Promise<FaceLandmarker> {
  const { FaceLandmarker, FilesetResolver } = await import("@mediapipe/tasks-vision");
  const vision = await FilesetResolver.forVisionTasks("/mediapipe/wasm");
  const opcoes = (delegate: "GPU" | "CPU") => ({
    baseOptions: { modelAssetPath: "/mediapipe/face_landmarker.task", delegate },
    runningMode: modo,
    numFaces: 1,
  });
  try {
    return await FaceLandmarker.createFromOptions(vision, opcoes("GPU"));
  } catch {
    return await FaceLandmarker.createFromOptions(vision, opcoes("CPU"));
  }
}
