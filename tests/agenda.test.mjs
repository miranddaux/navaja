import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import net from "node:net";
import EmbeddedPostgres from "embedded-postgres";

const owner = randomUUID(),
  stranger = randomUUID();
let cluster, db, anon, barber, other, shop, service, date, start, second;
const guests = [];
async function connect(role, uid) {
  const client = cluster.getPgClient();
  await client.connect();
  guests.push(client);
  if (role) await client.query("set role " + role);
  if (uid) await client.query("select set_config('request.jwt.claim.sub',$1,false)", [uid]);
  return client;
}
async function book(client, at, token = randomUUID(), id = service, slug = "piloto") {
  await client.query("select agenda_book($1,$2,$3,$4,$5,$6)", [
    slug,
    id,
    at,
    "Cliente Teste",
    "5517999999999",
    token,
  ]);
  return token;
}
before(async () => {
  const socket = net.createServer();
  await new Promise((resolve) => socket.listen(0, "127.0.0.1", resolve));
  const port = socket.address().port;
  await new Promise((resolve) => socket.close(resolve));
  cluster = new EmbeddedPostgres({
    databaseDir: await mkdtemp(path.join(tmpdir(), "navaja-pg-")),
    port,
    password: randomUUID(),
    persistent: false,
    autoRehydrateSymlinks: true,
    postgresFlags: ["-c", "listen_addresses=127.0.0.1"],
    onLog() {},
  });
  await cluster.initialise();
  await cluster.start();
  db = await connect();
  // Contrato mínimo que o Supabase fornece fora das migrations do aplicativo.
  await db.query(`create schema auth; create schema extensions; create role anon; create role authenticated;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    grant usage on schema auth to authenticated, anon;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant execute on functions to anon, authenticated;`);
  for (const file of [
    "supabase/bootstrap/agenda-nova.sql",
    "supabase/migrations/20261201000100_agenda.sql",
    "supabase/migrations/20261201000200_catalogo_unico.sql",
    "supabase/migrations/20261201000400_agenda_dono.sql",
    "supabase/migrations/20261202000100_cancelamento_2h.sql",
  ]) {
    await db.query(await readFile(file, "utf8"));
  }
  await db.query("insert into auth.users values ($1), ($2)", [owner, stranger]);
  barber = await connect("authenticated", owner);
  other = await connect("authenticated", stranger);
  anon = await connect("anon");
  shop = (
    await barber.query(
      "insert into barbershops(owner_id,name,slug,whatsapp) values ($1,'Piloto','piloto','5517999999999') returning id",
      [owner],
    )
  ).rows[0].id;
  service = (
    await barber.query(
      "insert into agenda_services(shop_id,name,minutes) values ($1,'Corte',30) returning id",
      [shop],
    )
  ).rows[0].id;
  await barber.query(
    "insert into agenda_hours select $1,d,'09:00'::time,'11:00'::time from generate_series(0,6) d",
    [shop],
  );
  date = (await db.query("select ((now() at time zone 'America/Sao_Paulo')::date + 1)::text as d")).rows[0].d;
  [start, second] = (
    await anon.query("select starts_at from agenda_slots('piloto',$1,$2)", [service, date])
  ).rows.map((r) => r.starts_at);
});
after(async () => {
  await Promise.all(guests.map((c) => c.end()));
  if (cluster) await cluster.stop();
});

test("duas reservas em conexões independentes com intervalos parcialmente sobrepostos", async () => {
  const a = await connect("anon"),
    b = await connect("anon");
  await a.query("begin");
  const token = await book(a, start);
  // O primeiro INSERT está sem commit. A outra sessão vê o horário como livre.
  const pid = b.processID;
  const outcome = book(b, second).then(
    () => null,
    (e) => e,
  );
  let waiting = false;
  try {
    for (let i = 0; i < 100; i++) {
      waiting = (
        await db.query("select wait_event_type = 'Lock' as locked from pg_stat_activity where pid=$1", [pid])
      ).rows[0]?.locked;
      if (waiting) break;
      await new Promise((r) => setTimeout(r, 10));
    }
  } finally {
    await a.query("commit");
  }
  const err = await outcome;
  assert.equal(waiting, true);
  assert.equal(err?.message, "unavailable");
  assert.equal((await barber.query("select id from agenda_bookings")).rowCount, 1);
  await book(anon, start, token); // retry idempotente
  const receipt = (await anon.query("select * from agenda_receipt($1)", [token])).rows[0];
  assert.equal(receipt.cancelled, false);
  assert.deepEqual(Object.keys(receipt).sort(), [
    "cancelled",
    "service_name",
    "shop_name",
    "starts_at",
    "whatsapp",
  ]);
  assert.equal((await anon.query("select agenda_cancel($1) as ok", [token])).rows[0].ok, true);
  assert.ok(
    (
      await anon.query("select 1 from agenda_slots('piloto',$1,$2) where starts_at=$3", [
        service,
        date,
        start,
      ])
    ).rowCount,
  );
});

test("RLS, cancelamento por dono e limites dos horários", async () => {
  await assert.rejects(anon.query("select customer_name from agenda_bookings"), { code: "42501" });
  await assert.rejects(barber.query("select token_hash from agenda_bookings"), { code: "42501" });
  await assert.rejects(anon.query("select agenda_owner_cancel($1)", [randomUUID()]), { code: "42501" });
  assert.equal((await other.query("select id from agenda_services")).rowCount, 0);
  assert.equal((await other.query("select id from agenda_bookings")).rowCount, 0);
  await assert.rejects(other.query("insert into agenda_hours values($1,0,'08:00','22:00')", [shop]), {
    code: "42501",
  });
  assert.equal(
    (await other.query("update agenda_services set active=false where id=$1", [service])).rowCount,
    0,
  );
  await assert.rejects(book(anon, start, randomUUID(), service, "outra"), /unavailable/);
  await assert.rejects(book(anon, new Date(start.valueOf() + 60000)), /unavailable/);
  await assert.rejects(
    anon.query("select agenda_book('piloto',$1,$2,'X','123',$3)", [service, start, randomUUID()]),
    /invalid_input/,
  );
  await assert.rejects(barber.query("update agenda_services set minutes=0 where id=$1", [service]), {
    code: "23514",
  });
  assert.equal(
    (await anon.query("select * from agenda_slots('piloto',$1,current_date+100)", [service])).rowCount,
    0,
  );
  await book(anon, start);
  await book(anon, new Date(start.valueOf() + 30 * 60000)); // adjacência permitida
  const id = (
    await barber.query(
      "select id from agenda_bookings where cancelled_at is null order by starts_at desc limit 1",
    )
  ).rows[0].id;
  assert.equal((await other.query("select agenda_owner_cancel($1) as ok", [id])).rows[0].ok, false);
  assert.equal((await barber.query("select agenda_owner_cancel($1) as ok", [id])).rows[0].ok, true);
  assert.equal((await anon.query("select agenda_cancel($1) as ok", [randomUUID()])).rows[0].ok, false);
  await barber.query("update agenda_services set active=false where id=$1", [service]);
  assert.equal((await anon.query("select * from agenda_slots('piloto',$1,$2)", [service, date])).rowCount, 0);
});

test("outra barbearia pode atender no mesmo horário e o histórico preserva a duração original", async () => {
  const secondShop = (
    await other.query(
      "insert into barbershops(owner_id,name,slug,whatsapp) values ($1,'Segunda','segunda','5517888888888') returning id",
      [stranger],
    )
  ).rows[0].id;
  const secondService = (
    await other.query(
      "insert into agenda_services(shop_id,name,minutes) values ($1,'Barba',15) returning id",
      [secondShop],
    )
  ).rows[0].id;
  const weekday = new Date(date + "T12:00:00Z").getUTCDay();
  await other.query("select agenda_set_hours($1,$2,'09:00','11:00')", [secondShop, weekday]);
  await assert.rejects(
    barber.query("select agenda_set_hours($1,$2,'10:00','12:00')", [secondShop, weekday]),
    { code: "42501" },
  );
  await book(anon, start, randomUUID(), secondService, "segunda");
  const next = new Date(start.valueOf() + 15 * 60000);
  const token = randomUUID();
  await Promise.all([
    book(anon, next, token, secondService, "segunda"),
    book(await connect("anon"), next, token, secondService, "segunda"),
  ]);
  await other.query("update agenda_services set name='Barba longa', minutes=60 where id=$1", [secondService]);
  const rows = (await other.query("select service_name, starts_at, ends_at from agenda_bookings")).rows;
  assert.equal(rows.length, 2);
  assert.ok(rows.every((b) => b.service_name === "Barba" && b.ends_at - b.starts_at === 15 * 60000));
});

test("catálogo único: preço no serviço e semana atômica", async () => {
  const id = (
    await barber.query(
      "insert into agenda_services(shop_id,name,minutes,price,style_id) values ($1,'Degradê',45,45.5,'degrade') returning id",
      [shop],
    )
  ).rows[0].id;
  const cat = (await anon.query("select services from agenda_catalog('piloto')")).rows[0].services;
  const item = cat.find((s) => s.id === id);
  assert.equal(Number(item.price), 45.5);
  assert.equal(item.style_id, "degrade");
  await assert.rejects(barber.query("update agenda_services set price=-1 where id=$1", [id]), { code: "23514" });
  await assert.rejects(barber.query("update agenda_services set style_id='Inválido!' where id=$1", [id]), { code: "23514" });
  await barber.query(
    `select agenda_set_week($1, '[{"weekday":1,"opens":"09:00","closes":"19:00"},{"weekday":2,"opens":"09:00","closes":"19:00"}]')`,
    [shop],
  );
  assert.equal((await barber.query("select 1 from agenda_hours where shop_id=$1", [shop])).rowCount, 2);
  // Dado inválido desfaz a troca inteira.
  await assert.rejects(
    barber.query(`select agenda_set_week($1, '[{"weekday":1,"opens":"20:00","closes":"09:00"}]')`, [shop]),
    { code: "23514" },
  );
  assert.equal((await barber.query("select 1 from agenda_hours where shop_id=$1", [shop])).rowCount, 2);
  // Outra barbearia não consegue apagar nem trocar a semana desta.
  await other.query(`select agenda_set_week($1, '[]')`, [shop]);
  assert.equal((await barber.query("select 1 from agenda_hours where shop_id=$1", [shop])).rowCount, 2);
  assert.equal(await anon.query("select agenda_set_week($1,'[]')", [shop]).then(() => "ok", (e) => e.code), "42501");
});

test("dono adiciona, remarca, conclui e não deixa dois clientes no mesmo horário", async () => {
  const svc = (
    await barber.query(
      "insert into agenda_services(shop_id,name,minutes,price) values ($1,'Corte dono',45,45) returning id",
      [shop],
    )
  ).rows[0].id;
  const t0 = new Date(Date.now() + 5 * 86400000);
  t0.setUTCMinutes(0, 0, 0);
  const t1 = new Date(t0.valueOf() + 3600000);
  const add = async (at, name = "Cliente Balcão", phone = null) =>
    (await barber.query("select agenda_owner_book($1,$2,$3,$4,null) id", [svc, at, name, phone])).rows[0].id;
  const id = await add(t0);
  const row = (await barber.query("select price, phone, ends_at - starts_at as dur from agenda_bookings where id=$1", [id])).rows[0];
  assert.equal(Number(row.price), 45);
  assert.equal(row.phone, null);
  // Mesmo horário, outro cliente: recusado pela constraint.
  await assert.rejects(add(new Date(t0.valueOf() + 15 * 60000), "Outro"), { message: /unavailable/ });
  // Remarcar para horário ocupado é recusado e nada muda.
  const second = await add(t1, "Segundo");
  await assert.rejects(
    barber.query("select agenda_owner_update($1,$2,$3,'Cliente Balcão',null)", [id, t1, svc]),
    { message: /unavailable/ },
  );
  assert.equal((await barber.query("select starts_at from agenda_bookings where id=$1", [id])).rows[0].starts_at.valueOf(), t0.valueOf());
  // Remarcar para horário livre mantém a duração e grava a observação.
  const t2 = new Date(t0.valueOf() + 2 * 3600000);
  assert.equal((await barber.query("select agenda_owner_update($1,$2,$3,'Cliente Balcão','gosta de degradê') ok", [id, t2, svc])).rows[0].ok, true);
  const moved = (await barber.query("select starts_at, ends_at, notes from agenda_bookings where id=$1", [id])).rows[0];
  assert.equal(moved.ends_at - moved.starts_at, 45 * 60000);
  assert.equal(moved.notes, "gosta de degradê");
  // Concluir só depois do início: horário futuro é recusado (retorna false).
  assert.equal((await barber.query("select agenda_owner_set_status($1,'completed') ok", [id])).rows[0].ok, false);
  // Horário que já começou pode ser concluído, marcado como falta e reaberto.
  await db.query("alter table agenda_bookings disable trigger all");
  await db.query("update agenda_bookings set starts_at = now() - interval '2 hours', ends_at = now() - interval '75 minutes' where id=$1", [second]);
  await db.query("alter table agenda_bookings enable trigger all");
  assert.equal((await barber.query("select agenda_owner_set_status($1,'completed') ok", [second])).rows[0].ok, true);
  assert.equal((await barber.query("select agenda_owner_set_status($1,'no_show') ok", [second])).rows[0].ok, true);
  const state = (await barber.query("select completed_at, no_show_at from agenda_bookings where id=$1", [second])).rows[0];
  assert.equal(state.completed_at, null);
  assert.ok(state.no_show_at);
  assert.equal((await barber.query("select agenda_owner_set_status($1,'open') ok", [second])).rows[0].ok, true);
  // Outra barbearia e anônimo não mexem nesta agenda.
  assert.equal((await other.query("select agenda_owner_set_status($1,'completed') ok", [second])).rows[0].ok, false);
  assert.equal((await other.query("select agenda_owner_update($1,$2,$3,'X Y',null) ok", [id, t2, svc]).catch(() => ({ rows: [{ ok: false }] }))).rows[0].ok, false);
  assert.equal(await anon.query("select agenda_owner_book($1,$2,'Fulano')", [svc, t0]).then(() => "ok", (e) => e.code), "42501");
});

test("cliente só cancela com mais de 2 horas de antecedência; o barbeiro cancela até o início", async () => {
  const dono2 = randomUUID();
  await db.query("insert into auth.users values ($1)", [dono2]);
  const loja = (await db.query("insert into barbershops(owner_id,name,slug,whatsapp) values ($1,'Prazo','prazo','5517999999999') returning id", [dono2])).rows[0].id;
  const svc = (await db.query("insert into agenda_services(shop_id,name,minutes) values ($1,'Corte',30) returning id", [loja])).rows[0].id;
  const novo = async (minutosAteOInicio) => {
    const token = randomUUID();
    const inicio = new Date(Date.now() + minutosAteOInicio * 60000);
    const id = (await db.query(
      "insert into agenda_bookings(shop_id,service_id,service_name,starts_at,ends_at,customer_name,phone,token_hash) values ($1,$2,'Corte',$3,$4,'Cliente Prazo','5517999999999',sha256(uuid_send($5::uuid))) returning id",
      [loja, svc, inicio, new Date(inicio.valueOf() + 30 * 60000), token]).then(r => r.rows)).at(0).id;
    return { token, id };
  };
  const perto = await novo(90);
  assert.equal((await anon.query("select agenda_cancel($1) ok", [perto.token])).rows[0].ok, false, "faltando 1h30 o cliente não cancela");
  const longe = await novo(24 * 60 + 600);
  assert.equal((await anon.query("select agenda_cancel($1) ok", [longe.token])).rows[0].ok, true, "faltando mais de 2h o cliente cancela");
  const dono = await connect("authenticated", dono2);
  assert.equal((await dono.query("select agenda_owner_cancel($1) ok", [perto.id])).rows[0].ok, true, "o barbeiro cancela mesmo faltando pouco");
});
