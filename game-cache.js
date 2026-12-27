self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (
    !new URL(req.url).pathname.includes("/play/") ||
    req.headers.has("X-Game-Update")
  )
    return;
  e.stopImmediatePropagation();
  e.respondWith(
    (async () => {
      const cache = await caches.open("paradise-play-1.2.0");
      const r = await cache.match(req.url);
      if (!r) return fetch(req);
      const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.get("range") || "");
      if (!range) return r;
      const b = await r.blob(),
        s = Number(range[1]),
        end = range[2] ? Math.min(+range[2], b.size - 1) : b.size - 1;
      return s > end
        ? new Response(null, { status: 416 })
        : new Response(b.slice(s, end + 1), {
            status: 206,
            headers: {
              "Content-Type": "audio/mpeg",
              "Content-Length": String(end - s + 1),
              "Content-Range": "bytes " + s + "-" + end + "/" + b.size,
              "Accept-Ranges": "bytes",
            },
          });
    })(),
  );
});
