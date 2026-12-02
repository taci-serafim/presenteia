// Rotas HTTP. Só traduzem pedido e resposta; as regras ficam em services/.
import { timingSafeEqual } from "node:crypto";
import { Hono, type Context } from "hono";
import { cors } from "hono/cors";
import { ErroNegocio, type CodigoErro } from "./dominio.js";
import type { Repo } from "./repo/tipos.js";
import { confirmarPix, listarPixAguardando, recusarPix } from "./services/admin.js";
import {
  informarPixPago,
  obterListaPublica,
  reservarPresente,
  simularPagamento,
  statusReserva,
  type Contexto,
} from "./services/convidado.js";
import type { ConfigPagamento } from "./services/pagamentos.js";

export interface ConfigApp {
  repo: Repo;
  pagamento: ConfigPagamento;
  webOrigin: string;
  adminToken?: string;
  agora?: () => Date;
}

const ERROS: Record<CodigoErro, { status: number; mensagem: string }> = {
  lista_nao_encontrada: { status: 404, mensagem: "Não achamos essa lista. Confira o link." },
  presente_nao_encontrado: { status: 404, mensagem: "Esse presente não está nesta lista." },
  lista_fechada: { status: 409, mensagem: "Esta lista já fechou e não recebe mais presentes." },
  presente_inativo: { status: 409, mensagem: "Esse presente saiu da lista." },
  presente_esgotado: { status: 409, mensagem: "Esse presente já foi completado. Escolha outro?" },
  valor_excede: { status: 409, mensagem: "Alguém foi mais rápido: o valor passou do que falta neste presente." },
  valor_minimo: { status: 422, mensagem: "O valor mínimo é R$ 1,00." },
  cotas_invalidas: { status: 422, mensagem: "Escolha pelo menos uma cota." },
  formato_invalido: { status: 422, mensagem: "Esse jeito de presentear não vale para este item." },
  dados_invalidos: { status: 422, mensagem: "Confira os campos destacados." },
  reserva_nao_encontrada: { status: 404, mensagem: "Não achamos esse pagamento." },
  reserva_expirada: { status: 410, mensagem: "O tempo para pagar acabou e a reserva foi liberada. Pode tentar de novo." },
  status_invalido: { status: 409, mensagem: "Esse pagamento já foi resolvido." },
  metodo_invalido: { status: 409, mensagem: "Essa ação não vale para este jeito de pagar." },
  pix_nao_configurado: { status: 503, mensagem: "O Pix ainda não foi configurado. Avise quem criou a lista." },
  nao_autorizado: { status: 401, mensagem: "Acesso restrito." },
};

function iguais(a: string, b: string) {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

export function criarApp(cfg: ConfigApp) {
  const ctx: Contexto = { repo: cfg.repo, pagamento: cfg.pagamento, agora: cfg.agora ?? (() => new Date()) };
  const app = new Hono();

  app.use("*", cors({ origin: cfg.webOrigin, allowMethods: ["GET", "POST"], allowHeaders: ["Content-Type", "Authorization"] }));

  app.onError((err, c) => {
    if (err instanceof ErroNegocio) {
      const e = ERROS[err.codigo];
      return c.json({ erro: err.codigo, mensagem: e.mensagem, ...err.detalhes }, e.status as 400);
    }
    console.error(err);
    return c.json({ erro: "interno", mensagem: "Algo deu errado do nosso lado. Tente de novo em instantes." }, 500);
  });

  const corpo = async (c: Context): Promise<Record<string, unknown>> => {
    try {
      const j = await c.req.json();
      return j && typeof j === "object" ? (j as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  };

  app.get("/health", (c) => c.text("ok"));

  app.get("/listas/:slug", async (c) => c.json(await obterListaPublica(ctx, c.req.param("slug"))));

  app.post("/listas/:slug/presentes/:presenteId/reservas", async (c) =>
    c.json(await reservarPresente(ctx, c.req.param("slug"), c.req.param("presenteId"), await corpo(c)), 201),
  );

  app.get("/reservas/:id", async (c) => c.json(await statusReserva(ctx, c.req.param("id"))));
  app.post("/reservas/:id/ja-paguei", async (c) => c.json(await informarPixPago(ctx, c.req.param("id"))));
  app.post("/reservas/:id/simular-pagamento", async (c) => c.json(await simularPagamento(ctx, c.req.param("id"))));

  // Admin: precisa de ADMIN_TOKEN configurado e enviado como Bearer.
  app.use("/admin/*", async (c, next) => {
    const enviado = (c.req.header("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    if (!cfg.adminToken || cfg.adminToken.length < 16 || !iguais(enviado, cfg.adminToken)) {
      throw new ErroNegocio("nao_autorizado");
    }
    await next();
  });
  app.get("/admin/pix", async (c) => c.json({ pendentes: await listarPixAguardando(ctx) }));
  app.post("/admin/reservas/:id/confirmar", async (c) => c.json(await confirmarPix(ctx, c.req.param("id"))));
  app.post("/admin/reservas/:id/recusar", async (c) => c.json(await recusarPix(ctx, c.req.param("id"))));

  return app;
}
