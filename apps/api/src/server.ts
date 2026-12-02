import path from "node:path";
import { serve } from "@hono/node-server";
import { criarApp } from "./app.js";
import type { Metodo } from "./dominio.js";
import { migrar } from "./migrar.js";
import { RepoMemoria } from "./repo/memoria.js";
import { criarPool, RepoPostgres } from "./repo/postgres.js";
import { dadosDeExemplo } from "./repo/seed.js";
import { RepoSupabase } from "./repo/supabase.js";
import type { Repo } from "./repo/tipos.js";

const env = process.env;

/** Aceita "meusite.onrender.com" ou "https://meusite.onrender.com". */
function comProtocolo(url: string) {
  return /^https?:\/\//.test(url) ? url : `https://${url}`;
}

async function criarRepo(): Promise<Repo> {
  if (env.DATA_DRIVER === "postgres") {
    if (!env.DATABASE_URL) throw new Error("Defina DATABASE_URL");
    const pool = criarPool(env.DATABASE_URL);
    const raiz = env.RAIZ_PROJETO ?? process.cwd();
    await migrar(
      pool,
      path.join(raiz, "db/migrations"),
      env.SEED_EXEMPLO === "true" ? path.join(raiz, "db/seed-exemplo.sql") : undefined,
    );
    return new RepoPostgres(pool);
  }
  if (env.DATA_DRIVER === "supabase") {
    if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY) throw new Error("Defina SUPABASE_URL e SUPABASE_SECRET_KEY");
    return new RepoSupabase(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY);
  }
  console.log("Usando dados de exemplo em memória (DATA_DRIVER=memoria). Reiniciar apaga os presentes de teste.");
  return new RepoMemoria(dadosDeExemplo());
}

const modo: Metodo = env.PAGAMENTO_MODO === "pix_manual" ? "pix_manual" : "simulado";

const app = criarApp({
  repo: await criarRepo(),
  pagamento: { modo, pixChave: env.PIX_CHAVE, pixNome: env.PIX_NOME, pixCidade: env.PIX_CIDADE },
  webOrigin: comProtocolo(env.WEB_ORIGIN ?? "http://localhost:3000"),
  adminToken: env.ADMIN_TOKEN,
});

const port = Number(env.PORT ?? 8787);
serve({ fetch: app.fetch, port }, () => console.log(`API do Presenteia? na porta ${port} (pagamento: ${modo}, dados: ${env.DATA_DRIVER ?? "memoria"})`));
