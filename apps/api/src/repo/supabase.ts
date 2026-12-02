// Repositório Supabase. Usa a chave secret: roda só no servidor (decisão 9).
// Atomicidade nas funções SQL reservar_presente e confirmar_reserva.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Contribuicao, Lista, Presente, Reserva, StatusReserva } from "../dominio.js";
import type { NovaReserva, Repo, ReservaComContexto, ResultadoReserva } from "./tipos.js";

export type Linha = Record<string, any>;

export const lista = (l: Linha): Lista => ({
  id: l.id,
  slug: l.slug,
  donoId: l.dono_id,
  homenageadoNome: l.homenageado_nome,
  homenageadoFotoUrl: l.homenageado_foto_url,
  menorDeIdade: l.menor_de_idade,
  dataAniversario: l.data_aniversario,
  fechaEm: l.fecha_em,
  publica: l.publica,
});
export const presente = (p: Linha): Presente => ({
  id: p.id,
  listaId: p.lista_id,
  titulo: p.titulo,
  descricao: p.descricao,
  fotoUrl: p.foto_url,
  tipo: p.tipo,
  formato: p.formato,
  valorCentavos: p.valor_centavos,
  cotas: p.cotas,
  linkLoja: p.link_loja,
  local: p.local,
  ativo: p.ativo,
  ordem: p.ordem,
});
export const reserva = (r: Linha): Reserva => ({
  id: r.id,
  presenteId: r.presente_id,
  listaId: r.lista_id,
  valorCentavos: r.valor_centavos,
  cotas: r.cotas,
  nome: r.nome,
  whatsapp: r.whatsapp,
  mensagem: r.mensagem,
  mensagemPublica: r.mensagem_publica,
  metodo: r.metodo,
  status: r.status,
  expiraEm: new Date(r.expira_em).toISOString(),
  criadaEm: new Date(r.criada_em).toISOString(),
});
export const contribuicao = (c: Linha): Contribuicao => ({
  id: c.id,
  reservaId: c.reserva_id,
  presenteId: c.presente_id,
  listaId: c.lista_id,
  valorCentavos: c.valor_centavos,
  cotas: c.cotas,
  nome: c.nome,
  whatsapp: c.whatsapp,
  mensagem: c.mensagem,
  mensagemPublica: c.mensagem_publica,
  metodo: c.metodo,
  confirmadaEm: new Date(c.confirmada_em).toISOString(),
});

function ok<T>(r: { data: T; error: unknown }): T {
  if (r.error) throw r.error;
  return r.data;
}

export class RepoSupabase implements Repo {
  private db: SupabaseClient;
  constructor(url: string, chaveSecret: string) {
    this.db = createClient(url, chaveSecret, { auth: { persistSession: false } });
  }

  async listaPorSlug(slug: string) {
    const d = ok(await this.db.from("listas").select("*").eq("slug", slug).maybeSingle());
    return d ? lista(d) : null;
  }
  async lista(id: string) {
    const d = ok(await this.db.from("listas").select("*").eq("id", id).maybeSingle());
    return d ? lista(d) : null;
  }
  async presentesDaLista(listaId: string) {
    return (ok(await this.db.from("presentes").select("*").eq("lista_id", listaId).order("ordem")) ?? []).map(presente);
  }
  async presente(id: string) {
    const d = ok(await this.db.from("presentes").select("*").eq("id", id).maybeSingle());
    return d ? presente(d) : null;
  }
  async contribuicoesDaLista(listaId: string) {
    return (ok(await this.db.from("contribuicoes").select("*").eq("lista_id", listaId)) ?? []).map(contribuicao);
  }
  async reservasDaLista(listaId: string) {
    return (
      ok(await this.db.from("reservas").select("*").eq("lista_id", listaId).in("status", ["ativa", "aguardando_confirmacao"])) ?? []
    ).map(reserva);
  }
  async reserva(id: string) {
    const d = ok(await this.db.from("reservas").select("*").eq("id", id).maybeSingle());
    return d ? reserva(d) : null;
  }

  async criarReservaAtomica(n: NovaReserva, agora: Date): Promise<ResultadoReserva> {
    const d = ok(
      await this.db.rpc("reservar_presente", {
        p_presente: n.presenteId,
        p_lista: n.listaId,
        p_valor: n.valorCentavos,
        p_cotas: n.cotas,
        p_exige_integral: n.exigeIntegral,
        p_nome: n.nome,
        p_whatsapp: n.whatsapp,
        p_mensagem: n.mensagem,
        p_mensagem_publica: n.mensagemPublica,
        p_metodo: n.metodo,
        p_expira_em: n.expiraEm,
        p_agora: agora.toISOString(),
      }),
    ) as Linha;
    if (d.ok) return { ok: true, reserva: reserva(d.reserva) };
    return { ok: false, erro: d.erro, restanteCentavos: d.restante };
  }

  async mudarStatusReserva(
    id: string,
    de: StatusReserva[],
    para: StatusReserva,
    extra?: { expiraEm?: string; descartarMensagem?: boolean },
  ) {
    const campos: Linha = { status: para };
    if (extra?.expiraEm) campos.expira_em = extra.expiraEm;
    if (extra?.descartarMensagem) Object.assign(campos, { mensagem: null, mensagem_publica: false });
    const d = ok(await this.db.from("reservas").update(campos).eq("id", id).in("status", de).select().maybeSingle());
    return d ? reserva(d) : null;
  }

  async confirmarReserva(id: string, de: StatusReserva[], agora: Date) {
    const d = ok(await this.db.rpc("confirmar_reserva", { p_reserva: id, p_de: de, p_agora: agora.toISOString() })) as Linha | null;
    return d && d.id ? contribuicao(d) : null;
  }

  async reservasAguardando(): Promise<ReservaComContexto[]> {
    const d = ok(
      await this.db
        .from("reservas")
        .select("*, presentes(titulo), listas(slug, homenageado_nome)")
        .eq("status", "aguardando_confirmacao")
        .order("criada_em"),
    );
    return (d ?? []).map((r: Linha) => ({
      ...reserva(r),
      presenteTitulo: r.presentes?.titulo ?? "",
      listaSlug: r.listas?.slug ?? "",
      homenageadoNome: r.listas?.homenageado_nome ?? "",
    }));
  }
}
