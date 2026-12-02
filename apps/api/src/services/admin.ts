// Admin da plataforma: confere o extrato e confirma (ou recusa) Pix manual.
import { calcularRestante, ErroNegocio, reservaOcupa } from "../dominio.js";
import { codigoDaReserva } from "./pagamentos.js";
import type { Contexto } from "./convidado.js";

export async function listarPixAguardando(ctx: Contexto) {
  const agora = ctx.agora();
  const lista = await ctx.repo.reservasAguardando();
  return lista.map((r) => ({
    id: r.id,
    codigo: codigoDaReserva(r),
    nome: r.nome,
    valorCentavos: r.valorCentavos,
    presenteTitulo: r.presenteTitulo,
    listaSlug: r.listaSlug,
    homenageadoNome: r.homenageadoNome,
    criadaEm: r.criadaEm,
    expiraEm: r.expiraEm,
    vencida: !reservaOcupa(r, agora),
  }));
}

export async function confirmarPix(ctx: Contexto, id: string) {
  const agora = ctx.agora();
  const r = await ctx.repo.reserva(id);
  if (!r || r.metodo !== "pix_manual") throw new ErroNegocio("reserva_nao_encontrada");
  if (r.status !== "aguardando_confirmacao") throw new ErroNegocio("status_invalido");
  if (!reservaOcupa(r, agora)) {
    // Conferido depois das 48 h: só confirma se o valor ainda cabe no presente (regra 4).
    // Se não couber, o admin devolve o Pix por fora.
    const presente = await ctx.repo.presente(r.presenteId);
    const [contribuicoes, reservas] = await Promise.all([
      ctx.repo.contribuicoesDaLista(r.listaId),
      ctx.repo.reservasDaLista(r.listaId),
    ]);
    const restante = calcularRestante(presente!, contribuicoes, reservas, agora);
    if (r.valorCentavos > restante) throw new ErroNegocio("valor_excede", { restanteCentavos: restante });
  }
  const c = await ctx.repo.confirmarReserva(id, ["aguardando_confirmacao"], agora);
  if (!c) throw new ErroNegocio("status_invalido");
  return { ok: true, contribuicaoId: c.id };
}

export async function recusarPix(ctx: Contexto, id: string) {
  const r = await ctx.repo.mudarStatusReserva(id, ["aguardando_confirmacao"], "recusada", { descartarMensagem: true });
  if (!r) throw new ErroNegocio("status_invalido");
  return { ok: true };
}
