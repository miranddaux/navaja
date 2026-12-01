"use client";
import { useActionState, useState } from "react";
import { Button } from "@/components/Button";
import { weekdays, type Service } from "@/lib/agenda";
import { saveHours, saveService } from "./actions";

const marcar = "flex min-h-10 items-center gap-3 text-body";

export function ServiceForm({ service }: { service?: Service & { active: boolean } }) {
  const [msg, submit, busy] = useActionState(saveService, "");
  return <form action={submit} className="agenda-card">
    {service && <input type="hidden" name="id" value={service.id} />}
    <label className="agenda-label">Nome do serviço<input className="agenda-input" name="name" defaultValue={service?.name} minLength={2} maxLength={80} required /></label>
    <label className="agenda-label">Duração em minutos<input className="agenda-input" name="minutes" type="number" inputMode="numeric" defaultValue={service?.minutes ?? 30} min={5} max={480} required /></label>
    <label className={marcar}><input className="size-5" name="active" type="checkbox" defaultChecked={service?.active ?? true} /> Disponível para agendar</label>
    <Button loading={busy}>{service ? "Salvar serviço" : "Adicionar serviço"}</Button>
    {msg && <p role="status" className="text-body-sm text-text-2">{msg}</p>}
  </form>;
}

export function HoursForm({ weekday, hours }: { weekday: number; hours?: { opens: string; closes: string } }) {
  const [msg, submit, busy] = useActionState(saveHours, "");
  const [closed, setClosed] = useState(!hours);
  return <form action={submit} className="agenda-card">
    <h3 className="text-h4">{weekdays[weekday]}</h3>
    <input type="hidden" name="weekday" value={weekday} />
    <label className={marcar}><input className="size-5" type="checkbox" name="closed" checked={closed} onChange={e => setClosed(e.target.checked)} /> Fechado</label>
    <div className="grid grid-cols-2 gap-2">
      <label className="agenda-label">Abre às<input className="agenda-input disabled:opacity-40" name="opens" type="time" disabled={closed} required defaultValue={hours?.opens.slice(0,5) ?? "09:00"} /></label>
      <label className="agenda-label">Fecha às<input className="agenda-input disabled:opacity-40" name="closes" type="time" disabled={closed} required defaultValue={hours?.closes.slice(0,5) ?? "18:00"} /></label>
    </div>
    <Button variant="secondary" loading={busy}>Salvar expediente</Button>
    {msg && <p role="status" className="text-body-sm text-text-2">{msg}</p>}
  </form>;
}
