// Roda só com TEST_DATABASE_URL apontando para um banco DESCARTÁVEL (o esquema é recriado).
// Ex.: TEST_DATABASE_URL=postgres://postgres@localhost:5432/presenteia_teste npm test
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { criarApp } from "../src/app.js";
import { migrar } from "../src/migrar.js";
import { criarPool, RepoPostgres } from "../src/repo/postgres.js";

const URL = process.env.TEST_DATABASE_URL;
const raiz = path.resolve(__dirname, "../../..");
const VIAGEM = "10000000-0000-4000-8000-000000000001";
const CERAMICA = "10000000-0000-4000-8000-000000000002";
const TOKEN = "token-de-teste-bem-comprido";
const convidado = { nome: "Joana", whatsapp: "11 98888-7777", mensagem: "Oi!", mensagemPublica: true, consentimento: true };

describe.skipIf(!URL)("Postgres de verdade", () => {
  const pool = URL ? criarPool(URL) : (null as never);
  let req: (m: string, u: string, c?: unknown, h?: Record<string, string>) => Promise<{ status: number; json: any }>;

  beforeAll(async () => {
    await pool.query("drop schema public cascade; create schema public;");
    await migrar(pool, path.join(raiz, "db/migrations"), path.join(raiz, "db/seed-exemplo.sql"));
    await migrar(pool, path.join(raiz, "db/migrations")); // segunda vez não faz nada
    const app = criarApp({
      repo: new RepoPostgres(pool),
      pagamento: { modo: "pix_manual", pixChave: "teste@example.com", pixNome: "Presenteia", pixCidade: "Sao Paulo" },
      webOrigin: "http://localhost:3000",
      adminToken: TOKEN,
    });
    req = async (m, u, c, h = {}) => {
      const r = await app.request(u, { method: m, headers: { "Content-Type": "application/json", ...h }, body: c ? JSON.stringify(c) : undefined });
      return { status: r.status, json: await r.json().catch(() => null) };
    };
  });
  afterAll(async () => pool?.end());

  it("lista pública sem dados pessoais", async () => {
    const { status, json } = await req("GET", "/listas/ana-30");
    expect(status).toBe(200);
    expect(JSON.stringify(json)).not.toContain("5511900000000");
    expect(json.presentes.find((p: any) => p.id === VIAGEM).cotasRestantes).toBe(6);
  });

  it("disputa real pela última cota: só 6 de 10 passam", async () => {
    const t = await Promise.all(
      Array.from({ length: 10 }, () => req("POST", `/listas/ana-30/presentes/${VIAGEM}/reservas`, { ...convidado, formato: "cotas", cotas: 1 })),
    );
    expect(t.filter((x) => x.status === 201)).toHaveLength(6);
    expect(t.filter((x) => x.status === 409)).toHaveLength(4);
  });

  it("Pix: já paguei → admin confirma → vira contribuição uma vez só", async () => {
    const r = await req("POST", `/listas/ana-30/presentes/${CERAMICA}/reservas`, { ...convidado, formato: "inteiro" });
    expect(r.status).toBe(201);
    await req("POST", `/reservas/${r.json.reserva.id}/ja-paguei`);
    const auth = { Authorization: `Bearer ${TOKEN}` };
    expect((await req("GET", "/admin/pix", undefined, auth)).json.pendentes.map((p: any) => p.id)).toContain(r.json.reserva.id);
    expect((await req("POST", `/admin/reservas/${r.json.reserva.id}/confirmar`, undefined, auth)).status).toBe(200);
    expect((await req("POST", `/admin/reservas/${r.json.reserva.id}/confirmar`, undefined, auth)).status).toBe(409);
    const lista = await req("GET", "/listas/ana-30");
    expect(lista.json.presentes.find((p: any) => p.id === CERAMICA).esgotado).toBe(true);
    expect(lista.json.mensagens.map((m: any) => m.nome)).toContain("Joana");
  });

  it("trigger: presente pago não muda de valor nem é apagado", async () => {
    await expect(pool.query("update presentes set valor_centavos = 1 where id = $1", [VIAGEM])).rejects.toThrow(/presente_com_pagamento/);
    await expect(pool.query("delete from presentes where id = $1", [VIAGEM])).rejects.toThrow(/presente_com_pagamento/);
  });
});
