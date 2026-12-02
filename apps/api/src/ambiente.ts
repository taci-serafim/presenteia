// Monta a API a partir das variáveis de ambiente. Usado pela Vercel (index.ts) e localmente (local.ts).
import type { Metodo } from "./dominio.js";
import { RepoMemoria } from "./repo/memoria.js";
import { dadosDeExemplo } from "./repo/seed.js";
import { RepoSupabase } from "./repo/supabase.js";
import type { Repo } from "./repo/tipos.js";
import { criarApp } from "./rotas.js";

const env = process.env;

/** Aceita "meusite.vercel.app" ou "https://meusite.vercel.app". */
export function comProtocolo(url: string) {
  return /^https?:\/\//.test(url) ? url : `https://${url}`;
}

function criarRepo(): Repo {
  if (env.DATA_DRIVER === "supabase") {
    // SUPABASE_SERVICE_ROLE_KEY é o nome que a integração Supabase da Vercel pode criar.
    const chave = env.SUPABASE_SECRET_KEY ?? env.SUPABASE_SERVICE_ROLE_KEY;
    if (!env.SUPABASE_URL || !chave) throw new Error("Defina SUPABASE_URL e SUPABASE_SECRET_KEY");
    return new RepoSupabase(env.SUPABASE_URL, chave);
  }
  console.log("Usando dados de exemplo em memória (DATA_DRIVER=memoria). Reiniciar apaga os presentes de teste.");
  return new RepoMemoria(dadosDeExemplo());
}

export const modoPagamento: Metodo = env.PAGAMENTO_MODO === "pix_manual" ? "pix_manual" : "simulado";

export function criarAppDoAmbiente() {
  return criarApp({
    repo: criarRepo(),
    pagamento: { modo: modoPagamento, pixChave: env.PIX_CHAVE, pixNome: env.PIX_NOME, pixCidade: env.PIX_CIDADE },
    webOrigin: comProtocolo(env.WEB_ORIGIN ?? "http://localhost:3000"),
    adminToken: env.ADMIN_TOKEN,
  });
}
