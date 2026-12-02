"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import QRCode from "qrcode";
import { useCallback, useEffect, useState } from "react";
import { Topo } from "@/components/topo";
import { Aviso, Cartao } from "@/components/ui/blocos";
import { Botao, BotaoLink } from "@/components/ui/botao";
import { api, ErroApi, type EstadoReserva } from "@/lib/api";
import { primeiroNome, reais } from "@/lib/formato";

function useRelogio(ate: string | undefined) {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!ate) return null;
  const s = Math.max(0, Math.floor((new Date(ate).getTime() - agora) / 1000));
  return { segundos: s, texto: `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}` };
}

export default function Pagamento() {
  const { reservaId } = useParams<{ reservaId: string }>();
  const router = useRouter();
  const [estado, setEstado] = useState<EstadoReserva | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [acao, setAcao] = useState(false);
  const [qr, setQr] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);

  const carregar = useCallback(async () => {
    try {
      const e = await api<EstadoReserva>(`/reservas/${reservaId}`);
      setEstado(e);
      setErro(null);
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : "Não conseguimos carregar o pagamento.");
    }
  }, [reservaId]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const status = estado?.reserva.status;
  // Aguardando confirmação do Pix: confere de novo a cada 10 s.
  useEffect(() => {
    if (status !== "aguardando_confirmacao") return;
    const t = setInterval(carregar, 10_000);
    return () => clearInterval(t);
  }, [status, carregar]);

  useEffect(() => {
    if (status === "convertida" && estado) router.replace(`/l/${estado.reserva.listaSlug}/obrigado?r=${reservaId}`);
  }, [status, estado, reservaId, router]);

  const pix = estado?.pagamento && estado.pagamento.modo === "pix_manual" ? estado.pagamento : null;
  useEffect(() => {
    if (pix) QRCode.toDataURL(pix.copiaECola, { margin: 1, width: 480, color: { dark: "#0b0b0b", light: "#ffffff" } }).then(setQr);
  }, [pix?.copiaECola]); // eslint-disable-line react-hooks/exhaustive-deps

  const relogio = useRelogio(status === "ativa" ? estado?.reserva.expiraEm : undefined);
  useEffect(() => {
    if (relogio?.segundos === 0) carregar();
  }, [relogio?.segundos, carregar]);

  async function postar(caminho: string) {
    setAcao(true);
    setErro(null);
    try {
      setEstado(await api<EstadoReserva>(`/reservas/${reservaId}/${caminho}`, { method: "POST" }));
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : "Não deu certo. Tente de novo.");
      await carregar();
    } finally {
      setAcao(false);
    }
  }

  async function copiar() {
    if (!pix) return;
    try {
      await navigator.clipboard.writeText(pix.copiaECola);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      setCopiado(false);
    }
  }

  if (!estado) {
    return (
      <>
        <Topo />
        <main className="mx-auto max-w-xl px-4 py-10">
          {erro ? (
            <Aviso variante="erro" titulo="Não achamos esse pagamento.">
              {erro}
            </Aviso>
          ) : (
            <p aria-busy className="text-apoio">
              Carregando seu pagamento…
            </p>
          )}
        </main>
      </>
    );
  }

  const r = estado.reserva;
  const nome = primeiroNome(r.homenageadoNome);
  const listaHref = `/l/${r.listaSlug}`;

  return (
    <>
      <Topo />
      <main className="mx-auto flex max-w-xl flex-col gap-6 px-4 py-8">
        <div className="flex flex-col gap-2">
          <p className="rotulo">Presente pra {nome} ✱ {r.presenteTitulo}</p>
          <h1 className="titulo text-4xl">{reais(r.valorCentavos)}</h1>
          {r.cotas && <p className="text-apoio">{r.cotas === 1 ? "1 cota" : `${r.cotas} cotas`}</p>}
        </div>

        {erro && <Aviso variante="erro">{erro}</Aviso>}

        {r.status === "ativa" && relogio && (
          <Aviso titulo={`Seu presente está reservado por ${relogio.texto}`}>
            Depois disso, ele volta pra lista e outra pessoa pode escolher.
          </Aviso>
        )}

        {r.status === "ativa" && estado.pagamento?.modo === "simulado" && (
          <Cartao className="flex flex-col gap-4 p-5">
            <p className="font-bold">Pagamento de teste</p>
            <p className="text-sm text-apoio">Este ambiente não cobra de verdade. Aperte o botão para simular o pagamento aprovado.</p>
            <Botao tamanho="lg" onClick={() => postar("simular-pagamento")} disabled={acao}>
              {acao ? "Confirmando…" : "Simular pagamento aprovado"}
            </Botao>
          </Cartao>
        )}

        {r.status === "ativa" && pix && (
          <Cartao className="flex flex-col gap-5 p-5">
            <div className="flex flex-col gap-1">
              <p className="font-bold">Pague com Pix</p>
              <p className="text-sm text-apoio">
                Abra o app do seu banco, escolha Pix copia e cola ou leia o QR. Confira se o valor é {reais(pix.valorCentavos)} e o
                recebedor é <strong className="text-tinta">{pix.recebedor}</strong>.
              </p>
            </div>
            <div className="mx-auto w-full max-w-64 rounded-xl border-2 border-tinta bg-papel p-2">
              {qr ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={qr} alt={`QR code do Pix de ${reais(pix.valorCentavos)}`} className="aspect-square w-full" />
              ) : (
                <div className="aspect-square w-full animate-pulse bg-neutro/50" />
              )}
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor="copia-e-cola" className="text-sm font-bold">
                Pix copia e cola
              </label>
              <textarea
                id="copia-e-cola"
                readOnly
                value={pix.copiaECola}
                onFocus={(e) => e.currentTarget.select()}
                className="h-24 w-full resize-none rounded-xl border-2 border-tinta bg-fundo p-3 font-mono text-xs break-all"
              />
              <Botao variante="escuro" onClick={copiar}>
                {copiado ? "Código copiado ✓" : "Copiar código Pix"}
              </Botao>
              <span aria-live="polite" className="sr-only">
                {copiado ? "Código copiado" : ""}
              </span>
            </div>
            <p className="text-sm text-apoio">
              Código do presente: <strong className="font-mono text-tinta">{pix.codigo}</strong>
            </p>
            <Botao tamanho="lg" onClick={() => postar("ja-paguei")} disabled={acao}>
              {acao ? "Avisando…" : "Já paguei"}
            </Botao>
          </Cartao>
        )}

        {r.status === "aguardando_confirmacao" && (
          <Cartao className="flex flex-col gap-3 p-5">
            <p className="titulo text-2xl">Recebemos seu aviso ✱</p>
            <p>
              Assim que o Pix for conferido, seu presente entra na lista de {nome}. Pode fechar esta página: a cota fica guardada
              pra você.
            </p>
            {pix && (
              <p className="text-sm text-apoio">
                Código do presente: <strong className="font-mono text-tinta">{pix.codigo}</strong>
              </p>
            )}
            <BotaoLink href={listaHref} variante="contorno">
              Voltar para a lista
            </BotaoLink>
          </Cartao>
        )}

        {r.status === "expirada" && (
          <Cartao className="flex flex-col gap-3 p-5">
            <p className="titulo text-2xl">O tempo acabou</p>
            <p>A reserva passou de 15 minutos e o presente voltou pra lista. Nenhum valor foi cobrado.</p>
            <BotaoLink href={listaHref} seta>
              Escolher de novo
            </BotaoLink>
          </Cartao>
        )}

        {r.status === "recusada" && (
          <Cartao className="flex flex-col gap-3 p-5">
            <p className="titulo text-2xl">Não encontramos esse Pix</p>
            <p>Se você pagou, guarde o comprovante e fale com quem criou a lista, informando o código do presente.</p>
            <BotaoLink href={listaHref} variante="contorno">
              Voltar para a lista
            </BotaoLink>
          </Cartao>
        )}

        {r.status === "convertida" && <p aria-busy>Presente confirmado! Abrindo…</p>}

        <Link href={listaHref} className="text-sm font-bold underline underline-offset-4">
          ← Lista de {nome}
        </Link>
      </main>
    </>
  );
}
