// A agenda precisa consultar disponibilidade atual. Nenhuma resposta com dados
// pessoais é armazenada pelo service worker.
self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(
    fetch(event.request).catch(
      () =>
        new Response(
          '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Navaja</title><h1>Sem conexão</h1><p>Reconecte-se e atualize para consultar a agenda.</p></html>',
          {
            status: 503,
            headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
          },
        ),
    ),
  );
});
