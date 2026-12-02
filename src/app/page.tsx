import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ButtonLink } from "@/components/Button";
import { Entrar } from "@/components/Entrar";
import { Logo } from "@/components/Logo";
import { FUNDO_HERO } from "@/lib/marca";
import { sessao } from "@/lib/supabase/server";

export const metadata = { title: "Navaja · Agenda e prova virtual para barbeiros" };

// Tela 00 do Figma. Quem já está logado vai direto para a agenda.
export default function Home() {
  return <Suspense fallback={<main className="min-h-dvh" />}><Boas /></Suspense>;
}

async function Boas() {
  const { userId } = await sessao();
  if (userId) redirect("/agenda");
  return (
    <main className="relative isolate mx-auto flex min-h-dvh w-full max-w-[430px] flex-col justify-end overflow-hidden px-4 pb-8">
      <div aria-hidden className="absolute inset-0 -z-10 bg-[#0a0a0a] bg-cover bg-top bg-no-repeat" style={{ backgroundImage: FUNDO_HERO }} />
      <div className="flex flex-col gap-10">
        <div className="flex flex-col gap-8">
          <Logo />
          <h1 className="text-display">Sua barbearia organizada, seus clientes encantados</h1>
          <div className="flex flex-col gap-2">
            <Entrar />
            <ButtonLink href="/login?modo=entrar" variant="ghost" className="self-center">Já tenho uma conta</ButtonLink>
          </div>
        </div>
        <p className="text-center text-caption text-text-2">
          Ao continuar, você concorda com os <Link href="/termos" className="underline underline-offset-4 hover:text-text">Termos de Uso</Link> e a{" "}
          <Link href="/privacidade" className="underline underline-offset-4 hover:text-text">Política de Privacidade</Link> da Navaja.
        </p>
      </div>
    </main>
  );
}
