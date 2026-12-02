"use client";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/Button";
import { ESTILOS, temFoto } from "@/lib/catalog";
import { DEFAULT_CLOSES, DEFAULT_OPENS, brl, parsePrice, weekdays } from "@/lib/agenda";
import { applyDefaultWeek, saveDay, saveService, type Saved } from "./actions";

type Estado = { tipo: "parado" | "salvando" | "salvo" | "erro"; msg?: string };

/** Salvamento automático: o usuário só edita; o estado fica visível ao lado. */
function useAutoSave() {
  const [estado, setEstado] = useState<Estado>({ tipo: "parado" });
  const [, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  function run(job: () => Promise<Saved>, depois?: (r: Saved) => void) {
    clearTimeout(timer.current);
    setEstado({ tipo: "salvando" });
    startTransition(async () => {
      try {
        const r = await job();
        setEstado(r.ok ? { tipo: "salvo" } : { tipo: "erro", msg: r.error });
        depois?.(r);
        if (r.ok) timer.current = setTimeout(() => setEstado({ tipo: "parado" }), 2500);
      } catch {
        setEstado({ tipo: "erro", msg: "Sem conexão. Tente de novo." });
      }
    });
  }
  return { estado, run, erro: (msg: string) => setEstado({ tipo: "erro", msg }) };
}

function Status({ estado }: { estado: Estado }) {
  return <span role="status" aria-live="polite" className={"min-h-4 text-caption " + (estado.tipo === "erro" ? "text-error" : estado.tipo === "salvo" ? "text-ok" : "text-text-3")}>
    {estado.tipo === "salvando" ? "Salvando…" : estado.tipo === "salvo" ? "Salvo ✓" : estado.tipo === "erro" ? estado.msg : ""}
  </span>;
}

function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
    className={"relative h-6 w-11 shrink-0 rounded-full border transition before:absolute before:-inset-3 before:content-[''] " + (on ? "border-brand-pressed bg-brand" : "border-line bg-surface-3")}>
    <span aria-hidden className={"absolute top-0.5 size-5 rounded-full transition-all " + (on ? "left-[22px] bg-bg" : "left-0.5 bg-text-3")} />
  </button>;
}

const campo = "agenda-input min-w-0";

/* ───────── Expediente: 7 dias sempre visíveis ───────── */

export function HoursRow({ weekday, hours }: { weekday: number; hours?: { opens: string; closes: string } }) {
  const [open, setOpen] = useState(!!hours);
  const [opens, setOpens] = useState(hours?.opens.slice(0, 5) ?? DEFAULT_OPENS);
  const [closes, setCloses] = useState(hours?.closes.slice(0, 5) ?? DEFAULT_CLOSES);
  const { estado, run, erro } = useAutoSave();
  const dia = weekdays[weekday];
  function salvar(o: boolean, a: string, f: string) {
    if (!o) return run(() => saveDay({ weekday, opens: null, closes: null }));
    if (!a || !f) return;
    if (f <= a) return erro("Feche depois de abrir.");
    run(() => saveDay({ weekday, opens: a, closes: f }));
  }
  return <li className="flex flex-col gap-2 rounded-md border border-line bg-surface-1 p-4">
    <div className="flex min-h-6 items-center gap-4">
      <Switch on={open} label={`${dia}: ${open ? "aberto" : "fechado"}`} onChange={v => { setOpen(v); salvar(v, opens, closes); }} />
      <span className="text-card flex-1 font-semibold text-text">{dia}</span>
      {open ? <Status estado={estado} /> : <span className="text-caption text-text-3">{estado.tipo === "parado" || estado.tipo === "salvo" ? "Fechado" : <Status estado={estado} />}</span>}
    </div>
    {open && <div className="grid grid-cols-2 gap-2">
      <label className="agenda-label">Abre<input className={campo} type="time" value={opens} onChange={e => { setOpens(e.target.value); salvar(true, e.target.value, closes); }} /></label>
      <label className="agenda-label">Fecha<input className={campo} type="time" value={closes} onChange={e => { setCloses(e.target.value); salvar(true, opens, e.target.value); }} /></label>
    </div>}
  </li>;
}

export function DefaultWeek({ configured }: { configured: boolean }) {
  const { estado, run } = useAutoSave();
  const router = useRouter();
  const [done, setDone] = useState(false);
  return <div className="flex flex-col gap-2">
    <Button variant={configured ? "secondary" : "primary"} className="w-full sm:w-auto"
      onClick={() => run(() => applyDefaultWeek(DEFAULT_OPENS, DEFAULT_CLOSES), r => { if (r.ok) { setDone(true); router.refresh(); } })}>
      {configured ? "Refazer: seg–sáb, 09:00 às 19:00" : "Usar seg–sáb, 09:00 às 19:00"}
    </Button>
    {!done && estado.tipo === "parado" && !configured && <p className="text-caption text-text-3">Um toque e a semana fica pronta. Depois ajuste o que precisar.</p>}
    <Status estado={estado} />
  </div>;
}

/* ───────── Serviços: lista editável na própria linha ───────── */

export type ServiceItem = { key: string; id?: string; name: string; minutes: number; price: number | null; active: boolean; style_id?: string | null };
const DURACOES = [15, 20, 30, 40, 45, 60, 75, 90, 120, 150, 180];
export const MODELOS = [
  { name: "Corte", minutes: 45, price: 45 },
  { name: "Barba", minutes: 30, price: 35 },
  { name: "Corte + barba", minutes: 75, price: 70 },
] as const;

function ServiceRow({ item, autoFocus }: { item: ServiceItem; autoFocus?: boolean }) {
  const [id, setId] = useState(item.id);
  const [name, setName] = useState(item.name);
  const [minutes, setMinutes] = useState(item.minutes);
  const [price, setPrice] = useState(item.price === null ? "" : String(item.price).replace(".", ","));
  const [active, setActive] = useState(item.active);
  const [style, setStyle] = useState(item.style_id ?? "");
  const { estado, run, erro } = useAutoSave();
  function salvar(next: { name?: string; minutes?: number; price?: string; active?: boolean; style?: string }) {
    const n = (next.name ?? name).trim();
    const p = parsePrice(next.price ?? price);
    if (n.length < 2) return id ? erro("O nome precisa ter ao menos 2 letras.") : undefined;
    if (p === undefined) return erro("Preço: use só números, como 45 ou 45,50.");
    run(() => saveService({ id, name: n, minutes: next.minutes ?? minutes, price: p, active: next.active ?? active, style_id: (next.style ?? style) || null }),
      r => { if (r.ok && r.id) setId(r.id); });
  }
  return <li className={"agenda-card gap-4 " + (active ? "" : "opacity-70")}>
    <div className="flex items-start gap-4">
      <label className="agenda-label min-w-0 flex-1">Serviço
        <input className={campo} value={name} maxLength={80} autoFocus={autoFocus} placeholder="Ex.: Pezinho"
          onChange={e => setName(e.target.value)} onBlur={() => salvar({})} />
      </label>
    </div>
    <div className="grid grid-cols-2 gap-2">
      <label className="agenda-label">Duração
        <select className={campo} value={minutes} onChange={e => { const v = Number(e.target.value); setMinutes(v); salvar({ minutes: v }); }}>
          {[...new Set([...DURACOES, minutes])].sort((a, b) => a - b).map(m => <option key={m} value={m}>{m} min</option>)}
        </select>
      </label>
      <label className="agenda-label">Preço (R$)
        <input className={campo} inputMode="decimal" value={price} placeholder="Opcional" maxLength={9}
          onChange={e => setPrice(e.target.value)} onBlur={() => salvar({})} />
      </label>
    </div>
    <label className="agenda-label">Estilo da prova virtual <span className="font-normal text-text-3">(opcional)</span>
      <select className={campo} value={style} onChange={e => { setStyle(e.target.value); salvar({ style: e.target.value }); }}>
        <option value="">Nenhum</option>
        {ESTILOS.filter(e => temFoto(e.id) || e.id === style).map(e => <option key={e.id} value={e.id}>{e.nome}</option>)}
      </select>
      <span className="text-caption font-normal text-text-3">Quando o cliente vem da prova virtual, este serviço já vem selecionado e o preço vale para o estilo.</span>
    </label>
    <div className="flex min-h-6 items-center gap-4">
      <Switch on={active} label={`${name || "Serviço"}: ${active ? "disponível" : "indisponível"} para agendar`}
        onChange={v => { setActive(v); if (id) salvar({ active: v }); }} />
      <span className="text-body-sm flex-1 text-text-2">{active ? "Cliente pode agendar" : "Escondido do cliente"}</span>
      <Status estado={estado} />
    </div>
  </li>;
}

export function Servicos({ inicial }: { inicial: ServiceItem[] }) {
  const [items, setItems] = useState(inicial);
  const [criando, setCriando] = useState<string | null>(null);
  const [erro, setErro] = useState("");
  const ja = new Set(items.map(i => i.name.toLowerCase()));
  async function adicionar(m: { name: string; minutes: number; price: number | null }) {
    setCriando(m.name); setErro("");
    try {
      const r = await saveService({ ...m, active: true });
      if (r.ok) setItems(l => [...l, { key: r.id ?? m.name, id: r.id, ...m, active: true }]);
      else setErro(r.error);
    } catch { setErro("Sem conexão. Tente de novo."); }
    setCriando(null);
  }
  const modelos = MODELOS.filter(m => !ja.has(m.name.toLowerCase()));
  return <div className="flex flex-col gap-4">
    {items.length > 0 && <ul className="flex flex-col gap-4">{items.map((i, n) => <ServiceRow key={i.key} item={i} autoFocus={!i.id && n === items.length - 1} />)}</ul>}
    <div className="flex flex-col gap-2">
      <p className="text-body-sm text-text-2">{items.length ? "Adicionar com um toque:" : "Comece com um toque:"}</p>
      <div className="flex flex-wrap gap-2">
        {modelos.map(m => <Button key={m.name} variant="secondary" loading={criando === m.name} disabled={criando !== null} onClick={() => adicionar(m)}>
          + {m.name} · {m.minutes} min · {brl(m.price)}</Button>)}
        <Button variant="secondary" onClick={() => setItems(l => [...l, { key: "novo-" + l.length + "-" + Date.now(), name: "", minutes: 30, price: null, active: true }])}>+ Outro serviço</Button>
      </div>
      {erro && <p role="alert" className="agenda-erro">{erro}</p>}
    </div>
  </div>;
}
