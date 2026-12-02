import type { FormatoRosto } from "./catalog";

export type Ponto = { x: number; y: number };
export type Medidas = { proporcao: number; mandibula: number; testa: number; simetria: number };

// Índices do MediaPipe Face Landmarker (malha de 478 pontos).
const TOPO = 10, QUEIXO = 152, MALAR_E = 234, MALAR_D = 454;
const TESTA_E = 54, TESTA_D = 284, MANDIBULA_E = 172, MANDIBULA_D = 397, NARIZ = 1;

const dist = (a: Ponto, b: Ponto, w: number, h: number) => Math.hypot((a.x - b.x) * w, (a.y - b.y) * h);

/** Medidas do rosto relativas à largura das maçãs do rosto. `w`/`h` = tamanho do quadro em pixels. */
export function medir(p: Ponto[], w: number, h: number): Medidas | null {
  if (p.length < 455) return null;
  const malar = dist(p[MALAR_E], p[MALAR_D], w, h);
  if (malar < 1) return null;
  const e = dist(p[NARIZ], p[MALAR_E], w, h), d = dist(p[NARIZ], p[MALAR_D], w, h);
  return {
    proporcao: dist(p[TOPO], p[QUEIXO], w, h) / malar,
    mandibula: dist(p[MANDIBULA_E], p[MANDIBULA_D], w, h) / malar,
    testa: dist(p[TESTA_E], p[TESTA_D], w, h) / malar,
    simetria: Math.abs(e - d) / malar, // 0 = de frente; acima de ~0,15 = rosto virado
  };
}

export const defrente = (m: Medidas) => m.simetria < 0.15;

/**
 * Estimativa do formato pelas proporções. É um PONTO DE PARTIDA: o barbeiro sempre
 * confirma ou troca o formato na tela. Limiares ajustáveis aqui conforme os testes com clientes reais.
 */
export function classificar(m: Medidas): FormatoRosto {
  const { proporcao: r, mandibula: j, testa: t } = m;
  if (r < 1.2) return j >= 0.82 ? "quadrado" : "redondo";
  if (j >= 0.88 && Math.abs(j - t) < 0.12) return "quadrado";
  if (j > t + 0.1) return "triangular";
  if (t > j + 0.14 && j < 0.78) return "coracao";
  if (t < 0.8 && j < 0.8) return "diamante";
  return "oval";
}

const mediana = (v: number[]) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)];
/** Mediana de várias leituras: uma piscada ou um movimento não muda o resultado. */
export function consolidar(lista: Medidas[]): Medidas {
  return {
    proporcao: mediana(lista.map((m) => m.proporcao)),
    mandibula: mediana(lista.map((m) => m.mandibula)),
    testa: mediana(lista.map((m) => m.testa)),
    simetria: mediana(lista.map((m) => m.simetria)),
  };
}
