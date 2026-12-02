import type { PresentePublico } from "@/lib/api";
import { reaisCurto } from "@/lib/formato";
import { BotaoLink, classesBotao } from "./ui/botao";
import { Cartao, FotoPresente, Progresso, Selo } from "./ui/blocos";

/** Linha de progresso no tom do produto, por formato. */
export function resumoProgresso(p: PresentePublico): string {
  if (p.esgotado) return "Presente completo";
  if (p.formato === "cotas") return `Faltam ${p.cotasRestantes} de ${p.cotasTotal} cotas · ${reaisCurto(p.valorCotaCentavos ?? 0)} cada`;
  if (p.formato === "livre") {
    return p.restanteCentavos === p.valorCentavos
      ? `Qualquer valor até ${reaisCurto(p.valorCentavos)}`
      : `Faltam ${reaisCurto(p.restanteCentavos)} de ${reaisCurto(p.valorCentavos)}`;
  }
  return reaisCurto(p.valorCentavos);
}

export function CartaoPresente({
  presente: p,
  href,
  aberta,
  indice = 0,
}: {
  presente: PresentePublico;
  href: string;
  aberta: boolean;
  indice?: number;
}) {
  const pago = p.valorCentavos - p.restanteCentavos;
  const mostraBarra = p.formato !== "inteiro";
  return (
    <Cartao className="flex w-full flex-col gap-4 p-4">
      <FotoPresente titulo={p.titulo} url={p.fotoUrl} indice={indice} />
      <div className="flex flex-wrap gap-2">
        {p.tipo === "experiencia" ? <Selo variante="amarelo">Experiência</Selo> : <Selo>Presente físico</Selo>}
        {p.esgotado && <Selo variante="escuro">Completo ✓</Selo>}
      </div>
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-extrabold leading-snug">{p.titulo}</h3>
        {p.descricao && <p className="text-sm text-apoio">{p.descricao}</p>}
        {p.local && <p className="text-sm text-apoio">{p.local}</p>}
      </div>
      <div className="mt-auto flex flex-col gap-2">
        {mostraBarra && <Progresso valor={pago} total={p.valorCentavos} rotulo={`Quanto já foi presenteado de ${p.titulo}`} />}
        <p className="text-sm font-semibold">{resumoProgresso(p)}</p>
        {p.esgotado || !aberta ? (
          <span aria-disabled className={classesBotao("contorno", "md", "w-full")}>
            {p.esgotado ? "Já foi presenteado" : "Lista fechada"}
          </span>
        ) : (
          <BotaoLink href={href} variante="principal" className="w-full" seta>
            Presentear
          </BotaoLink>
        )}
      </div>
    </Cartao>
  );
}
