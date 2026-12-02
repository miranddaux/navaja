import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

// Os testes importam o TypeScript compilado na hora com o suporte nativo do Node (>= 24).
const { medir, classificar, consolidar, defrente } = await import("../src/lib/rosto.ts").catch(async () => {
  const ts = await import("typescript");
  const code = ts.default.transpileModule(await readFile("src/lib/rosto.ts", "utf8"), { compilerOptions: { module: "esnext", target: "es2022" } }).outputText;
  return import("data:text/javascript;base64," + Buffer.from(code).toString("base64"));
});

// Monta 478 pontos com as medidas pedidas (quadro 1000x1000, rosto centrado).
function rosto({ malar = 300, comprimento, mandibula, testa }) {
  const p = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5 }));
  const par = (i, j, largura) => { p[i] = { x: 0.5 - largura / 2000, y: 0.5 }; p[j] = { x: 0.5 + largura / 2000, y: 0.5 }; };
  par(234, 454, malar);
  par(172, 397, mandibula);
  par(54, 284, testa);
  p[10] = { x: 0.5, y: 0.5 - comprimento / 2000 };
  p[152] = { x: 0.5, y: 0.5 + comprimento / 2000 };
  p[1] = { x: 0.5, y: 0.5 };
  return p;
}
const formato = (o) => classificar(medir(rosto(o), 1000, 1000));

test("formatos pelas proporções", () => {
  assert.equal(formato({ comprimento: 340, mandibula: 230, testa: 250 }), "redondo");
  assert.equal(formato({ comprimento: 340, mandibula: 275, testa: 280 }), "quadrado");
  assert.equal(formato({ comprimento: 450, mandibula: 275, testa: 270 }), "quadrado");
  assert.equal(formato({ comprimento: 450, mandibula: 270, testa: 225 }), "triangular");
  assert.equal(formato({ comprimento: 450, mandibula: 210, testa: 270 }), "coracao");
  assert.equal(formato({ comprimento: 450, mandibula: 225, testa: 225 }), "diamante");
  assert.equal(formato({ comprimento: 450, mandibula: 245, testa: 255 }), "oval");
});

test("rosto virado é rejeitado e medidas inválidas viram null", () => {
  const p = rosto({ comprimento: 450, mandibula: 245, testa: 255 });
  assert.equal(defrente(medir(p, 1000, 1000)), true);
  p[1] = { x: 0.42, y: 0.5 };
  assert.equal(defrente(medir(p, 1000, 1000)), false);
  assert.equal(medir([], 1000, 1000), null);
});

test("mediana ignora uma leitura fora do normal", () => {
  const boa = medir(rosto({ comprimento: 450, mandibula: 245, testa: 255 }), 1000, 1000);
  const ruim = { ...boa, proporcao: 3 };
  assert.equal(classificar(consolidar([boa, boa, ruim, boa, boa])), "oval");
});
