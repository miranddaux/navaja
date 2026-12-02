import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";

// Cliente usado no servidor (páginas, rotas). Lê/grava a sessão nos cookies.
export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll(list) {
          try {
            list.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Chamado de um Server Component: o proxy já renova a sessão.
          }
        },
      },
    },
  );
}

/**
 * Quem está logado, sem ida ao servidor de autenticação: `getClaims` confere a assinatura do
 * token localmente (o Supabase deste projeto usa chaves assimétricas). Roda uma vez por requisição.
 * O banco continua conferindo o mesmo token em toda consulta (RLS).
 */
export const sessao = cache(async () => {
  const db = await createClient();
  const { data } = await db.auth.getClaims();
  const claims = data?.claims;
  return { db, userId: claims?.sub, email: typeof claims?.email === "string" ? claims.email : undefined };
});
