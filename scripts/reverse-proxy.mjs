// Zero-dependency reverse proxy for the single-container deployment
// (PLAN §2.4.1). Listens on $PORT (platform-assigned, default 3000) and
// splits by path prefix:
//   /boo-board/* -> boo-board on 127.0.0.1:3001 (path unchanged; the app's
//                  Next.js basePath is /boo-board)
//   /cauldron/*  -> cauldron on 127.0.0.1:3002 (basePath /cauldron)
//   /boo-board/healthz and /cauldron/healthz are rewritten to each app's
//   /boo-board/api/healthz and /cauldron/api/healthz — the apps serve every
//   route under their own basePath, so the bare /api/healthz would 404.
//   /            -> tiny landing page linking to both apps.
// Anything else -> 404.
import http from "node:http";

const PORT = Number(process.env.PORT ?? 3000);
const UPSTREAMS = {
  "boo-board": process.env.BOO_BOARD_UPSTREAM ?? "http://127.0.0.1:3001",
  cauldron: process.env.CAULDRON_UPSTREAM ?? "http://127.0.0.1:3002",
};

function route(pathname) {
  // The apps serve their API under their own basePath (Next.js prefixes
  // every route, including /api/*), so the plan's /boo-board/healthz maps
  // to the boo-board app's /boo-board/api/healthz — NOT to /api/healthz,
  // which the app answers with 404.
  if (pathname === "/boo-board/healthz") {
    return { upstream: UPSTREAMS["boo-board"], path: "/boo-board/api/healthz" };
  }
  if (pathname === "/cauldron/healthz") {
    return { upstream: UPSTREAMS.cauldron, path: "/cauldron/api/healthz" };
  }
  if (pathname === "/boo-board" || pathname.startsWith("/boo-board/")) {
    return { upstream: UPSTREAMS["boo-board"], path: pathname };
  }
  if (pathname === "/cauldron" || pathname.startsWith("/cauldron/")) {
    return { upstream: UPSTREAMS.cauldron, path: pathname };
  }
  return null;
}

const LANDING = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Skeleton Key</title></head>
<body style="font-family:system-ui,sans-serif;background:#09090b;color:#f4f4f5;margin:0;padding:4rem 1.5rem">
<main style="max-width:40rem;margin:0 auto">
<h1>Skeleton Key</h1>
<p>Spec-driven minimal full-stack scaffold. Two demo apps in one container:</p>
<ul>
<li><a style="color:#c084fc" href="/boo-board/">Boo Board</a> — public message wall</li>
<li><a style="color:#6ee7b7" href="/cauldron/">Cauldron</a> — CSV data dashboard</li>
</ul>
</main></body></html>
`;

const server = http.createServer((req, res) => {
  const started = Date.now();
  let url;
  try {
    url = new URL(req.url ?? "/", "http://proxy");
  } catch {
    res.writeHead(400, { "content-type": "text/plain" });
    res.end("bad request\n");
    return;
  }

  if (url.pathname === "/") {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    res.end(LANDING);
    console.log(`${req.method} ${url.pathname} -> 200 landing ${Date.now() - started}ms`);
    return;
  }

  const target = route(url.pathname);
  if (target === null) {
    res.writeHead(404, { "content-type": "text/plain" });
    res.end("not found\n");
    console.log(`${req.method} ${url.pathname} -> 404 ${Date.now() - started}ms`);
    return;
  }

  const upstream = new URL(target.upstream);
  const headers = { ...req.headers, host: upstream.host };
  delete headers.connection;
  const proxyReq = http.request(
    {
      hostname: upstream.hostname,
      port: Number(upstream.port),
      path: target.path + url.search,
      method: req.method,
      headers,
      timeout: 30_000,
    },
    (proxyRes) => {
      res.writeHead(proxyRes.statusCode ?? 502, proxyRes.headers);
      proxyRes.pipe(res);
      proxyRes.on("end", () => {
        console.log(
          `${req.method} ${url.pathname} -> ${target.upstream}${target.path} ${proxyRes.statusCode} ${Date.now() - started}ms`,
        );
      });
    },
  );
  proxyReq.on("timeout", () => {
    proxyReq.destroy(new Error("upstream timeout"));
  });
  proxyReq.on("error", (err) => {
    if (!res.headersSent) {
      res.writeHead(502, { "content-type": "text/plain" });
    }
    res.end("bad gateway\n");
    console.log(`${req.method} ${url.pathname} -> 502 ${err.message} ${Date.now() - started}ms`);
  });
  req.pipe(proxyReq);
});

server.on("error", (err) => {
  console.error(`proxy listen error: ${err.message}`);
  process.exit(1);
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(
    `reverse proxy listening on ${PORT} (boo-board -> ${UPSTREAMS["boo-board"]}, cauldron -> ${UPSTREAMS.cauldron})`,
  );
});

function shutdown(signal) {
  console.log(`proxy received ${signal}, shutting down`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 5_000).unref();
}
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
