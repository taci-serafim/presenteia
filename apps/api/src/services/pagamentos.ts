// Única porta de pagamento da API (decisão 10). Hoje: simulado | pix_manual. Fatia 3: stripe.
import { ErroNegocio, type Metodo, type Reserva } from "../dominio.js";
import { gerarPixCopiaECola } from "../pix.js";

export interface ConfigPagamento {
  modo: Metodo;
  pixChave?: string;
  pixNome?: string;
  pixCidade?: string;
}

export type InstrucaoPagamento =
  | { modo: "simulado" }
  | { modo: "pix_manual"; copiaECola: string; codigo: string; valorCentavos: number; recebedor: string };

export function conferirConfig(cfg: ConfigPagamento) {
  if (cfg.modo === "pix_manual" && (!cfg.pixChave || !cfg.pixNome || !cfg.pixCidade)) {
    throw new ErroNegocio("pix_nao_configurado");
  }
}

/** Código curto que o convidado vê e que aparece no extrato (txid). */
export function codigoDaReserva(reserva: Pick<Reserva, "id">): string {
  return `PRE${reserva.id.replace(/-/g, "").slice(0, 10).toUpperCase()}`;
}

export function instrucaoPagamento(cfg: ConfigPagamento, reserva: Reserva): InstrucaoPagamento {
  if (reserva.metodo === "simulado") return { modo: "simulado" };
  conferirConfig(cfg);
  const codigo = codigoDaReserva(reserva);
  return {
    modo: "pix_manual",
    codigo,
    valorCentavos: reserva.valorCentavos,
    recebedor: cfg.pixNome!,
    copiaECola: gerarPixCopiaECola({
      chave: cfg.pixChave!,
      nome: cfg.pixNome!,
      cidade: cfg.pixCidade!,
      valorCentavos: reserva.valorCentavos,
      txid: codigo,
    }),
  };
}
