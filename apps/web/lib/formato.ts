const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function reais(centavos: number): string {
  return moeda.format(centavos / 100);
}

/** Valor curto, sem centavos quando redondo: "R$ 150" ou "R$ 499,90". */
export function reaisCurto(centavos: number): string {
  return centavos % 100 === 0 ? `R$ ${(centavos / 100).toLocaleString("pt-BR")}` : reais(centavos);
}

const meses = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const mesesLongos = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/** "2026-12-11" → "11 de dez" (sem fuso: a data é só data). */
export function diaMes(data: string): string {
  const [, m, d] = data.split("-").map(Number);
  return `${d} de ${meses.at(m - 1)}`;
}

export function diaMesLongo(data: string): string {
  const [, m, d] = data.split("-").map(Number);
  return `${d} de ${mesesLongos.at(m - 1)}`;
}

export function primeiroNome(nome: string): string {
  return nome.trim().split(/\s+/)[0] ?? nome;
}

/** Máscara de WhatsApp enquanto digita: (11) 98888-7777 */
export function mascararTelefone(valor: string): string {
  const d = valor.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : "";
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}
