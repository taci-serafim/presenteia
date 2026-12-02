"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Aviso, Cartao } from "@/components/ui/blocos";
import { Botao } from "@/components/ui/botao";
import { CampoArea, CampoTexto, Escolha, Marcar } from "@/components/ui/campos";
import { api, ErroApi, type EstadoReserva, type PresentePublico } from "@/lib/api";
import { mascararTelefone, reais, reaisCurto } from "@/lib/formato";

const MAX_MENSAGEM = 500;

export function FormularioPresente({
  slug,
  presente: p,
  nomeAniversariante,
}: {
  slug: string;
  presente: PresentePublico;
  nomeAniversariante: string;
}) {
  const router = useRouter();
  const [cotas, setCotas] = useState(1);
  const [valorLivre, setValorLivre] = useState("");
  const [nome, setNome] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [visibilidade, setVisibilidade] = useState("privada");
  const [consentimento, setConsentimento] = useState(false);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const maxCotas = p.cotasRestantes ?? 1;
  const centavosLivre = Math.round(Number(valorLivre.replace(/\./g, "").replace(",", ".")) * 100) || 0;
  const total =
    p.formato === "cotas" ? (p.valorCotaCentavos ?? 0) * cotas : p.formato === "livre" ? centavosLivre : p.valorCentavos;

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErroGeral(null);
    const locais: Record<string, string> = {};
    if (p.formato === "livre" && (centavosLivre < 100 || centavosLivre > p.restanteCentavos))
      locais.valor = `Escolha um valor entre R$ 1 e ${reais(p.restanteCentavos)}.`;
    if (Object.keys(locais).length) {
      setErros(locais);
      return;
    }
    setEnviando(true);
    try {
      const corpo = {
        formato: p.formato,
        cotas: p.formato === "cotas" ? cotas : undefined,
        valorCentavos: p.formato === "livre" ? centavosLivre : undefined,
        nome,
        whatsapp,
        mensagem,
        mensagemPublica: visibilidade === "publica",
        consentimento,
      };
      const r = await api<EstadoReserva>(`/listas/${encodeURIComponent(slug)}/presentes/${p.id}/reservas`, {
        method: "POST",
        body: JSON.stringify(corpo),
      });
      router.push(`/pagamento/${r.reserva.id}`);
    } catch (err) {
      setEnviando(false);
      if (err instanceof ErroApi) {
        setErros(err.corpo.campos ?? {});
        const extra =
          err.corpo.erro === "valor_excede" && typeof err.corpo.restanteCentavos === "number"
            ? ` Agora faltam ${reais(err.corpo.restanteCentavos)}.`
            : "";
        setErroGeral((err.corpo.mensagem ?? err.message) + extra);
        if (err.corpo.erro === "valor_excede" || err.corpo.erro === "presente_esgotado") router.refresh();
      } else {
        setErroGeral("Não deu certo. Tente de novo.");
      }
    }
  }

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-5">
      {p.formato === "cotas" && (
        <div className="flex flex-col gap-2">
          <span className="text-sm font-bold" id="rotulo-cotas">
            Quantas cotas? <span className="font-normal text-apoio">({reaisCurto(p.valorCotaCentavos ?? 0)} cada)</span>
          </span>
          <div className="flex items-center gap-3" role="group" aria-labelledby="rotulo-cotas">
            <Botao type="button" variante="contorno" aria-label="Menos uma cota" disabled={cotas <= 1} onClick={() => setCotas((c) => Math.max(1, c - 1))}>
              −
            </Botao>
            <output aria-live="polite" className="titulo min-w-12 text-center text-3xl">
              {cotas}
            </output>
            <Botao type="button" variante="contorno" aria-label="Mais uma cota" disabled={cotas >= maxCotas} onClick={() => setCotas((c) => Math.min(maxCotas, c + 1))}>
              +
            </Botao>
            <span className="text-sm text-apoio">de {maxCotas} disponíveis</span>
          </div>
        </div>
      )}

      {p.formato === "livre" && (
        <div className="flex flex-col gap-2">
          <CampoTexto
            rotulo="Quanto você quer dar?"
            inputMode="decimal"
            placeholder="0,00"
            value={valorLivre}
            onChange={(e) => setValorLivre(e.target.value.replace(/[^\d,.]/g, ""))}
            erro={erros.valor}
            ajuda={`Qualquer valor de R$ 1 até ${reais(p.restanteCentavos)}.`}
          />
          <div className="flex flex-wrap gap-2">
            {[5000, 10000, p.restanteCentavos]
              .filter((v, i, a) => v <= p.restanteCentavos && a.indexOf(v) === i)
              .map((v) => (
                <Botao key={v} type="button" variante="contorno" onClick={() => setValorLivre((v / 100).toFixed(2).replace(".", ","))}>
                  {v === p.restanteCentavos ? `Completar (${reaisCurto(v)})` : reaisCurto(v)}
                </Botao>
              ))}
          </div>
        </div>
      )}

      <CampoTexto rotulo="Seu nome" autoComplete="name" value={nome} onChange={(e) => setNome(e.target.value)} erro={erros.nome} />
      <CampoTexto
        rotulo="Seu WhatsApp"
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        placeholder="(11) 98888-7777"
        value={whatsapp}
        onChange={(e) => setWhatsapp(mascararTelefone(e.target.value))}
        erro={erros.whatsapp}
        ajuda={`Só ${nomeAniversariante} vê, pra poder te agradecer.`}
      />
      <CampoArea
        rotulo={`Recado pra ${nomeAniversariante} (opcional)`}
        maxLength={MAX_MENSAGEM}
        value={mensagem}
        onChange={(e) => setMensagem(e.target.value)}
        erro={erros.mensagem}
        ajuda={`${mensagem.length}/${MAX_MENSAGEM} · Só aparece depois que o pagamento for confirmado.`}
      />
      {mensagem.trim() && (
        <Escolha
          rotulo="Quem pode ler o recado?"
          valor={visibilidade}
          aoMudar={setVisibilidade}
          opcoes={[
            { valor: "privada", titulo: `Só ${nomeAniversariante}`, descricao: "Fica entre vocês." },
            { valor: "publica", titulo: "Todo mundo da lista", descricao: "Aparece em Recados, com seu nome. O valor nunca aparece." },
          ]}
        />
      )}
      <Marcar checked={consentimento} onChange={(e) => setConsentimento(e.target.checked)} erro={erros.consentimento}>
        Pode guardar meu WhatsApp para {nomeAniversariante} me agradecer. Ele não aparece na lista e não é usado para mais nada.
      </Marcar>

      <Cartao className="flex flex-col gap-4 p-5">
        <div className="flex items-baseline justify-between gap-4">
          <span className="font-bold">Total</span>
          <span className="titulo text-3xl">{reais(total)}</span>
        </div>
        <p className="text-sm text-apoio">
          Você paga exatamente esse valor, sem taxa.{" "}
          <Link href="/como-funciona" target="_blank" className="font-semibold text-tinta underline underline-offset-4">
            Como funciona
          </Link>
        </p>
        {erroGeral && <Aviso variante="erro">{erroGeral}</Aviso>}
        <Botao type="submit" tamanho="lg" disabled={enviando || total <= 0} seta>
          {enviando ? "Reservando seu presente…" : "Ir para o pagamento"}
        </Botao>
        <p className="text-xs text-apoio">Ao continuar, seu presente fica reservado por 15 minutos.</p>
      </Cartao>
    </form>
  );
}
