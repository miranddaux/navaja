import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import net from "node:net";
import EmbeddedPostgres from "embedded-postgres";
import { montar } from "../scripts/montar-novo-projeto.mjs";

const dono = randomUUID(), admin = randomUUID();
let cluster, db, barber, anon, shop;
const clientes = [];
async function conectar(role, uid) {
  const c = cluster.getPgClient();
  await c.connect();
  clientes.push(c);
  if (role) await c.query("set role " + role);
  if (uid) await c.query("select set_config('request.jwt.claim.sub',$1,false)", [uid]);
  return c;
}
const erro = (p) => p.then(() => "ok", (e) => e.message.split("\n")[0]);

before(async () => {
  const s = net.createServer();
  await new Promise((r) => s.listen(0, "127.0.0.1", r));
  const port = s.address().port;
  await new Promise((r) => s.close(r));
  cluster = new EmbeddedPostgres({ databaseDir: await mkdtemp(path.join(tmpdir(), "navaja-novo-")), port, password: randomUUID(),
    persistent: false, autoRehydrateSymlinks: true, postgresFlags: ["-c", "listen_addresses=127.0.0.1"], onLog() {} });
  await cluster.initialise();
  await cluster.start();
  db = await conectar();
  // Contrato do Supabase novo: roles, schema auth e os privilégios PADRÃO generosos que ele concede.
  await db.query(`create schema auth; create schema extensions; create role anon; create role authenticated;
    create table auth.users(id uuid primary key, email text);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    grant usage on schema auth to authenticated, anon; grant usage on schema public to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant all on functions to anon, authenticated;
    alter default privileges in schema public grant all on sequences to anon, authenticated;`);
  await db.query(await montar());
  await db.query("insert into auth.users values ($1,'dono@teste.dev'), ($2,'admin@teste.dev')", [dono, admin]);
  barber = await conectar("authenticated", dono);
  anon = await conectar("anon");
  shop = (await barber.query("insert into barbershops(owner_id,name,slug,whatsapp) values ($1,'Piloto','piloto','5517999999999') returning id", [dono])).rows[0].id;
});
after(async () => { for (const c of clientes) await c.end().catch(() => {}); await cluster?.stop(); });

test("o arquivo único está em dia com os arquivos de origem", async () => {
  assert.equal(await readFile("supabase/novo-projeto/schema-completo.sql", "utf8"), await montar(), "rode: node scripts/montar-novo-projeto.mjs");
});

test("carteira nasce com a barbearia e a geração debita, devolve e respeita a trava de 10 s", async () => {
  const w = () => db.query("select balance from credit_wallets where barbershop_id=$1", [shop]).then((r) => r.rows[0].balance);
  assert.equal(await w(), 15);
  const id = (await barber.query("select iniciar_geracao($1,'nevou','h1') id", [shop])).rows[0].id;
  assert.equal(await w(), 14);
  assert.match(await erro(barber.query("select iniciar_geracao($1,'nevou','h2')", [shop])), /muito_rapido/);
  await barber.query("select concluir_geracao($1,false)", [id]);
  assert.equal(await w(), 15, "falha devolve o crédito");
  await db.query("update credit_wallets set balance=0 where barbershop_id=$1", [shop]);
  await db.query("update generations set created_at = now() - interval '1 minute'");
  assert.match(await erro(barber.query("select iniciar_geracao($1,'nevou','h3')", [shop])), /sem_saldo/);
  await db.query("update credit_wallets set balance=15 where barbershop_id=$1", [shop]);
});

test("QR do cliente: 1 simulação por WhatsApp e pendente travado devolve o crédito", async () => {
  const qr = (zap) => anon.query("select iniciar_geracao_qr('piloto','nevou','h','Maria','" + zap + "',true) id");
  const w = () => db.query("select balance from credit_wallets where barbershop_id=$1", [shop]).then((r) => r.rows[0].balance);
  const antes = await w();
  const id = (await qr("17988887777")).rows[0].id;
  assert.equal(await w(), antes - 1);
  assert.match(await erro(qr("17988887777")), /whatsapp_ja_usou/);
  await db.query("update generations set created_at = now() - interval '5 minutes' where id=$1", [id]);
  await qr("17977776666"); // iniciar_geracao_qr chama liberar_pendentes: o pendente antigo volta como falha e devolve 1
  assert.equal((await db.query("select status from generations where id=$1", [id])).rows[0].status, "failed");
  assert.equal(await w(), antes - 1, "−1 da nova, +1 devolvido da antiga");
});

test("painel do dono só abre para quem está em platform_admins", async () => {
  const outro = await conectar("authenticated", admin);
  assert.match(await erro(outro.query("select painel_dono()")), /sem_permissao/);
  await db.query("insert into platform_admins values ($1)", [admin]);
  const j = (await outro.query("select painel_dono() p")).rows[0].p;
  assert.equal(j.teto, 40);
  assert.equal(j.custo_centavos, 25);
  assert.equal((await outro.query("select eh_dono() v")).rows[0].v, true);
  assert.equal((await barber.query("select eh_dono() v")).rows[0].v, false);
});

test("permissões: anônimo só abre o que o link público usa e ninguém tem TRUNCATE", async () => {
  for (const f of ["liberar_pendentes()", "iniciar_geracao('" + shop + "','a','b')", "painel_dono()", "eh_dono()", "criar_carteira()"])
    assert.match(await erro(anon.query("select " + f)), /permission denied/, f);
  assert.match(await erro(barber.query("select liberar_pendentes()")), /permission denied/);
  assert.equal(await erro(anon.query("select barbearia_publica('piloto')")), "ok");
  assert.equal(await erro(anon.query("select agenda_catalog('piloto')")), "ok");
  for (const t of ["barbershops", "credit_wallets", "generations", "interessados", "platform_admins", "precos_estilos", "app_settings", "agenda_services", "agenda_hours", "agenda_bookings"])
    for (const r of ["anon", "authenticated"])
      for (const p of ["TRUNCATE", "REFERENCES", "TRIGGER"])
        assert.equal((await db.query("select has_table_privilege($1,$2,$3) v", [r, "public." + t, p])).rows[0].v, false, `${r} ${p} ${t}`);
  assert.match(await erro(anon.query("select * from barbershops")), /permission denied/);
  assert.match(await erro(barber.query("select * from platform_admins")), /permission denied/);
  assert.match(await erro(barber.query("select * from app_settings")), /permission denied/);
  // Objeto novo já nasce fechado.
  await db.query("create table public.tmp_novo(x int)");
  assert.equal((await db.query("select has_table_privilege('anon','public.tmp_novo','SELECT') v")).rows[0].v, false);
});

test("a agenda continua protegida: dois clientes no mesmo horário são recusados", async () => {
  const svc = (await barber.query("insert into agenda_services(shop_id,name,minutes,price) values ($1,'Corte',45,45) returning id", [shop])).rows[0].id;
  const t = new Date(Date.now() + 3 * 86400000); t.setUTCMinutes(0, 0, 0);
  await barber.query("select agenda_owner_book($1,$2,'Ana',null,null)", [svc, t]);
  assert.match(await erro(barber.query("select agenda_owner_book($1,$2,'Bia',null,null)", [svc, new Date(t.valueOf() + 15 * 60000)])), /unavailable/);
});
