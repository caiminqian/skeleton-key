import type { NextConfig } from "next";

// Base path under the single-container reverse proxy (PLAN §2.4.1):
// "/boo-board" behind the proxy, "" when the app runs standalone locally,
// so the A1 standalone-start acceptance is unaffected. Baked in at build
// time (Dockerfile builds with BASE_PATH=/boo-board); start.sh sets the
// same value at runtime because `next start` re-reads this config.
const rawBasePath = process.env.BASE_PATH ?? "";
const basePath =
  rawBasePath === "" || rawBasePath.startsWith("/") ? rawBasePath : `/${rawBasePath}`;

const nextConfig: NextConfig = {
  output: "standalone",
  basePath,
  // Next 16 dev blocks cross-origin dev resources (incl. the HMR
  // websocket) from any host outside the allowlist (localhost only by
  // default). Playwright loads the app from 127.0.0.1, so without this
  // the page never hydrates and the e2e spec times out on post-card.
  // Dev-only effect; production builds ignore it.
  allowedDevOrigins: ["127.0.0.1"],
  transpilePackages: ["@skeleton-key/scaffold"],
  serverExternalPackages: ["better-sqlite3"],
  // Inlined at build time so client components can call the app's own API
  // under the same base path (Next.js does not prefix fetch() automatically).
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
  },
};

export default nextConfig;
