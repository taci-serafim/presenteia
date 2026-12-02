import type { Contribuicao, Lista, Presente } from "../dominio.js";
import type { DadosMemoria } from "./memoria.js";

// Dados de exemplo (sem pessoas reais). Datas relativas a hoje para a lista principal não fechar.
// Espelhado em supabase/seed.sql.

function dia(base: Date, deslocamento: number): string {
  const d = new Date(base.getTime() + deslocamento * 864e5);
  return d.toISOString().slice(0, 10);
}

export function dadosDeExemplo(agora = new Date()): DadosMemoria {
  const listas: Lista[] = [
    {
      id: "00000000-0000-4000-8000-000000000001",
      slug: "ana-30",
      donoId: null,
      homenageadoNome: "Ana Souza",
      homenageadoFotoUrl: null,
      menorDeIdade: false,
      dataAniversario: dia(agora, 10),
      fechaEm: dia(agora, 40),
      publica: true,
    },
    {
      id: "00000000-0000-4000-8000-000000000002",
      slug: "lucas-8",
      donoId: null,
      homenageadoNome: "Lucas",
      homenageadoFotoUrl: null,
      menorDeIdade: true,
      dataAniversario: dia(agora, 20),
      fechaEm: dia(agora, 50),
      publica: false,
    },
    {
      id: "00000000-0000-4000-8000-000000000003",
      slug: "bia-25",
      donoId: null,
      homenageadoNome: "Bia Lima",
      homenageadoFotoUrl: null,
      menorDeIdade: false,
      dataAniversario: dia(agora, -60),
      fechaEm: dia(agora, -30),
      publica: true,
    },
  ];

  const ana = listas[0].id;
  const bia = listas[2].id;
  const p = (x: Partial<Presente> & Pick<Presente, "id" | "listaId" | "titulo" | "tipo" | "formato" | "valorCentavos" | "ordem">): Presente => ({
    descricao: null,
    fotoUrl: null,
    cotas: null,
    linkLoja: null,
    local: null,
    ativo: true,
    ...x,
  });

  const presentes: Presente[] = [
    p({ id: "10000000-0000-4000-8000-000000000001", listaId: ana, ordem: 1, titulo: "Viagem para Jericoacoara", descricao: "Cinco dias de vento, rede e pôr do sol na duna.", tipo: "experiencia", formato: "cotas", valorCentavos: 150000, cotas: 10, local: "Jericoacoara, CE" }),
    p({ id: "10000000-0000-4000-8000-000000000002", listaId: ana, ordem: 2, titulo: "Aula de cerâmica", descricao: "Uma tarde de torno e mão na massa.", tipo: "experiencia", formato: "inteiro", valorCentavos: 28000, local: "São Paulo, SP" }),
    p({ id: "10000000-0000-4000-8000-000000000003", listaId: ana, ordem: 3, titulo: "Tênis de corrida", descricao: "Para a meia maratona de março.", tipo: "fisico", formato: "inteiro", valorCentavos: 49990, linkLoja: "https://example.com/tenis" }),
    p({ id: "10000000-0000-4000-8000-000000000004", listaId: ana, ordem: 4, titulo: "Livros do ano", descricao: "Qualquer valor ajuda a montar a estante.", tipo: "fisico", formato: "livre", valorCentavos: 30000 }),
    p({ id: "10000000-0000-4000-8000-000000000005", listaId: bia, ordem: 1, titulo: "Fone sem fio", tipo: "fisico", formato: "inteiro", valorCentavos: 35000 }),
  ];

  const c = (x: Pick<Contribuicao, "id" | "presenteId" | "valorCentavos" | "nome" | "mensagem" | "mensagemPublica"> & { cotas?: number }): Contribuicao => ({
    reservaId: x.id,
    listaId: presentes.find((pp) => pp.id === x.presenteId)!.listaId,
    cotas: x.cotas ?? null,
    whatsapp: "5511900000000",
    metodo: "simulado",
    confirmadaEm: new Date(agora.getTime() - 864e5).toISOString(),
    ...x,
  });

  const contribuicoes: Contribuicao[] = [
    c({ id: "20000000-0000-4000-8000-000000000001", presenteId: presentes[0].id, valorCentavos: 45000, cotas: 3, nome: "Marina", mensagem: "Que essa viagem seja só a primeira de muitas!", mensagemPublica: true }),
    c({ id: "20000000-0000-4000-8000-000000000002", presenteId: presentes[0].id, valorCentavos: 15000, cotas: 1, nome: "Tio Paulo", mensagem: "Manda foto da duna.", mensagemPublica: false }),
    c({ id: "20000000-0000-4000-8000-000000000003", presenteId: presentes[2].id, valorCentavos: 49990, nome: "Carol", mensagem: "Agora não tem desculpa pra não treinar.", mensagemPublica: true }),
    c({ id: "20000000-0000-4000-8000-000000000004", presenteId: presentes[3].id, valorCentavos: 12000, nome: "Rafa", mensagem: null, mensagemPublica: false }),
  ];

  return { listas, presentes, reservas: [], contribuicoes };
}
