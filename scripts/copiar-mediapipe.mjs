// Copia os arquivos de execução do MediaPipe (wasm) do pacote npm para public/, para o app
// servir tudo do próprio domínio (sem CDN de terceiros). Roda antes do dev e do build.
import { cp, mkdir } from "node:fs/promises";

const origem = new URL("../node_modules/@mediapipe/tasks-vision/wasm/", import.meta.url);
const destino = new URL("../public/mediapipe/wasm/", import.meta.url);
await mkdir(destino, { recursive: true });
await cp(origem, destino, { recursive: true });
console.log("MediaPipe: arquivos copiados para public/mediapipe/wasm");
