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
  transpilePackages: ["@skeleton-key/scaffold"],
  serverExternalPackages: ["better-sqlite3"],
  // Inlined at build time so client components can call the app's own API
  // under the same base path (Next.js does not prefix fetch() automatically).
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
  },
};

export default nextConfig;
