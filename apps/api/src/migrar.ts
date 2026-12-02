// Aplica as migrações de db/migrations em ordem, uma vez cada, ao subir a API.
// Mudança de esquema mexe com dinheiro: revisão humana antes do merge.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import type pg from "pg";

export async function migrar(db: pg.Pool, pasta: string, seedExemplo?: string) {
  const cliente = await db.connect();
  try {
    await cliente.query("select pg_advisory_lock(424242)"); // duas instâncias não migram juntas
    await cliente.query("create table if not exists schema_migrations (nome text primary key, aplicada_em timestamptz not null default now())");
    const feitas = new Set((await cliente.query("select nome from schema_migrations")).rows.map((r) => r.nome as string));
    const arquivos = readdirSync(pasta).filter((f) => f.endsWith(".sql")).sort();
    for (const nome of arquivos) {
      if (feitas.has(nome)) continue;
      console.log(`Aplicando migração ${nome}`);
      await cliente.query("begin");
      try {
        await cliente.query(readFileSync(path.join(pasta, nome), "utf8"));
        await cliente.query("insert into schema_migrations (nome) values ($1)", [nome]);
        await cliente.query("commit");
      } catch (e) {
        await cliente.query("rollback");
        throw e;
      }
    }
    if (seedExemplo) {
      const { rows } = await cliente.query("select count(*)::int as n from listas");
      if (rows[0].n === 0) {
        console.log("Banco vazio: inserindo listas de exemplo");
        await cliente.query("begin");
        await cliente.query(readFileSync(seedExemplo, "utf8"));
        await cliente.query("commit");
      }
    }
  } finally {
    await cliente.query("select pg_advisory_unlock(424242)").catch(() => {});
    cliente.release();
  }
}
