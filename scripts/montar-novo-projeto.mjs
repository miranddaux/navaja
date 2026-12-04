// Junta, na ordem certa, tudo que um projeto Supabase novo precisa em UM arquivo (para colar no SQL Editor
// ou aplicar por MCP). Rode depois de mudar qualquer migration:  node scripts/montar-novo-projeto.mjs
import { readFile, writeFile } from "node:fs/promises";

export const ORDEM = [
  "supabase/novo-projeto/00-base.sql",
  "supabase/migrations/20261201000100_agenda.sql",
  "supabase/migrations/20261201000200_catalogo_unico.sql",
  "supabase/migrations/20261201000300_endurece_liberar_pendentes.sql",
  "supabase/migrations/20261201000400_agenda_dono.sql",
  "supabase/migrations/20261202000100_cancelamento_2h.sql",
  "supabase/migrations/20261202000200_foto_barbearia.sql",
  "supabase/migrations/20261202000300_foto_barbearia_leitura.sql",
  "supabase/migrations/20261204000100_assinatura.sql",
  "supabase/migrations/20261204000200_indicacao_3.sql",
  "supabase/novo-projeto/90-permissoes.sql",
  "supabase/novo-projeto/99-dados-iniciais.sql",
];

export async function montar() {
  const partes = [];
  for (const arquivo of ORDEM) partes.push(`-- ===== ${arquivo} =====\n${(await readFile(arquivo, "utf8")).trim()}\n`);
  return `-- GERADO por scripts/montar-novo-projeto.mjs. Não edite: mude os arquivos de origem e rode o script.\n\n${partes.join("\n")}`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  await writeFile("supabase/novo-projeto/schema-completo.sql", await montar());
  console.log("supabase/novo-projeto/schema-completo.sql atualizado");
}
