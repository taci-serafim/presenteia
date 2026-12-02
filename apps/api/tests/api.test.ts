import { beforeEach, describe, expect, it } from "vitest";
import { criarApp } from "../src/rotas.js";
import { RepoMemoria } from "../src/repo/memoria.js";
import { dadosDeExemplo } from "../src/repo/seed.js";
import type { Metodo } from "../src/dominio.js";

const VIAGEM = "10000000-0000-4000-8000-000000000001"; // 10 cotas de R$ 150, 4 pagas
const CERAMICA = "10000000-0000-4000-8000-000000000002"; // inteiro, livre
const TENIS = "10000000-0000-4000-8000-000000000003"; // inteiro, já pago
const LIVROS = "10000000-0000-4000-8000-000000000004"; // livre, R$ 300, R$ 120 pagos
const FONE_BIA = "10000000-0000-4000-8000-000000000005"; // lista fechada
const TOKEN = "token-de-teste-bem-comprido";

let relogio: Date;
function montar(modo: Metodo = "simulado") {
  relogio = new Date();
  const app = criarApp({
    repo: new RepoMemoria(dadosDeExemplo(new Date())),
    pagamento: { modo, pixChave: "teste@example.com", pixNome: "Presenteia", pixCidade: "Sao Paulo" },
    webOrigin: "http://localhost:3000",
    adminToken: TOKEN,
    agora: () => relogio,
  });
  const req = async (metodo: string, url: string, corpo?: unknown, headers: Record<string, string> = {}) => {
    const r = await app.request(url, {
      method: metodo,
      headers: { "Content-Type": "application/json", ...headers },
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
    return { status: r.status, json: (await r.json().catch(() => null)) as any };
  };
  return req;
}

const convidado = { nome: "Joana", whatsapp: "11 98888-7777", mensagem: "Feliz aniversário!", mensagemPublica: true, consentimento: true };

describe("página pública da lista", () => {
  let req: ReturnType<typeof montar>;
  beforeEach(() => {
    req = montar();
  });

  it("mostra progresso e nunca WhatsApp, valor por pessoa ou mensagem privada (regras 2 e 3)", async () => {
    const { status, json } = await req("GET", "/listas/ana-30");
    expect(status).toBe(200);
    const texto = JSON.stringify(json);
    expect(texto).not.toContain("5511900000000");
    expect(texto).not.toContain("whatsapp");
    expect(texto).not.toContain("Manda foto da duna"); // mensagem privada do Tio Paulo
    expect(json.mensagens.map((m: any) => m.nome)).toEqual(expect.arrayContaining(["Marina", "Carol"]));
    expect(json.mensagens[0]).not.toHaveProperty("valorCentavos");
    const viagem = json.presentes.find((p: any) => p.id === VIAGEM);
    expect(viagem).toMatchObject({ cotasTotal: 10, cotasRestantes: 6, restanteCentavos: 90000, esgotado: false });
    expect(json.presentes.find((p: any) => p.id === TENIS).esgotado).toBe(true);
  });

  it("lista inexistente dá 404 com mensagem em português", async () => {
    const { status, json } = await req("GET", "/listas/nao-existe");
    expect(status).toBe(404);
    expect(json.mensagem).toMatch(/Confira o link/);
  });
});

describe("reserva e pagamento simulado", () => {
  let req: ReturnType<typeof montar>;
  beforeEach(() => {
    req = montar("simulado");
  });

  it("cria reserva, confirma e publica a mensagem só depois do pagamento (regras 7 e 10)", async () => {
    const r = await req("POST", `/listas/ana-30/presentes/${VIAGEM}/reservas`, { ...convidado, formato: "cotas", cotas: 2 });
    expect(r.status).toBe(201);
    expect(r.json.reserva).toMatchObject({ status: "ativa", valorCentavos: 30000 });
    expect(r.json.pagamento).toEqual({ modo: "simulado" });

    let lista = await req("GET", "/listas/ana-30");
    expect(lista.json.mensagens.map((m: any) => m.nome)).not.toContain("Joana");
    expect(lista.json.presentes.find((p: any) => p.id === VIAGEM).cotasRestantes).toBe(4); // reservado conta

    const pago = await req("POST", `/reservas/${r.json.reserva.id}/simular-pagamento`);
    expect(pago.json.reserva.status).toBe("convertida");
    lista = await req("GET", "/listas/ana-30");
    expect(lista.json.mensagens.map((m: any) => m.nome)).toContain("Joana");

    const denovo = await req("POST", `/reservas/${r.json.reserva.id}/simular-pagamento`);
    expect(denovo.status).toBe(409);
  });

  it("disputa da última cota: só um leva (regra 4)", async () => {
    const tentativas = await Promise.all(
      Array.from({ length: 8 }, () => req("POST", `/listas/ana-30/presentes/${VIAGEM}/reservas`, { ...convidado, formato: "cotas", cotas: 1 })),
    );
    expect(tentativas.filter((t) => t.status === 201)).toHaveLength(6);
    expect(tentativas.filter((t) => t.status === 409)).toHaveLength(2);
  });

  it("presente inteiro: o segundo convidado é barrado", async () => {
    const a = await req("POST", `/listas/ana-30/presentes/${CERAMICA}/reservas`, { ...convidado, formato: "inteiro" });
    const b = await req("POST", `/listas/ana-30/presentes/${CERAMICA}/reservas`, { ...convidado, formato: "inteiro" });
    expect(a.status).toBe(201);
    expect(b.status).toBe(409);
    expect(b.json.erro).toBe("presente_esgotado");
  });

  it("valor livre acima do que falta é recusado com o restante", async () => {
    const r = await req("POST", `/listas/ana-30/presentes/${LIVROS}/reservas`, { ...convidado, formato: "livre", valorCentavos: 18001 });
    expect(r.status).toBe(409);
    expect(r.json).toMatchObject({ erro: "valor_excede", restanteCentavos: 18000 });
  });

  it("lista fechada não recebe presente (regra 5)", async () => {
    const r = await req("POST", `/listas/bia-25/presentes/${FONE_BIA}/reservas`, { ...convidado, formato: "inteiro" });
    expect(r.status).toBe(409);
    expect(r.json.erro).toBe("lista_fechada");
  });

  it("presente de outra lista não pode ser reservado por esta (regra 1)", async () => {
    const r = await req("POST", `/listas/ana-30/presentes/${FONE_BIA}/reservas`, { ...convidado, formato: "inteiro" });
    expect(r.status).toBe(404);
  });

  it("sem consentimento não reserva e aponta o campo", async () => {
    const r = await req("POST", `/listas/ana-30/presentes/${VIAGEM}/reservas`, { ...convidado, consentimento: false, formato: "cotas", cotas: 1 });
    expect(r.status).toBe(422);
    expect(r.json.campos).toHaveProperty("consentimento");
  });

  it("após 15 minutos a reserva expira, libera a cota e descarta a mensagem", async () => {
    const r = await req("POST", `/listas/ana-30/presentes/${VIAGEM}/reservas`, { ...convidado, formato: "cotas", cotas: 6 });
    expect((await req("GET", "/listas/ana-30")).json.presentes.find((p: any) => p.id === VIAGEM).esgotado).toBe(true);
    relogio = new Date(relogio.getTime() + 16 * 60_000);
    const status = await req("GET", `/reservas/${r.json.reserva.id}`);
    expect(status.json.reserva.status).toBe("expirada");
    const pagar = await req("POST", `/reservas/${r.json.reserva.id}/simular-pagamento`);
    expect(pagar.status).toBe(410);
    expect((await req("GET", "/listas/ana-30")).json.presentes.find((p: any) => p.id === VIAGEM).cotasRestantes).toBe(6);
  });
});

describe("Pix manual com confirmação do admin", () => {
  let req: ReturnType<typeof montar>;
  beforeEach(() => {
    req = montar("pix_manual");
  });
  const auth = { Authorization: `Bearer ${TOKEN}` };

  it("gera copia e cola, espera o admin e só então vira contribuição (regra 7)", async () => {
    const r = await req("POST", `/listas/ana-30/presentes/${VIAGEM}/reservas`, { ...convidado, formato: "cotas", cotas: 1 });
    expect(r.json.pagamento.modo).toBe("pix_manual");
    expect(r.json.pagamento.copiaECola).toMatch(/^000201/);
    expect(r.json.pagamento.copiaECola).toContain("5406150.00");

    const simulado = await req("POST", `/reservas/${r.json.reserva.id}/simular-pagamento`);
    expect(simulado.status).toBe(409); // não dá para pular o admin

    const avisou = await req("POST", `/reservas/${r.json.reserva.id}/ja-paguei`);
    expect(avisou.json.reserva.status).toBe("aguardando_confirmacao");

    relogio = new Date(relogio.getTime() + 60 * 60_000); // 1 h depois continua segurando a cota
    expect((await req("GET", "/listas/ana-30")).json.presentes.find((p: any) => p.id === VIAGEM).cotasRestantes).toBe(5);

    const fila = await req("GET", "/admin/pix", undefined, auth);
    expect(fila.json.pendentes).toHaveLength(1);
    expect(fila.json.pendentes[0]).toMatchObject({ nome: "Joana", valorCentavos: 15000 });

    const ok = await req("POST", `/admin/reservas/${r.json.reserva.id}/confirmar`, undefined, auth);
    expect(ok.status).toBe(200);
    expect((await req("GET", "/listas/ana-30")).json.mensagens.map((m: any) => m.nome)).toContain("Joana");
    expect((await req("GET", "/admin/pix", undefined, auth)).json.pendentes).toHaveLength(0);
  });

  it("admin recusa: valor liberado e mensagem descartada", async () => {
    const r = await req("POST", `/listas/ana-30/presentes/${VIAGEM}/reservas`, { ...convidado, formato: "cotas", cotas: 6 });
    await req("POST", `/reservas/${r.json.reserva.id}/ja-paguei`);
    await req("POST", `/admin/reservas/${r.json.reserva.id}/recusar`, undefined, auth);
    const lista = await req("GET", "/listas/ana-30");
    expect(lista.json.presentes.find((p: any) => p.id === VIAGEM).cotasRestantes).toBe(6);
    expect(lista.json.mensagens.map((m: any) => m.nome)).not.toContain("Joana");
  });

  it("Pix conferido depois de 48 h só confirma se ainda couber no presente", async () => {
    const r = await req("POST", `/listas/ana-30/presentes/${VIAGEM}/reservas`, { ...convidado, formato: "cotas", cotas: 6 });
    await req("POST", `/reservas/${r.json.reserva.id}/ja-paguei`);
    relogio = new Date(relogio.getTime() + 49 * 3600_000);
    const outro = await req("POST", `/listas/ana-30/presentes/${VIAGEM}/reservas`, { ...convidado, formato: "cotas", cotas: 1 });
    expect(outro.status).toBe(201);
    const tarde = await req("POST", `/admin/reservas/${r.json.reserva.id}/confirmar`, undefined, auth);
    expect(tarde.status).toBe(409);
    expect(tarde.json.erro).toBe("valor_excede");
  });

  it("admin sem token ou com token errado é barrado", async () => {
    expect((await req("GET", "/admin/pix")).status).toBe(401);
    expect((await req("GET", "/admin/pix", undefined, { Authorization: "Bearer errado" })).status).toBe(401);
  });

  it("sem chave Pix configurada, avisa em vez de gerar Pix quebrado", async () => {
    const app = criarApp({
      repo: new RepoMemoria(dadosDeExemplo()),
      pagamento: { modo: "pix_manual" },
      webOrigin: "http://localhost:3000",
    });
    const r = await app.request(`/listas/ana-30/presentes/${VIAGEM}/reservas`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...convidado, formato: "cotas", cotas: 1 }),
    });
    expect(r.status).toBe(503);
  });
});
