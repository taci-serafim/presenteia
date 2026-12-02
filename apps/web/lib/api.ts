// A web só fala com a API (decisão 3 e 9). Nunca com o banco.

/** Aceita "meusite.onrender.com" (como o Render entrega) ou a URL completa. */
const comProtocolo = (url: string) => (/^https?:\/\//.test(url) ? url : `https://${url}`);

export const API_URL = comProtocolo(process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8787");
export const SITE_URL = comProtocolo(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000");

export type Formato = "inteiro" | "cotas" | "livre";

export interface PresentePublico {
  id: string;
  titulo: string;
  descricao: string | null;
  fotoUrl: string | null;
  tipo: "fisico" | "experiencia";
  formato: Formato;
  local: string | null;
  linkLoja: string | null;
  valorCentavos: number;
  restanteCentavos: number;
  valorCotaCentavos: number | null;
  cotasTotal: number | null;
  cotasRestantes: number | null;
  esgotado: boolean;
}

export interface ListaPublica {
  lista: {
    slug: string;
    homenageadoNome: string;
    homenageadoFotoUrl: string | null;
    dataAniversario: string;
    fechaEm: string;
    aberta: boolean;
    publica: boolean;
  };
  presentes: PresentePublico[];
  mensagens: { nome: string; mensagem: string; presenteTitulo: string }[];
}

export type StatusReserva = "ativa" | "aguardando_confirmacao" | "convertida" | "expirada" | "recusada";

export interface EstadoReserva {
  reserva: {
    id: string;
    status: StatusReserva;
    metodo: "simulado" | "pix_manual";
    valorCentavos: number;
    cotas: number | null;
    expiraEm: string;
    presenteTitulo: string;
    listaSlug: string;
    homenageadoNome: string;
  };
  pagamento:
    | null
    | { modo: "simulado" }
    | { modo: "pix_manual"; copiaECola: string; codigo: string; valorCentavos: number; recebedor: string };
}

export class ErroApi extends Error {
  constructor(
    public status: number,
    public corpo: { erro?: string; mensagem?: string; campos?: Record<string, string>; restanteCentavos?: number },
  ) {
    super(corpo.mensagem ?? "Não deu certo. Tente de novo.");
  }
}

export async function api<T>(caminho: string, init?: RequestInit): Promise<T> {
  let r: Response;
  try {
    r = await fetch(`${API_URL}${caminho}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
      cache: "no-store",
    });
  } catch {
    throw new ErroApi(0, { erro: "sem_conexao", mensagem: "Sem conexão com o Presenteia? agora. Confira sua internet e tente de novo." });
  }
  const corpo = await r.json().catch(() => ({}));
  if (!r.ok) throw new ErroApi(r.status, corpo);
  return corpo as T;
}
