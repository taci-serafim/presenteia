"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Topo } from "@/components/topo";
import { Aviso, Cartao, Selo } from "@/components/ui/blocos";
import { Botao } from "@/components/ui/botao";
import { CampoTexto } from "@/components/ui/campos";
import { api, ErroApi } from "@/lib/api";
import { reais } from "@/lib/formato";

interface Pendente {
  id: string;
  codigo: string;
  nome: string;
  valorCentavos: number;
  presenteTitulo: string;
  listaSlug: string;
  homenageadoNome: string;
  criadaEm: string;
  vencida: boolean;
}

const CHAVE = "presenteia-admin";
const ler = () => {
  try {
    return sessionStorage.getItem(CHAVE) ?? "";
  } catch {
    return "";
  }
};

export default function Admin() {
  const [token, setToken] = useState("");
  const [rascunho, setRascunho] = useState("");
  const [pendentes, setPendentes] = useState<Pendente[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [certeza, setCerteza] = useState<{ id: string; acao: "confirmar" | "recusar" } | null>(null);

  useEffect(() => setToken(ler()), []);

  const carregar = useCallback(async (t: string) => {
    if (!t) return;
    try {
      const r = await api<{ pendentes: Pendente[] }>("/admin/pix", { headers: { Authorization: `Bearer ${t}` } });
      setPendentes(r.pendentes);
      setErro(null);
    } catch (e) {
      setPendentes(null);
      setErro(e instanceof ErroApi ? e.message : "Não carregou.");
      if (e instanceof ErroApi && e.status === 401) {
        setToken("");
        try {
          sessionStorage.removeItem(CHAVE);
        } catch {}
      }
    }
  }, []);

  useEffect(() => {
    carregar(token);
  }, [token, carregar]);

  function entrar(e: FormEvent) {
    e.preventDefault();
    try {
      sessionStorage.setItem(CHAVE, rascunho);
    } catch {}
    setToken(rascunho);
    setRascunho("");
  }

  async function executar(id: string, acao: "confirmar" | "recusar") {
    setCerteza(null);
    try {
      await api(`/admin/reservas/${id}/${acao}`, { method: "POST", headers: { Authorization: `Bearer ${token}` } });
      setAviso(acao === "confirmar" ? "Pix confirmado. O presente já aparece na lista." : "Pix recusado. A cota voltou pra lista.");
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : "Não deu certo.");
    }
    carregar(token);
  }

  return (
    <>
      <Topo />
      <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8">
        <div className="flex flex-col gap-2">
          <p className="rotulo">Admin ✱ Pix manual</p>
          <h1 className="titulo text-4xl">Pix para conferir</h1>
          <p className="text-apoio">
            Confira no extrato do banco se o Pix com o valor e o código chegou. Só confirme o que você viu entrar na conta.
          </p>
        </div>

        {!token ? (
          <form onSubmit={entrar} className="flex flex-col gap-3">
            <CampoTexto rotulo="Token de admin" type="password" autoComplete="off" value={rascunho} onChange={(e) => setRascunho(e.target.value)} />
            <Botao type="submit" variante="escuro" disabled={!rascunho}>
              Entrar
            </Botao>
          </form>
        ) : (
          <>
            {aviso && <Aviso variante="ok">{aviso}</Aviso>}
            {erro && <Aviso variante="erro">{erro}</Aviso>}
            {pendentes?.length === 0 && (
              <Cartao className="p-6">
                <p className="font-bold">Nenhum Pix esperando conferência ✱</p>
              </Cartao>
            )}
            <ul className="flex flex-col gap-4">
              {pendentes?.map((p) => (
                <li key={p.id}>
                  <Cartao className="flex flex-col gap-3 p-5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="titulo text-2xl">{reais(p.valorCentavos)}</span>
                      <span className="font-mono text-sm font-bold">{p.codigo}</span>
                    </div>
                    <p>
                      <strong>{p.nome}</strong> → {p.presenteTitulo} ({p.homenageadoNome})
                    </p>
                    <p className="text-sm text-apoio">
                      Pedido em {new Date(p.criadaEm).toLocaleString("pt-BR")}
                      {p.vencida && " · passou de 48 h: só confirma se o valor ainda couber no presente"}
                    </p>
                    {p.vencida && <Selo variante="amarelo">Prazo vencido</Selo>}
                    {certeza?.id === p.id ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold">
                          {certeza.acao === "confirmar" ? "O Pix está no extrato?" : "Recusar e liberar a cota?"}
                        </span>
                        <Botao variante={certeza.acao === "confirmar" ? "principal" : "escuro"} onClick={() => executar(p.id, certeza.acao)}>
                          Sim, {certeza.acao}
                        </Botao>
                        <Botao variante="contorno" onClick={() => setCerteza(null)}>
                          Cancelar
                        </Botao>
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        <Botao onClick={() => setCerteza({ id: p.id, acao: "confirmar" })}>Confirmar recebimento</Botao>
                        <Botao variante="contorno" onClick={() => setCerteza({ id: p.id, acao: "recusar" })}>
                          Recusar
                        </Botao>
                      </div>
                    )}
                  </Cartao>
                </li>
              ))}
            </ul>
          </>
        )}
      </main>
    </>
  );
}
