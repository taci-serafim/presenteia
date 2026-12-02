// Jornada do convidado. Todas as regras passam por aqui; as rotas só traduzem HTTP.
import {
  calcularRestante,
  ErroNegocio,
  listaAberta,
  PIX_AGUARDANDO_HORAS,
  reservaOcupa,
  RESERVA_MINUTOS,
  resolverValor,
  validarConvidado,
  valorCota,
  type PedidoValor,
  type Reserva,
} from "../dominio.js";
import type { Repo } from "../repo/tipos.js";
import { conferirConfig, instrucaoPagamento, type ConfigPagamento } from "./pagamentos.js";

export interface Contexto {
  repo: Repo;
  pagamento: ConfigPagamento;
  agora: () => Date;
}

/** O que qualquer pessoa com o link pode ver. Nunca: WhatsApp, valor por pessoa, mensagem privada. */
export async function obterListaPublica(ctx: Contexto, slug: string) {
  const agora = ctx.agora();
  const lista = await ctx.repo.listaPorSlug(slug);
  if (!lista) throw new ErroNegocio("lista_nao_encontrada");
  const [presentes, contribuicoes, reservas] = await Promise.all([
    ctx.repo.presentesDaLista(lista.id),
    ctx.repo.contribuicoesDaLista(lista.id),
    ctx.repo.reservasDaLista(lista.id),
  ]);

  const visiveis = presentes.filter((p) => p.ativo);
  return {
    lista: {
      slug: lista.slug,
      homenageadoNome: lista.homenageadoNome,
      homenageadoFotoUrl: lista.homenageadoFotoUrl,
      dataAniversario: lista.dataAniversario,
      fechaEm: lista.fechaEm,
      aberta: listaAberta(lista, agora),
      publica: lista.publica,
    },
    presentes: visiveis.map((p) => {
      const restante = calcularRestante(p, contribuicoes, reservas, agora);
      const cota = valorCota(p);
      return {
        id: p.id,
        titulo: p.titulo,
        descricao: p.descricao,
        fotoUrl: p.fotoUrl,
        tipo: p.tipo,
        formato: p.formato,
        local: p.local,
        linkLoja: p.linkLoja,
        valorCentavos: p.valorCentavos,
        restanteCentavos: restante,
        valorCotaCentavos: cota,
        cotasTotal: p.cotas,
        cotasRestantes: cota ? Math.floor(restante / cota) : null,
        esgotado: restante === 0,
      };
    }),
    mensagens: contribuicoes
      .filter((c) => c.mensagemPublica && c.mensagem)
      .sort((a, b) => b.confirmadaEm.localeCompare(a.confirmadaEm))
      .map((c) => ({
        nome: c.nome,
        mensagem: c.mensagem!,
        presenteTitulo: presentes.find((p) => p.id === c.presenteId)?.titulo ?? "",
      })),
  };
}

function lerPedido(corpo: Record<string, unknown>): PedidoValor {
  const f = corpo.formato;
  if (f === "inteiro") return { formato: "inteiro" };
  if (f === "cotas") return { formato: "cotas", cotas: Number(corpo.cotas) };
  if (f === "livre") return { formato: "livre", valorCentavos: Number(corpo.valorCentavos) };
  throw new ErroNegocio("formato_invalido");
}

export async function reservarPresente(ctx: Contexto, slug: string, presenteId: string, corpo: Record<string, unknown>) {
  const agora = ctx.agora();
  conferirConfig(ctx.pagamento);
  const lista = await ctx.repo.listaPorSlug(slug);
  if (!lista) throw new ErroNegocio("lista_nao_encontrada");
  if (!listaAberta(lista, agora)) throw new ErroNegocio("lista_fechada");
  const presente = await ctx.repo.presente(presenteId);
  if (!presente || presente.listaId !== lista.id) throw new ErroNegocio("presente_nao_encontrado");
  if (!presente.ativo) throw new ErroNegocio("presente_inativo");

  const convidado = validarConvidado(corpo);
  const pedido = lerPedido(corpo);
  const [contribuicoes, reservas] = await Promise.all([
    ctx.repo.contribuicoesDaLista(lista.id),
    ctx.repo.reservasDaLista(lista.id),
  ]);
  const valor = resolverValor(presente, pedido, calcularRestante(presente, contribuicoes, reservas, agora));

  const resultado = await ctx.repo.criarReservaAtomica(
    {
      presenteId: presente.id,
      listaId: lista.id,
      ...valor,
      ...convidado,
      metodo: ctx.pagamento.modo,
      expiraEm: new Date(agora.getTime() + RESERVA_MINUTOS * 60_000).toISOString(),
    },
    agora,
  );
  if (!resultado.ok) throw new ErroNegocio(resultado.erro, { restanteCentavos: resultado.restanteCentavos });
  return {
    reserva: resumoReserva(resultado.reserva, presente.titulo, lista.slug, lista.homenageadoNome),
    pagamento: instrucaoPagamento(ctx.pagamento, resultado.reserva),
  };
}

function resumoReserva(r: Reserva, presenteTitulo: string, listaSlug: string, homenageadoNome: string) {
  return {
    id: r.id,
    status: r.status,
    metodo: r.metodo,
    valorCentavos: r.valorCentavos,
    cotas: r.cotas,
    expiraEm: r.expiraEm,
    presenteTitulo,
    listaSlug,
    homenageadoNome,
  };
}

/**
 * Marca como expirada (e descarta a mensagem) uma reserva ativa cujos 15 min passaram.
 * Pix "aguardando_confirmacao" não expira sozinho: fica na fila do admin (que confere o extrato),
 * mas deixa de segurar valor após 48 h (reservaOcupa).
 */
async function expirarSeVenceu(ctx: Contexto, r: Reserva): Promise<Reserva> {
  if (r.status === "ativa" && !reservaOcupa(r, ctx.agora())) {
    return (
      (await ctx.repo.mudarStatusReserva(r.id, [r.status], "expirada", { descartarMensagem: true })) ?? r
    );
  }
  return r;
}

async function carregar(ctx: Contexto, id: string) {
  const r0 = await ctx.repo.reserva(id);
  if (!r0) throw new ErroNegocio("reserva_nao_encontrada");
  const r = await expirarSeVenceu(ctx, r0);
  const [presente, lista] = await Promise.all([ctx.repo.presente(r.presenteId), ctx.repo.lista(r.listaId)]);
  return { r, presente: presente!, lista: lista! };
}

export async function statusReserva(ctx: Contexto, id: string) {
  const { r, presente, lista } = await carregar(ctx, id);
  return {
    reserva: resumoReserva(r, presente.titulo, lista.slug, lista.homenageadoNome),
    pagamento: r.status === "ativa" || r.status === "aguardando_confirmacao" ? instrucaoPagamento(ctx.pagamento, r) : null,
  };
}

/** Pix manual: o convidado avisa que pagou. A reserva segura o valor por mais 48 h até o admin conferir. */
export async function informarPixPago(ctx: Contexto, id: string) {
  const { r, presente, lista } = await carregar(ctx, id);
  if (r.metodo !== "pix_manual") throw new ErroNegocio("metodo_invalido");
  if (r.status === "expirada") throw new ErroNegocio("reserva_expirada");
  if (r.status === "aguardando_confirmacao") return statusReserva(ctx, id);
  const expiraEm = new Date(ctx.agora().getTime() + PIX_AGUARDANDO_HORAS * 3600_000).toISOString();
  const nova = await ctx.repo.mudarStatusReserva(id, ["ativa"], "aguardando_confirmacao", { expiraEm });
  if (!nova) throw new ErroNegocio("status_invalido");
  return { reserva: resumoReserva(nova, presente.titulo, lista.slug, lista.homenageadoNome), pagamento: instrucaoPagamento(ctx.pagamento, nova) };
}

/** Modo simulado: confirma na hora, como faria um webhook. */
export async function simularPagamento(ctx: Contexto, id: string) {
  const { r } = await carregar(ctx, id);
  if (r.metodo !== "simulado") throw new ErroNegocio("metodo_invalido");
  if (r.status === "expirada") throw new ErroNegocio("reserva_expirada");
  const c = await ctx.repo.confirmarReserva(id, ["ativa"], ctx.agora());
  if (!c) throw new ErroNegocio("status_invalido");
  return statusReserva(ctx, id);
}
