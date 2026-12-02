// Regras puras de dinheiro. Sem banco, sem HTTP: fáceis de testar.
// A função SQL reservar_presente espelha calcularRestante. Mudou aqui? Mude lá.

export type Tipo = "fisico" | "experiencia";
export type Formato = "inteiro" | "cotas" | "livre";
export type Metodo = "simulado" | "pix_manual";
export type StatusReserva = "ativa" | "aguardando_confirmacao" | "convertida" | "expirada" | "recusada";

export interface Lista {
  id: string;
  slug: string;
  donoId: string | null;
  homenageadoNome: string;
  homenageadoFotoUrl: string | null;
  menorDeIdade: boolean;
  dataAniversario: string; // AAAA-MM-DD
  fechaEm: string; // AAAA-MM-DD, último dia em que aceita presentes
  publica: boolean;
}

export interface Presente {
  id: string;
  listaId: string;
  titulo: string;
  descricao: string | null;
  fotoUrl: string | null;
  tipo: Tipo;
  formato: Formato;
  valorCentavos: number; // valor total do presente
  cotas: number | null; // só no formato "cotas"
  linkLoja: string | null;
  local: string | null;
  ativo: boolean;
  ordem: number;
}

export interface Reserva {
  id: string;
  presenteId: string;
  listaId: string;
  valorCentavos: number;
  cotas: number | null;
  nome: string;
  whatsapp: string;
  mensagem: string | null;
  mensagemPublica: boolean;
  metodo: Metodo;
  status: StatusReserva;
  expiraEm: string; // ISO
  criadaEm: string; // ISO
}

export interface Contribuicao {
  id: string;
  reservaId: string;
  presenteId: string;
  listaId: string;
  valorCentavos: number;
  cotas: number | null;
  nome: string;
  whatsapp: string;
  mensagem: string | null;
  mensagemPublica: boolean;
  metodo: Metodo;
  confirmadaEm: string; // ISO
}

export const RESERVA_MINUTOS = 15;
export const PIX_AGUARDANDO_HORAS = 48;
export const VALOR_MINIMO_CENTAVOS = 100;
export const MENSAGEM_MAX = 500;

export type CodigoErro =
  | "lista_nao_encontrada"
  | "presente_nao_encontrado"
  | "lista_fechada"
  | "presente_inativo"
  | "presente_esgotado"
  | "valor_excede"
  | "valor_minimo"
  | "cotas_invalidas"
  | "formato_invalido"
  | "dados_invalidos"
  | "reserva_nao_encontrada"
  | "reserva_expirada"
  | "status_invalido"
  | "metodo_invalido"
  | "pix_nao_configurado"
  | "nao_autorizado";

export class ErroNegocio extends Error {
  constructor(
    public codigo: CodigoErro,
    public detalhes?: Record<string, unknown>,
  ) {
    super(codigo);
  }
}

/** Reserva que ainda segura valor: ativa (15 min) ou Pix aguardando confirmação (48 h). */
export function reservaOcupa(r: Reserva, agora: Date): boolean {
  if (r.status !== "ativa" && r.status !== "aguardando_confirmacao") return false;
  return new Date(r.expiraEm).getTime() > agora.getTime();
}

/** Quanto ainda falta no presente, descontando o pago e o que está reservado. Nunca negativo. */
export function calcularRestante(
  presente: Presente,
  contribuicoes: Contribuicao[],
  reservas: Reserva[],
  agora: Date,
): number {
  const pago = contribuicoes.filter((c) => c.presenteId === presente.id).reduce((s, c) => s + c.valorCentavos, 0);
  const reservado = reservas
    .filter((r) => r.presenteId === presente.id && reservaOcupa(r, agora))
    .reduce((s, r) => s + r.valorCentavos, 0);
  return Math.max(0, presente.valorCentavos - pago - reservado);
}

/** A lista aceita presentes até o fim do dia `fechaEm`, no horário de Brasília. */
export function listaAberta(lista: Lista, agora: Date): boolean {
  const fim = new Date(`${lista.fechaEm}T23:59:59.999-03:00`);
  return agora.getTime() <= fim.getTime();
}

export function valorCota(p: Presente): number | null {
  if (p.formato !== "cotas" || !p.cotas) return null;
  return Math.floor(p.valorCentavos / p.cotas);
}

export type PedidoValor =
  | { formato: "inteiro" }
  | { formato: "cotas"; cotas: number }
  | { formato: "livre"; valorCentavos: number };

export type ValorResolvido = { valorCentavos: number; cotas: number | null; exigeIntegral: boolean };

/** Converte o pedido do convidado em valor, respeitando o formato do presente e o que falta. */
export function resolverValor(presente: Presente, pedido: PedidoValor, restante: number): ValorResolvido {
  if (restante <= 0) throw new ErroNegocio("presente_esgotado");
  if (pedido.formato !== presente.formato) throw new ErroNegocio("formato_invalido");

  if (pedido.formato === "inteiro") {
    // Presente inteiro: só uma pessoa, e só se ninguém pagou ou reservou parte dele.
    if (restante !== presente.valorCentavos) throw new ErroNegocio("presente_esgotado");
    return { valorCentavos: presente.valorCentavos, cotas: null, exigeIntegral: true };
  }

  if (pedido.formato === "cotas") {
    const cota = valorCota(presente);
    if (!cota || !Number.isInteger(pedido.cotas) || pedido.cotas < 1) throw new ErroNegocio("cotas_invalidas");
    const valor = cota * pedido.cotas;
    if (valor > restante) throw new ErroNegocio("valor_excede", { restanteCentavos: restante });
    return { valorCentavos: valor, cotas: pedido.cotas, exigeIntegral: false };
  }

  const valor = pedido.valorCentavos;
  if (!Number.isInteger(valor) || valor < VALOR_MINIMO_CENTAVOS)
    throw new ErroNegocio("valor_minimo", { minimoCentavos: VALOR_MINIMO_CENTAVOS });
  if (valor > restante) throw new ErroNegocio("valor_excede", { restanteCentavos: restante });
  return { valorCentavos: valor, cotas: null, exigeIntegral: false };
}

export function calcularTaxa(valorCentavos: number, percentual: number) {
  const taxa = Math.round((valorCentavos * percentual) / 100);
  return { brutoCentavos: valorCentavos, taxaCentavos: taxa, liquidoCentavos: valorCentavos - taxa };
}

export interface DadosConvidado {
  nome: string;
  whatsapp: string;
  mensagem: string | null;
  mensagemPublica: boolean;
}

/** Valida e normaliza nome, WhatsApp (com 55), mensagem e consentimento LGPD. */
export function validarConvidado(entrada: {
  nome?: unknown;
  whatsapp?: unknown;
  mensagem?: unknown;
  mensagemPublica?: unknown;
  consentimento?: unknown;
}): DadosConvidado {
  const campos: Record<string, string> = {};
  const nome = typeof entrada.nome === "string" ? entrada.nome.trim().replace(/\s+/g, " ") : "";
  if (nome.length < 2 || nome.length > 80) campos.nome = "Escreva seu nome (2 a 80 letras).";

  let digitos = typeof entrada.whatsapp === "string" ? entrada.whatsapp.replace(/\D/g, "") : "";
  if (digitos.length === 10 || digitos.length === 11) digitos = `55${digitos}`;
  if (!/^55\d{10,11}$/.test(digitos)) campos.whatsapp = "Confira o WhatsApp com DDD.";

  const mensagemBruta = typeof entrada.mensagem === "string" ? entrada.mensagem.trim() : "";
  if (mensagemBruta.length > MENSAGEM_MAX) campos.mensagem = `A mensagem pode ter até ${MENSAGEM_MAX} caracteres.`;

  if (entrada.consentimento !== true) campos.consentimento = "Precisamos do seu ok para guardar o WhatsApp.";

  if (Object.keys(campos).length) throw new ErroNegocio("dados_invalidos", { campos });
  return {
    nome,
    whatsapp: digitos,
    mensagem: mensagemBruta || null,
    mensagemPublica: entrada.mensagemPublica === true && mensagemBruta.length > 0,
  };
}
