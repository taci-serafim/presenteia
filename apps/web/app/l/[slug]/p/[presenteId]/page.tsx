import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { resumoProgresso } from "@/components/cartao-presente";
import { Topo } from "@/components/topo";
import { Aviso, Cartao, FotoPresente, Selo } from "@/components/ui/blocos";
import { BotaoLink } from "@/components/ui/botao";
import { api, ErroApi, type ListaPublica } from "@/lib/api";
import { primeiroNome } from "@/lib/formato";
import { FormularioPresente } from "./formulario";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

type Props = { params: Promise<{ slug: string; presenteId: string }> };

export default async function PaginaPresente({ params }: Props) {
  const { slug, presenteId } = await params;
  let dados: ListaPublica;
  try {
    dados = await api<ListaPublica>(`/listas/${encodeURIComponent(slug)}`);
  } catch (e) {
    if (e instanceof ErroApi && e.status === 404) notFound();
    throw e;
  }
  const indice = dados.presentes.findIndex((p) => p.id === presenteId);
  const presente = dados.presentes[indice];
  if (!presente) notFound();
  const nome = primeiroNome(dados.lista.homenageadoNome);
  const bloqueado = presente.esgotado || !dados.lista.aberta;

  return (
    <>
      <Topo />
      <main className="mx-auto grid max-w-5xl gap-8 px-4 py-8 md:grid-cols-[1fr_1.2fr]">
        <div className="flex flex-col gap-4">
          <Link href={`/l/${slug}`} className="w-fit text-sm font-bold underline underline-offset-4">
            ← Lista de {nome}
          </Link>
          <Cartao className="flex flex-col gap-4 p-4">
            <FotoPresente titulo={presente.titulo} url={presente.fotoUrl} indice={indice} />
            <div className="flex flex-wrap gap-2">
              {presente.tipo === "experiencia" ? <Selo variante="amarelo">Experiência</Selo> : <Selo>Presente físico</Selo>}
            </div>
            <h1 className="titulo text-3xl">{presente.titulo}</h1>
            {presente.descricao && <p className="text-apoio">{presente.descricao}</p>}
            <p className="text-sm font-semibold">{resumoProgresso(presente)}</p>
          </Cartao>
        </div>

        <section aria-labelledby="titulo-form" className="flex flex-col gap-5">
          <h2 id="titulo-form" className="titulo text-2xl">
            Seu presente pra {nome}
          </h2>
          {bloqueado ? (
            <>
              <Aviso titulo={presente.esgotado ? "Esse presente já foi completado." : "Esta lista já fechou."}>
                {presente.esgotado ? "Que tal escolher outro da lista?" : "Ela não recebe mais presentes."}
              </Aviso>
              <BotaoLink href={`/l/${slug}`} variante="contorno">
                Voltar para a lista
              </BotaoLink>
            </>
          ) : (
            <FormularioPresente slug={slug} presente={presente} nomeAniversariante={nome} />
          )}
        </section>
      </main>
    </>
  );
}
