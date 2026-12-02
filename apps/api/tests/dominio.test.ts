import { describe, expect, it } from "vitest";
import {
  calcularRestante,
  calcularTaxa,
  ErroNegocio,
  listaAberta,
  resolverValor,
  validarConvidado,
  type Contribuicao,
  type Lista,
  type Presente,
  type Reserva,
} from "../src/dominio.js";

const agora = new Date("2026-12-01T12:00:00-03:00");
const base: Presente = {
  id: "p1", listaId: "l1", titulo: "Viagem", descricao: null, fotoUrl: null, tipo: "experiencia",
  formato: "cotas", valorCentavos: 100000, cotas: 10, linkLoja: null, local: null, ativo: true, ordem: 1,
};
const contrib = (valor: number): Contribuicao => ({
  id: "c", reservaId: "r", presenteId: "p1", listaId: "l1", valorCentavos: valor, cotas: null, nome: "X",
  whatsapp: "5511999999999", mensagem: null, mensagemPublica: false, metodo: "simulado", confirmadaEm: agora.toISOString(),
});
const reserva = (valor: number, status: Reserva["status"], minutos: number): Reserva => ({
  id: "r", presenteId: "p1", listaId: "l1", valorCentavos: valor, cotas: null, nome: "X", whatsapp: "5511999999999",
  mensagem: null, mensagemPublica: false, metodo: "simulado", status,
  expiraEm: new Date(agora.getTime() + minutos * 60_000).toISOString(), criadaEm: agora.toISOString(),
});
const codigo = (fn: () => unknown) => {
  try {
    fn();
  } catch (e) {
    return (e as ErroNegocio).codigo;
  }
  return "sem_erro";
};

describe("restante", () => {
  it("desconta contribuições e reservas que ainda seguram valor", () => {
    const r = calcularRestante(base, [contrib(30000)], [reserva(10000, "ativa", 5), reserva(10000, "aguardando_confirmacao", 60)], agora);
    expect(r).toBe(50000);
  });
  it("ignora reservas vencidas, expiradas, recusadas e convertidas", () => {
    const r = calcularRestante(
      base,
      [],
      [reserva(10000, "ativa", -1), reserva(10000, "expirada", 5), reserva(10000, "recusada", 5), reserva(10000, "convertida", 5)],
      agora,
    );
    expect(r).toBe(100000);
  });
  it("nunca fica negativo", () => {
    expect(calcularRestante(base, [contrib(200000)], [], agora)).toBe(0);
  });
});

describe("regra 4: não pagar mais do que falta", () => {
  it("cotas: aceita até o que falta e recusa uma a mais", () => {
    expect(resolverValor(base, { formato: "cotas", cotas: 3 }, 30000)).toEqual({ valorCentavos: 30000, cotas: 3, exigeIntegral: false });
    expect(codigo(() => resolverValor(base, { formato: "cotas", cotas: 4 }, 30000))).toBe("valor_excede");
  });
  it("cotas: zero, negativa ou quebrada é inválida", () => {
    expect(codigo(() => resolverValor(base, { formato: "cotas", cotas: 0 }, 30000))).toBe("cotas_invalidas");
    expect(codigo(() => resolverValor(base, { formato: "cotas", cotas: 1.5 }, 30000))).toBe("cotas_invalidas");
  });
  it("valor livre: respeita mínimo e máximo", () => {
    const livre = { ...base, formato: "livre" as const, cotas: null };
    expect(resolverValor(livre, { formato: "livre", valorCentavos: 2500 }, 5000).valorCentavos).toBe(2500);
    expect(codigo(() => resolverValor(livre, { formato: "livre", valorCentavos: 5001 }, 5000))).toBe("valor_excede");
    expect(codigo(() => resolverValor(livre, { formato: "livre", valorCentavos: 99 }, 5000))).toBe("valor_minimo");
  });
  it("inteiro: só se nada foi pago ou reservado", () => {
    const inteiro = { ...base, formato: "inteiro" as const, cotas: null };
    expect(resolverValor(inteiro, { formato: "inteiro" }, 100000).exigeIntegral).toBe(true);
    expect(codigo(() => resolverValor(inteiro, { formato: "inteiro" }, 99999))).toBe("presente_esgotado");
  });
  it("presente esgotado e formato trocado são recusados", () => {
    expect(codigo(() => resolverValor(base, { formato: "cotas", cotas: 1 }, 0))).toBe("presente_esgotado");
    expect(codigo(() => resolverValor(base, { formato: "livre", valorCentavos: 1000 }, 5000))).toBe("formato_invalido");
  });
});

describe("regra 5: lista fechada", () => {
  const lista = { fechaEm: "2026-12-01" } as Lista;
  it("aceita até 23h59 do último dia em Brasília", () => {
    expect(listaAberta(lista, new Date("2026-12-01T23:59:00-03:00"))).toBe(true);
    expect(listaAberta(lista, new Date("2026-12-02T00:00:01-03:00"))).toBe(false);
  });
});

describe("dados do convidado", () => {
  const ok = { nome: " Maria  Silva ", whatsapp: "(11) 98888-7777", mensagem: "Parabéns!", mensagemPublica: true, consentimento: true };
  it("normaliza nome e WhatsApp com 55", () => {
    expect(validarConvidado(ok)).toEqual({ nome: "Maria Silva", whatsapp: "5511988887777", mensagem: "Parabéns!", mensagemPublica: true });
  });
  it("exige consentimento LGPD e WhatsApp válido", () => {
    expect(codigo(() => validarConvidado({ ...ok, consentimento: false }))).toBe("dados_invalidos");
    expect(codigo(() => validarConvidado({ ...ok, whatsapp: "123" }))).toBe("dados_invalidos");
  });
  it("mensagem vazia nunca é pública; mensagem longa é recusada", () => {
    expect(validarConvidado({ ...ok, mensagem: "  " }).mensagemPublica).toBe(false);
    expect(codigo(() => validarConvidado({ ...ok, mensagem: "a".repeat(501) }))).toBe("dados_invalidos");
  });
});

describe("taxa", () => {
  it("sai do valor do aniversariante; o convidado paga o preço cheio", () => {
    expect(calcularTaxa(15000, 4)).toEqual({ brutoCentavos: 15000, taxaCentavos: 600, liquidoCentavos: 14400 });
  });
});
