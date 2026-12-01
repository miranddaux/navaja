import { chromium, test, expect, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { dayInShop, offsetDay, weekdays } from "../../src/lib/agenda";

test("OTP, configuração, reserva pública, atendimento manual e cancelamentos", async ({
  page,
  browser,
  request,
  baseURL,
}) => {
  const mailbox = process.env.TEST_MAILPIT_URL || "http://127.0.0.1:54324";
  const loopback = (s: string) => ["localhost", "127.0.0.1", "[::1]"].includes(new URL(s).hostname);
  if (!baseURL || !loopback(baseURL) || !loopback(mailbox))
    throw new Error("Use o aplicativo e Mailpit locais de teste.");
  const slug = "piloto-" + randomUUID().slice(0, 8);
  const email = slug + "@example.test";
  const day = offsetDay(dayInShop(), 2);
  const weekday = weekdays[new Date(day + "T12:00:00Z").getUTCDay()];
  await page.goto("/agenda");
  await page.getByLabel("Seu e-mail").fill(email);
  await page.getByRole("button", { name: "Receber código" }).click();
  await expect(page.getByLabel("Código de 6 números")).toBeVisible();
  let code = "";
  await expect
    .poll(
      async () => {
        const res = await request.get(mailbox + "/api/v1/search", { params: { query: "to:" + email } });
        const id = (await res.json()).messages?.[0]?.ID;
        if (!id) return false;
        const letter = await (await request.get(mailbox + "/api/v1/message/" + id)).json();
        code = (letter.Text || letter.HTML).match(/\b\d{6}\b/)?.[0] || "";
        return Boolean(code);
      },
      { timeout: 20_000 },
    )
    .toBe(true);
  await page.getByLabel("Código de 6 números").fill(code);
  await page.getByLabel("Nome da barbearia").fill("Piloto local");
  await page.getByLabel("Endereço do seu link").fill(slug);
  await page.getByLabel("Seu WhatsApp").fill("17999998888");
  await page.getByRole("button", { name: "Criar barbearia" }).click();
  await expect(page.getByRole("heading", { name: "Agenda diária" })).toBeVisible();
  await page.getByRole("link", { name: "Serviços e expediente", exact: true }).click();
  const service = page
    .locator("form")
    .filter({ has: page.getByRole("button", { name: "Adicionar serviço" }) });
  await service.getByLabel("Nome do serviço").fill("Corte piloto");
  await service.getByLabel("Duração em minutos").fill("30");
  await service.getByRole("button").click();
  await expect(page.locator("summary").filter({ hasText: "Corte piloto" })).toBeVisible();
  const hours = page.locator("details").filter({ has: page.locator("summary", { hasText: weekday }) });
  await hours.locator("summary").click();
  await hours.getByLabel("Fechado").uncheck();
  await hours.getByRole("button", { name: "Salvar expediente" }).click();
  await expect(hours.locator("summary")).toContainText("09:00");

  const guest = await browser.newContext({ baseURL, viewport: { width: 360, height: 800 } });
  try {
    const client = await guest.newPage();
    const fillBooking = async (p: Page, time: string, name: string) => {
      await p.getByLabel("Dia", { exact: true }).fill(day);
      await p.getByText(time, { exact: true }).click();
      await p.getByLabel("Nome do cliente").fill(name);
      await p.getByLabel("WhatsApp com DDD").fill("17988887777");
      await p.getByRole("button", { name: "Confirmar agendamento" }).click();
    };
    await client.goto("/b/" + slug);
    await fillBooking(client, "09:00", "Primeiro Cliente");
    await expect(client.getByRole("heading", { name: "Agendamento confirmado" })).toBeVisible();
    await expect(client.getByRole("link", { name: "Conversar pelo WhatsApp" })).toHaveAttribute(
      "href",
      /^https:\/\/wa\.me\/5517/,
    );
    await client.reload();
    await expect(client.getByRole("heading", { name: "Agendamento confirmado" })).toBeVisible();
    const agendaResponse = await page.goto("/agenda?dia=" + day);
    expect(agendaResponse?.headers()["cache-control"]).toContain("no-store");
    await expect(page.getByRole("heading", { name: "Primeiro Cliente" })).toBeVisible();
    await page.getByRole("link", { name: "Novo agendamento" }).click();
    await expect(page.getByText("09:30", { exact: true })).toBeVisible();
    await expect(page.getByText("09:15", { exact: true })).toHaveCount(0);
    await fillBooking(page, "09:30", "Cliente Manual");
    const manual = page.locator("article").filter({ hasText: "Cliente Manual" });
    await manual.getByRole("button", { name: "Cancelar", exact: true }).click();
    await manual.getByRole("button", { name: "Sim, cancelar horário" }).click();
    await expect(manual).toContainText("Cancelado");
    await client.getByRole("button", { name: "Cancelar reserva" }).click();
    await client.getByRole("button", { name: "Sim, cancelar" }).click();
    await expect(client.getByRole("heading", { name: "Reserva cancelada" })).toBeVisible();
    await client.goto("/b/" + slug);
    await client.getByLabel("Dia", { exact: true }).fill(day);
    await expect(client.getByText("09:00", { exact: true })).toBeVisible();
  } finally {
    await guest.close();
  }
});

test("PWA tem manifesto instalável e abre orientação offline sem guardar dados da agenda", async ({
  baseURL,
}) => {
  // A instalação é bloqueada pelo próprio Chromium em contextos anônimos.
  const context = await chromium.launchPersistentContext("", {
    baseURL,
    executablePath: process.env.TEST_CHROMIUM,
  });
  try {
    const page = await context.newPage();
    await page.goto("/login");
    const registration = await page.evaluate(
      async () => (await navigator.serviceWorker.ready).active?.scriptURL,
    );
    expect(registration).toMatch(/\/sw\.js$/);
    await page.reload();
    const cdp = await context.newCDPSession(page);
    const manifest = await cdp.send("Page.getAppManifest");
    expect(manifest.errors).toEqual([]);
    expect(JSON.parse(manifest.data!)).toMatchObject({ start_url: "/agenda", display: "standalone" });
    const result = await cdp.send("Page.getInstallabilityErrors");
    expect(result.installabilityErrors).toEqual([]);
    await context.setOffline(true);
    await page.goto("/agenda");
    await expect(page.getByRole("heading", { name: "Sem conexão" })).toBeVisible();
    expect(await page.evaluate(() => caches.keys())).toEqual([]);
  } finally {
    await context.close();
  }
});
