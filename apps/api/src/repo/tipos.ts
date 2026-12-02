import type { Contribuicao, Lista, Metodo, Presente, Reserva, StatusReserva } from "../dominio.js";

export interface NovaReserva {
  presenteId: string;
  listaId: string;
  valorCentavos: number;
  cotas: number | null;
  /** Presente inteiro: só reserva se nada foi pago ou reservado. */
  exigeIntegral: boolean;
  nome: string;
  whatsapp: string;
  mensagem: string | null;
  mensagemPublica: boolean;
  metodo: Metodo;
  expiraEm: string;
}

export type ResultadoReserva =
  | { ok: true; reserva: Reserva }
  | { ok: false; erro: "valor_excede" | "presente_esgotado"; restanteCentavos: number };

export interface ReservaComContexto extends Reserva {
  presenteTitulo: string;
  listaSlug: string;
  homenageadoNome: string;
}

/** Contrato único dos dados. memoria e supabase implementam o mesmo. */
export interface Repo {
  listaPorSlug(slug: string): Promise<Lista | null>;
  lista(id: string): Promise<Lista | null>;
  presentesDaLista(listaId: string): Promise<Presente[]>;
  presente(id: string): Promise<Presente | null>;
  contribuicoesDaLista(listaId: string): Promise<Contribuicao[]>;
  reservasDaLista(listaId: string): Promise<Reserva[]>;
  reserva(id: string): Promise<Reserva | null>;
  /** Confere o restante e cria a reserva numa operação atômica (última cota). */
  criarReservaAtomica(nova: NovaReserva, agora: Date): Promise<ResultadoReserva>;
  /** Muda o status só se o status atual estiver em `de`. Devolve null se não mudou. */
  mudarStatusReserva(
    id: string,
    de: StatusReserva[],
    para: StatusReserva,
    extra?: { expiraEm?: string; descartarMensagem?: boolean },
  ): Promise<Reserva | null>;
  /** Converte a reserva em contribuição, atomicamente. Só a partir de `de`. */
  confirmarReserva(id: string, de: StatusReserva[], agora: Date): Promise<Contribuicao | null>;
  reservasAguardando(): Promise<ReservaComContexto[]>;
}
