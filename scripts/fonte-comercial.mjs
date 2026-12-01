// A Fontshare permite auto-hospedagem, mas restringe redistribuir o arquivo no Git.
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { unzipSync } from "fflate";

const dir = new URL("../src/fonts/fontshare/", import.meta.url);
const font = new URL("CabinetGrotesk-Variable.woff2", dir);
const checksum = "f71103771c9e32406026b6ea46c7e57cb977d5884e70d0f1beeab91ab2c7abb6";
const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
const cached = await readFile(font).catch(() => null);
if (!cached || digest(cached) !== checksum) {
  const response = await fetch("https://api.fontshare.com/v2/fonts/download/cabinet-grotesk", {
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error("Não foi possível obter Cabinet Grotesk da Fontshare.");
  const files = unzipSync(new Uint8Array(await response.arrayBuffer()), {
    filter: (entry) =>
      entry.name.endsWith("/CabinetGrotesk-Variable.woff2") || entry.name.endsWith("/FFL.txt"),
  });
  const bytes = files["CabinetGrotesk_Complete/Fonts/WEB/fonts/CabinetGrotesk-Variable.woff2"];
  const license = files["CabinetGrotesk_Complete/License/FFL.txt"];
  if (!bytes || !license || digest(bytes) !== checksum)
    throw new Error("O pacote da Fontshare mudou. Revise a fonte e a licença.");
  await mkdir(dir, { recursive: true });
  await writeFile(new URL("FFL.txt", dir), license);
  await writeFile(font, bytes);
}
