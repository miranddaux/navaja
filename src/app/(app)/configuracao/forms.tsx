"use client";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/Button";
import { ESTILOS, temFoto } from "@/lib/catalog";
import { DEFAULT_CLOSES, DEFAULT_OPENS, brl, parsePrice, weekdays } from "@/lib/agenda";
import { applyDefaultWeek, saveDay, saveLogo, saveService, type Saved } from "@/lib/agenda-client";
import { FotoBarbearia } from "@/components/FotoBarbearia";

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
    className={"relative flex h-6 w-11 shrink-0 items-center rounded-full border px-0.5 transition-colors before:absolute before:-inset-3 before:content-[''] " + (on ? "border-brand-pressed bg-brand" : "border-line bg-surface-3")}>
    <span aria-hidden className={"block size-[18px] rounded-full transition-transform duration-150 " + (on ? "translate-x-5 bg-bg" : "translate-x-0 bg-text-3")} />
  </button>;
}

const campo = "agenda-input min-w-0";

/* ───────── Expediente: 7 dias sempre visíveis ───────── */

export function HoursRow({ shopId, weekday, hours }: { shopId: string; weekday: number; hours?: { opens: string; closes: string } }) {
  const [open, setOpen] = useState(!!hours);
  const [opens, setOpens] = useState(hours?.opens.slice(0, 5) ?? DEFAULT_OPENS);
  const [closes, setCloses] = useState(hours?.closes.slice(0, 5) ?? DEFAULT_CLOSES);
  const { estado, run, erro } = useAutoSave();
  const dia = weekdays[weekday];
  function salvar(o: boolean, a: string, f: string) {
    if (!o) return run(() => saveDay(shopId, { weekday, opens: null, closes: null }));
    if (!a || !f) return;
    if (f <= a) return erro("Feche depois de abrir.");
    run(() => saveDay(shopId, { weekday, opens: a, closes: f }));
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

export function DefaultWeek({ shopId, configured }: { shopId: string; configured: boolean }) {
  const { estado, run } = useAutoSave();
  const router = useRouter();
  return <div className="flex flex-col gap-2">
    <Button variant={configured ? "secondary" : "primary"} className="w-full sm:w-auto"
      onClick={() => run(() => applyDefaultWeek(shopId, DEFAULT_OPENS, DEFAULT_CLOSES), r => { if (r.ok) router.refresh(); })}>
      {configured ? "Refazer: seg–sáb, 09:00 às 19:00" : "Usar seg–sáb, 09:00 às 19:00"}
    </Button>
    {estado.tipo !== "parado" && <Status estado={estado} />}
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

function Chevron({ aberto }: { aberto: boolean }) {
  return <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
    className={"shrink-0 text-text-3 transition-transform duration-200 " + (aberto ? "rotate-180" : "")}><path d="m6 9 6 6 6-6" /></svg>;
}

// Cada serviço é uma linha que abre e fecha: fechada mostra a "pista" (nome, tempo, preço, estado).
function ServiceRow({ shopId, item, open, onToggle }: { shopId: string; item: ServiceItem; open: boolean; onToggle: () => void }) {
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
    run(() => saveService(shopId, { id, name: n, minutes: next.minutes ?? minutes, price: p, active: next.active ?? active, style_id: (next.style ?? style) || null }),
      r => { if (r.ok && r.id) setId(r.id); });
  }
  const precoNum = parsePrice(price);
  const pista = [`${minutes} min`, typeof precoNum === "number" ? brl(precoNum) : null].filter(Boolean).join(" · ");
  const painel = `servico-${item.key}`;
  return <li className={"overflow-hidden rounded-md border bg-surface-1 transition-colors " + (open ? "border-border-strong" : "border-line")}>
    <button type="button" onClick={onToggle} aria-expanded={open} aria-controls={painel}
      className="flex min-h-16 w-full items-center gap-4 px-4 py-3 text-left transition hover:bg-surface active:bg-surface-3">
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className={"truncate text-h4 " + (active ? "text-text" : "text-text-2")}>{name.trim() || "Novo serviço"}</span>
        <span className="truncate text-body-sm text-text-2">{pista}</span>
      </span>
      {!active && <span className="shrink-0 rounded-full border border-line bg-surface-3 px-3 py-1 text-caption text-text-2">Escondido</span>}
      {!open && estado.tipo === "erro" && <span className="shrink-0 text-caption text-error">Erro</span>}
      <Chevron aberto={open} />
    </button>
    <div id={painel} hidden={!open} className="flex flex-col gap-4 border-t border-line p-4">
      <label className="agenda-label min-w-0">Serviço
        <input className={campo} value={name} maxLength={80} autoFocus={open && !item.id} placeholder="Ex.: Pezinho"
          onChange={e => setName(e.target.value)} onBlur={() => salvar({})} />
      </label>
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
      <label className="agenda-label"><span>Estilo da prova virtual<span className="font-normal text-text-3"> (opcional)</span></span>
        <select className={campo} value={style} onChange={e => { setStyle(e.target.value); salvar({ style: e.target.value }); }}>
          <option value="">Nenhum</option>
          {ESTILOS.filter(e => temFoto(e.id) || e.id === style).map(e => <option key={e.id} value={e.id}>{e.nome}</option>)}
        </select>
      </label>
      <div className="flex min-h-6 items-center gap-4">
        <Switch on={active} label={`${name || "Serviço"}: ${active ? "disponível" : "indisponível"} para agendar`}
          onChange={v => { setActive(v); if (id) salvar({ active: v }); }} />
        <span className="text-body-sm flex-1 text-text-2">{active ? "Cliente pode agendar" : "Escondido do cliente"}</span>
        <Status estado={estado} />
      </div>
    </div>
  </li>;
}

const MIN_BUSCA = 9;

export function Servicos({ shopId, inicial }: { shopId: string; inicial: ServiceItem[] }) {
  const [items, setItems] = useState(inicial);
  const [aberto, setAberto] = useState<string | null>(inicial[0]?.key ?? null); // só o primeiro começa aberto
  const [busca, setBusca] = useState("");
  const [criando, setCriando] = useState<string | null>(null);
  const [erro, setErro] = useState("");
  const ja = new Set(items.map(i => i.name.toLowerCase()));
  async function adicionar(m: { name: string; minutes: number; price: number | null }) {
    setCriando(m.name); setErro("");
    try {
      const r = await saveService(shopId, { ...m, active: true });
      if (r.ok) setItems(l => [...l, { key: r.id ?? m.name, id: r.id, ...m, active: true }]);
      else setErro(r.error);
    } catch { setErro("Sem conexão. Tente de novo."); }
    setCriando(null);
  }
  function novo() {
    const key = "novo-" + items.length + "-" + Date.now();
    setBusca("");
    setItems(l => [...l, { key, name: "", minutes: 30, price: null, active: true }]);
    setAberto(key);
  }
  const modelos = MODELOS.filter(m => !ja.has(m.name.toLowerCase()));
  const termo = busca.trim().toLowerCase();
  const visiveis = termo ? items.filter(i => i.name.toLowerCase().includes(termo)) : items;
  return <div className="flex flex-col gap-4">
    {items.length >= MIN_BUSCA && <input type="search" value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar serviço" aria-label="Buscar serviço" className="agenda-input" />}
    {items.length > 0 && <ul className="flex flex-col gap-2">
      {visiveis.map(i => <ServiceRow key={i.key} shopId={shopId} item={i} open={aberto === i.key} onToggle={() => setAberto(aberto === i.key ? null : i.key)} />)}
      {!visiveis.length && <li className="py-4 text-center text-body-sm text-text-2">Nenhum serviço com esse nome.</li>}
    </ul>}
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {modelos.map(m => <Button key={m.name} variant="secondary" loading={criando === m.name} disabled={criando !== null} onClick={() => adicionar(m)}>
          + {m.name} · {m.minutes} min · {brl(m.price)}</Button>)}
        <Button variant="secondary" onClick={novo}>+ Outro serviço</Button>
      </div>
      {erro && <p role="alert" className="agenda-erro">{erro}</p>}
    </div>
  </div>;
}

/* ───────── Foto da barbearia (aparece na página do cliente) ───────── */

export function FotoConfig({ shopId, inicial }: { shopId: string; inicial: string | null }) {
  const router = useRouter();
  // Depois de salvar, atualiza as telas (topo da agenda, página pública) sem precisar recarregar.
  return <FotoBarbearia inicial={inicial} aoSalvar={async url => { const ok = (await saveLogo(shopId, url)).ok; if (ok) router.refresh(); return ok; }} />;
}
