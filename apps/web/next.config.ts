import type { NextConfig } from "next";
import path from "node:path";

// Um .env só, na raiz do monorepo. Na Vercel, as variáveis vêm do painel.
try {
  process.loadEnvFile(path.join(__dirname, "../../.env"));
} catch {}

const config: NextConfig = {
  // .env único na raiz do monorepo
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8787",
    // Na Vercel, VERCEL_PROJECT_PRODUCTION_URL traz o endereço de produção da web.
    NEXT_PUBLIC_SITE_URL:
      process.env.NEXT_PUBLIC_SITE_URL ?? process.env.VERCEL_PROJECT_PRODUCTION_URL ?? "http://localhost:3000",
  },
  turbopack: { root: path.join(__dirname, "../..") },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
      { source: "/admin", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/pagamento/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
};

export default config;
