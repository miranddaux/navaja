import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Rotas que exigem login.
const PROTEGIDAS = ["/agenda", "/configuracao", "/barbearia/nova"];

export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const path = request.nextUrl.pathname;
  const protegida = PROTEGIDAS.some((p) => path === p || path.startsWith(p + "/"));

  if (["/fim-de-ano", "/painel", "/dono", "/precos"].includes(path)) return NextResponse.redirect(new URL("/agenda", request.url));
  if (/^\/b\/[a-z0-9-]+\/nevou$/.test(path)) return NextResponse.redirect(new URL(path.slice(0, -6), request.url));
  if (["/api/prova-virtual", "/api/b/prova", "/api/qr"].includes(path)) return new NextResponse(null, { status: 410 });
  if (!protegida && path !== "/login") return NextResponse.next();

  // Sem Supabase configurado: só bloqueia as rotas protegidas.
  if (!url || !key) {
    return protegida
      ? NextResponse.redirect(new URL("/login", request.url))
      : NextResponse.next();
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(list) {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  // getUser() valida o login no servidor do Supabase (mais seguro que getSession).
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (protegida && !user) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (path === "/login" && user) {
    return NextResponse.redirect(new URL("/agenda", request.url));
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|.*\\.(?:svg|png|jpg|ico)$).*)"],
};
