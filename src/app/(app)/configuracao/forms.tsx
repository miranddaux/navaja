"use client";
import { useActionState, useState } from "react";
import { Button } from "@/components/Button";
import { weekdays, type Service } from "@/lib/agenda";
import { saveHours, saveService } from "./actions";

export function ServiceForm({ service }: { service?: Service & { active: boolean } }) {
  const [msg, submit, busy] = useActionState(saveService, "");
  return <form action={submit} className="agenda-card">
    {service && <input type="hidden" name="id" value={service.id} />}
    <label className="agenda-label">Nome do serviço<input className="agenda-input" name="name" defaultValue={service?.name} minLength={2} maxLength={80} required /></label>
    <label className="agenda-label">Duração em minutos<input className="agenda-input" name="minutes" type="number" defaultValue={service?.minutes ?? 30} min={5} max={480} required /></label>
    <label><input name="active" type="checkbox" defaultChecked={service?.active ?? true} /> Disponível para agendar</label>
    <Button size="md" loading={busy}>{service ? "Salvar serviço" : "Adicionar serviço"}</Button>
    <p role="status">{msg}</p>
  </form>;
}

export function HoursForm({ weekday, hours }: { weekday: number; hours?: { opens: string; closes: string } }) {
  const [msg, submit, busy] = useActionState(saveHours, "");
  const [closed, setClosed] = useState(!hours);
  return <form action={submit} className="agenda-card">
    <h3 className="text-h4">{weekdays[weekday]}</h3>
    <input type="hidden" name="weekday" value={weekday} />
    <label><input type="checkbox" name="closed" checked={closed} onChange={e => setClosed(e.target.checked)} /> Fechado</label>
    <div className="grid grid-cols-2 gap-2">
      <label className="agenda-label">Abre às<input className="agenda-input" name="opens" type="time" disabled={closed} required defaultValue={hours?.opens.slice(0,5) ?? "09:00"} /></label>
      <label className="agenda-label">Fecha às<input className="agenda-input" name="closes" type="time" disabled={closed} required defaultValue={hours?.closes.slice(0,5) ?? "18:00"} /></label>
    </div>
    <Button size="md" variant="secondary" loading={busy}>Salvar expediente</Button><p role="status">{msg}</p>
  </form>;
}
