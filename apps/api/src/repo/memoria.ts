import { randomUUID } from "node:crypto";
import { calcularRestante, type Contribuicao, type Lista, type Presente, type Reserva } from "../dominio.js";
import type { NovaReserva, Repo, ReservaComContexto, ResultadoReserva } from "./tipos.js";

export interface DadosMemoria {
  listas: Lista[];
  presentes: Presente[];
  reservas: Reserva[];
  contribuicoes: Contribuicao[];
}

/** Repositório em memória para desenvolvimento e testes. Some ao reiniciar. */
export class RepoMemoria implements Repo {
  constructor(private d: DadosMemoria) {}

  async listaPorSlug(slug: string) {
    return this.d.listas.find((l) => l.slug === slug) ?? null;
  }
  async lista(id: string) {
    return this.d.listas.find((l) => l.id === id) ?? null;
  }
  async presentesDaLista(listaId: string) {
    return this.d.presentes.filter((p) => p.listaId === listaId).sort((a, b) => a.ordem - b.ordem);
  }
  async presente(id: string) {
    return this.d.presentes.find((p) => p.id === id) ?? null;
  }
  async contribuicoesDaLista(listaId: string) {
    return this.d.contribuicoes.filter((c) => c.listaId === listaId);
  }
  async reservasDaLista(listaId: string) {
    return this.d.reservas.filter((r) => r.listaId === listaId);
  }
  async reserva(id: string) {
    return this.d.reservas.find((r) => r.id === id) ?? null;
  }

  // Sem nenhum await entre ler e gravar: o Node não intercala outra requisição aqui.
  async criarReservaAtomica(nova: NovaReserva, agora: Date): Promise<ResultadoReserva> {
    const presente = this.d.presentes.find((p) => p.id === nova.presenteId);
    if (!presente) return { ok: false, erro: "presente_esgotado", restanteCentavos: 0 };
    const restante = calcularRestante(presente, this.d.contribuicoes, this.d.reservas, agora);
    if (nova.exigeIntegral && restante !== presente.valorCentavos)
      return { ok: false, erro: "presente_esgotado", restanteCentavos: restante };
    if (nova.valorCentavos > restante) return { ok: false, erro: "valor_excede", restanteCentavos: restante };
    const reserva: Reserva = {
      id: randomUUID(),
      presenteId: nova.presenteId,
      listaId: nova.listaId,
      valorCentavos: nova.valorCentavos,
      cotas: nova.cotas,
      nome: nova.nome,
      whatsapp: nova.whatsapp,
      mensagem: nova.mensagem,
      mensagemPublica: nova.mensagemPublica,
      metodo: nova.metodo,
      status: "ativa",
      expiraEm: nova.expiraEm,
      criadaEm: agora.toISOString(),
    };
    this.d.reservas.push(reserva);
    return { ok: true, reserva };
  }

  async mudarStatusReserva(
    id: string,
    de: Reserva["status"][],
    para: Reserva["status"],
    extra?: { expiraEm?: string; descartarMensagem?: boolean },
  ) {
    const r = this.d.reservas.find((x) => x.id === id);
    if (!r || !de.includes(r.status)) return null;
    r.status = para;
    if (extra?.expiraEm) r.expiraEm = extra.expiraEm;
    if (extra?.descartarMensagem) {
      r.mensagem = null;
      r.mensagemPublica = false;
    }
    return r;
  }

  async confirmarReserva(id: string, de: Reserva["status"][], agora: Date) {
    const r = this.d.reservas.find((x) => x.id === id);
    if (!r || !de.includes(r.status)) return null;
    r.status = "convertida";
    const c: Contribuicao = {
      id: randomUUID(),
      reservaId: r.id,
      presenteId: r.presenteId,
      listaId: r.listaId,
      valorCentavos: r.valorCentavos,
      cotas: r.cotas,
      nome: r.nome,
      whatsapp: r.whatsapp,
      mensagem: r.mensagem,
      mensagemPublica: r.mensagemPublica,
      metodo: r.metodo,
      confirmadaEm: agora.toISOString(),
    };
    this.d.contribuicoes.push(c);
    return c;
  }

  async reservasAguardando(): Promise<ReservaComContexto[]> {
    return this.d.reservas
      .filter((r) => r.status === "aguardando_confirmacao")
      .sort((a, b) => a.criadaEm.localeCompare(b.criadaEm))
      .map((r) => {
        const p = this.d.presentes.find((x) => x.id === r.presenteId)!;
        const l = this.d.listas.find((x) => x.id === r.listaId)!;
        return { ...r, presenteTitulo: p.titulo, listaSlug: l.slug, homenageadoNome: l.homenageadoNome };
      });
  }
}
