import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CartaoPresente } from "@/components/cartao-presente";
import { Rodape, Topo } from "@/components/topo";
import { Aviso, Cartao } from "@/components/ui/blocos";
import { api, ErroApi, type ListaPublica } from "@/lib/api";
import { diaMes, diaMesLongo, primeiroNome } from "@/lib/formato";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

async function carregar(slug: string) {
  try {
    return await api<ListaPublica>(`/listas/${encodeURIComponent(slug)}`);
  } catch (e) {
    if (e instanceof ErroApi && e.status === 404) notFound();
    throw e;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const dados = await carregar(slug);
  const nome = primeiroNome(dados.lista.homenageadoNome);
  return {
    title: `Aniversário de ${nome}`,
    description: `Escolha um presente pra ${nome}. Todo presente vira o que ${nome} quer de verdade.`,
    // Lista privada: só por link, fora do Google.
    robots: dados.lista.publica ? undefined : { index: false, follow: false },
  };
}

export default async function PaginaLista({ params }: Props) {
  const { slug } = await params;
  const { lista, presentes, mensagens } = await carregar(slug);
  const nome = primeiroNome(lista.homenageadoNome);

  return (
    <>
      <Topo />
      <main className="mx-auto flex max-w-5xl flex-col gap-10 px-4 py-8">
        <section className="flex flex-col gap-3">
          <p className="rotulo">Aniversário ✱ {diaMes(lista.dataAniversario)}</p>
          <h1 className="titulo text-4xl sm:text-6xl">{lista.homenageadoNome}</h1>
          <p className="max-w-2xl text-lg">
            Cada presente desta lista vira dinheiro pra {nome} usar no que escolheu. Pode ser inteiro, uma cota ou o valor que
            couber.
          </p>
        </section>

        {!lista.aberta && (
          <Aviso titulo={`Esta lista fechou em ${diaMesLongo(lista.fechaEm)}.`}>
            Ela não recebe mais presentes. Obrigado a todo mundo que participou!
          </Aviso>
        )}

        {presentes.length === 0 ? (
          <Cartao className="flex flex-col items-start gap-2 p-6">
            <p className="titulo text-2xl">A lista está vazia por enquanto</p>
            <p className="text-apoio">{nome} ainda não escolheu os presentes. Volte mais perto do dia ✱</p>
          </Cartao>
        ) : (
          <section aria-labelledby="titulo-presentes" className="flex flex-col gap-4">
            <h2 id="titulo-presentes" className="titulo text-2xl">
              Presentes
            </h2>
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {presentes.map((p, i) => (
                <li key={p.id} className="flex">
                  <CartaoPresente presente={p} href={`/l/${lista.slug}/p/${p.id}`} aberta={lista.aberta} indice={i} />
                </li>
              ))}
            </ul>
          </section>
        )}

        {mensagens.length > 0 && (
          <section aria-labelledby="titulo-recados" className="flex flex-col gap-4">
            <h2 id="titulo-recados" className="titulo text-2xl">
              Recados
            </h2>
            <ul className="grid gap-4 sm:grid-cols-2">
              {mensagens.map((m, i) => (
                <li key={i}>
                  <Cartao className="flex h-full flex-col gap-2 p-5">
                    <p className="text-base">“{m.mensagem}”</p>
                    <p className="mt-auto text-sm text-apoio">
                      <strong className="text-tinta">{m.nome}</strong> ✱ {m.presenteTitulo}
                    </p>
                  </Cartao>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
      <Rodape />
    </>
  );
}
