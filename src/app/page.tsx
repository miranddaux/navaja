import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ButtonLink } from "@/components/Button";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Navaja · Agenda e prova virtual para barbeiros" };

// Tela 00 do Figma. Quem já está logado vai direto para a agenda.
export default function Home() {
  return <Suspense fallback={<main className="min-h-dvh" />}><Boas /></Suspense>;
}

async function Boas() {
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (user) redirect("/agenda");
  return (
    <main className="relative mx-auto flex min-h-dvh w-full max-w-[430px] flex-col justify-end overflow-hidden px-4 pb-8">
      {/* Foto de fundo opcional em public/hero.jpg; sem o arquivo, fica só o degradê de marca. */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-cover bg-center"
        style={{ backgroundImage: "linear-gradient(180deg, rgba(10,10,10,0.25) 0%, #0a0a0a 62%), radial-gradient(120% 55% at 50% 0%, rgba(196,137,74,0.28), transparent 70%), url(/hero.jpg)" }} />
      <div className="flex flex-col gap-10">
        <div className="flex flex-col gap-8">
          <p aria-hidden className="uppercase tracking-[0.2em] text-text-2" style={{ fontFamily: "var(--font-display)", fontWeight: 700 }}>Navaja</p>
          <h1 className="text-display">Sua barbearia organizada, seus clientes encantados</h1>
          <div className="flex flex-col gap-2">
            <ButtonLink href="/login" className="w-full">Criar conta</ButtonLink>
            <ButtonLink href="/login" variant="ghost" className="self-center">Já tenho conta</ButtonLink>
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
