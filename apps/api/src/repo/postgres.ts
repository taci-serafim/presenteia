// Repositório Postgres (Render). Só a API conecta (decisão 9).
// Atomicidade nas funções SQL reservar_presente e confirmar_reserva (db/migrations).
import pg from "pg";
import type { StatusReserva } from "../dominio.js";
import { contribuicao, lista, presente, reserva, type Linha } from "./supabase.js";
import type { NovaReserva, Repo, ReservaComContexto, ResultadoReserva } from "./tipos.js";

// Coluna date volta como texto AAAA-MM-DD, sem fuso.
pg.types.setTypeParser(1082, (v: string) => v);

export function criarPool(url: string) {
  const local = /@(localhost|127\.0\.0\.1)|host=\/tmp/.test(url);
  return new pg.Pool({ connectionString: url, max: 5, ssl: local ? false : { rejectUnauthorized: false } });
}

export class RepoPostgres implements Repo {
  constructor(private db: pg.Pool) {}

  private async um(sql: string, params: unknown[] = []) {
    return (await this.db.query(sql, params)).rows[0] as Linha | undefined;
  }
  private async varios(sql: string, params: unknown[] = []) {
    return (await this.db.query(sql, params)).rows as Linha[];
  }

  async listaPorSlug(slug: string) {
    const d = await this.um("select * from listas where slug = $1", [slug]);
    return d ? lista(d) : null;
  }
  async lista(id: string) {
    const d = await this.um("select * from listas where id = $1", [id]);
    return d ? lista(d) : null;
  }
  async presentesDaLista(listaId: string) {
    return (await this.varios("select * from presentes where lista_id = $1 order by ordem", [listaId])).map(presente);
  }
  async presente(id: string) {
    const d = await this.um("select * from presentes where id = $1", [id]);
    return d ? presente(d) : null;
  }
  async contribuicoesDaLista(listaId: string) {
    return (await this.varios("select * from contribuicoes where lista_id = $1", [listaId])).map(contribuicao);
  }
  async reservasDaLista(listaId: string) {
    return (
      await this.varios("select * from reservas where lista_id = $1 and status in ('ativa', 'aguardando_confirmacao')", [listaId])
    ).map(reserva);
  }
  async reserva(id: string) {
    const d = await this.um("select * from reservas where id = $1", [id]);
    return d ? reserva(d) : null;
  }

  async criarReservaAtomica(n: NovaReserva, agora: Date): Promise<ResultadoReserva> {
    const d = await this.um(
      "select reservar_presente($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) as r",
      [n.presenteId, n.listaId, n.valorCentavos, n.cotas, n.exigeIntegral, n.nome, n.whatsapp, n.mensagem, n.mensagemPublica, n.metodo, n.expiraEm, agora.toISOString()],
    );
    const r = d!.r as Linha;
    if (r.ok) return { ok: true, reserva: reserva(r.reserva) };
    return { ok: false, erro: r.erro, restanteCentavos: r.restante };
  }

  async mudarStatusReserva(
    id: string,
    de: StatusReserva[],
    para: StatusReserva,
    extra?: { expiraEm?: string; descartarMensagem?: boolean },
  ) {
    const d = await this.um(
      `update reservas set status = $3,
         expira_em = coalesce($4::timestamptz, expira_em),
         mensagem = case when $5 then null else mensagem end,
         mensagem_publica = case when $5 then false else mensagem_publica end
       where id = $1 and status = any($2::text[]) returning *`,
      [id, de, para, extra?.expiraEm ?? null, extra?.descartarMensagem ?? false],
    );
    return d ? reserva(d) : null;
  }

  async confirmarReserva(id: string, de: StatusReserva[], agora: Date) {
    const d = await this.um("select (confirmar_reserva($1, $2::text[], $3)).*", [id, de, agora.toISOString()]);
    return d && d.id ? contribuicao(d) : null;
  }

  async reservasAguardando(): Promise<ReservaComContexto[]> {
    const linhas = await this.varios(
      `select r.*, p.titulo as presente_titulo, l.slug as lista_slug, l.homenageado_nome
         from reservas r join presentes p on p.id = r.presente_id join listas l on l.id = r.lista_id
        where r.status = 'aguardando_confirmacao' order by r.criada_em`,
    );
    return linhas.map((r) => ({
      ...reserva(r),
      presenteTitulo: r.presente_titulo,
      listaSlug: r.lista_slug,
      homenageadoNome: r.homenageado_nome,
    }));
  }
}
