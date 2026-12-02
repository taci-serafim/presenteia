import { serve } from "@hono/node-server";
import { criarApp } from "./app.js";
import { RepoMemoria } from "./repo/memoria.js";
import { dadosDeExemplo } from "./repo/seed.js";
import { RepoSupabase } from "./repo/supabase.js";
import type { Repo } from "./repo/tipos.js";
import type { Metodo } from "./dominio.js";

const env = process.env;

function criarRepo(): Repo {
  if (env.DATA_DRIVER === "supabase") {
    if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY) throw new Error("Defina SUPABASE_URL e SUPABASE_SECRET_KEY no .env");
    return new RepoSupabase(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY);
  }
  console.log("Usando dados de exemplo em memória (DATA_DRIVER=memoria). Reiniciar apaga os presentes de teste.");
  return new RepoMemoria(dadosDeExemplo());
}

const modo: Metodo = env.PAGAMENTO_MODO === "pix_manual" ? "pix_manual" : "simulado";
const app = criarApp({
  repo: criarRepo(),
  pagamento: { modo, pixChave: env.PIX_CHAVE, pixNome: env.PIX_NOME, pixCidade: env.PIX_CIDADE },
  webOrigin: env.WEB_ORIGIN ?? "http://localhost:3000",
  adminToken: env.ADMIN_TOKEN,
});

const port = Number(env.PORT ?? 8787);
serve({ fetch: app.fetch, port }, () => console.log(`API do Presenteia? em http://localhost:${port} (pagamento: ${modo})`));
