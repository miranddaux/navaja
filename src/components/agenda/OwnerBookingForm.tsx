"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button, ButtonLink } from "../Button";
import { Field } from "../Field";
import { createClient } from "@/lib/supabase/client";
import { brl, toInstant } from "@/lib/agenda";
import { mascaraTelefone, soDigitos, validarTelefone } from "@/lib/validate";

type Servico = { id: string; name: string; minutes: number; price: number | null };
type Edicao = { id: string; nome: string; notas: string };
type Props = { services: Servico[]; dia: string; hora: string; servicoInicial?: string; nomeInicial?: string; foneInicial?: string; edicao?: Edicao; voltar: string };

const msg = (e: { message?: string } | null) =>
  /unavailable/.test(e?.message ?? "") ? "Esse horário já está ocupado (ou o serviço foi desativado). Escolha outro horário." : "Não foi possível salvar. Tente de novo.";

// Formulário do dono (Figma: página "Agendamento"): cliente, serviço, data, horário, observação.
// Sem foto e sem exigir cadastro: WhatsApp é opcional (encaixe no balcão).
export function OwnerBookingForm({ services, dia, hora, servicoInicial, nomeInicial, foneInicial, edicao, voltar }: Props) {
  const router = useRouter();
  const [nome, setNome] = useState(edicao?.nome ?? nomeInicial ?? "");
  const [fone, setFone] = useState(foneInicial ?? "");
  const [servico, setServico] = useState(servicoInicial ?? services[0]?.id ?? "");
  const [data, setData] = useState(dia);
  const [horario, setHorario] = useState(hora);
  const [notas, setNotas] = useState(edicao?.notas ?? "");
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState("");
  const foneOk = !fone || validarTelefone(fone).nivel === "ok";
  const pronto = nome.trim().length >= 2 && foneOk && !!servico && !!data && !!horario;
  const atual = services.find(s => s.id === servico);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!pronto || busy) return;
    setBusy(true); setErro("");
    try {
      const db = createClient();
      const inicio = toInstant(data, horario);
      const r = edicao
        ? await db.rpc("agenda_owner_update", { p_id: edicao.id, p_start: inicio, p_service: servico, p_name: nome.trim(), p_notes: notas })
        : await db.rpc("agenda_owner_book", { p_service: servico, p_start: inicio, p_name: nome.trim(), p_phone: fone ? "55" + soDigitos(fone) : null, p_notes: notas || null });
      if (r.error || (edicao && !r.data)) { setErro(msg(r.error)); return; }
      router.push(`/agenda?dia=${data}`);
      router.refresh();
    } catch { setErro("Confira sua conexão e tente de novo."); }
    finally { setBusy(false); }
  }

  if (!services.length) return <div className="agenda-card items-center py-8 text-center">
    <h2 className="text-h4">Cadastre um serviço primeiro</h2>
    <p className="text-body text-text-2">Cada horário precisa de um serviço (nome, duração e preço).</p>
    <ButtonLink href="/configuracao">Ir para Configurações</ButtonLink>
  </div>;

  return <form onSubmit={enviar} className="flex flex-col gap-6" noValidate>
    <div className="flex flex-col gap-6">
      <Field id="cliente" label="Cliente" placeholder="Nome do cliente" autoComplete="off" value={nome} onChange={setNome} maxLength={80} required />
      {!edicao && <Field id="fone" label="WhatsApp" opcional type="tel" inputMode="tel" placeholder="(17) 99999-8888" autoComplete="off"
        value={fone} onChange={v => setFone(mascaraTelefone(v))} estado={fone ? validarTelefone(fone) : undefined}
        ajuda="Com o WhatsApp você chama o cliente num toque. Sem ele, o horário fica só na agenda." />}
      <label className="agenda-label">Serviço
        <select className="agenda-input" value={servico} onChange={e => setServico(e.target.value)}>
          {services.map(s => <option key={s.id} value={s.id}>{s.name} · {s.minutes} min{s.price !== null ? ` · ${brl(s.price)}` : ""}</option>)}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className="agenda-label">Data<input className="agenda-input" type="date" value={data} onChange={e => setData(e.target.value)} required /></label>
        <label className="agenda-label">Horário<input className="agenda-input" type="time" step={300} value={horario} onChange={e => setHorario(e.target.value)} required /></label>
      </div>
      {atual && <p className="-mt-4 text-caption text-text-2">Dura {atual.minutes} min: termina {(() => { const [h, m] = horario.split(":").map(Number); const t = h * 60 + m + atual.minutes; return `${String(Math.floor(t / 60) % 24).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`; })()}.</p>}
      <label className="agenda-label"><span>Observações<span className="ml-1 font-normal text-text-3"> (opcional)</span></span>
        <textarea className="min-h-[84px] resize-none rounded-sm border border-line bg-surface p-4 text-body font-normal text-text transition placeholder:text-text-3 hover:border-border-strong focus:border-brand focus:shadow-[0_0_0_3px_rgba(196,137,74,0.18)]"
          rows={3} maxLength={500} value={notas} onChange={e => setNotas(e.target.value)} placeholder="Ex.: prefere degradê alto" />
      </label>
    </div>
    {erro && <p role="alert" className="agenda-erro">{erro}</p>}
    <div className="flex flex-col gap-2">
      <Button loading={busy} disabled={!pronto} className="w-full">{edicao ? "Salvar alterações" : "Adicionar à agenda"}</Button>
      <ButtonLink href={voltar} variant="ghost" className="self-center">Voltar sem salvar</ButtonLink>
    </div>
  </form>;
}
