import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Confete } from "@/components/confete";
import { Topo } from "@/components/topo";
import { Cartao } from "@/components/ui/blocos";
import { BotaoLink } from "@/components/ui/botao";
import { api, SITE_URL, type EstadoReserva } from "@/lib/api";
import { primeiroNome } from "@/lib/formato";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Presente entregue!", robots: { index: false, follow: false } };

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ r?: string }> };

export default async function Obrigado({ params, searchParams }: Props) {
  const { slug } = await params;
  const { r } = await searchParams;
  if (!r) redirect(`/l/${slug}`);
  const estado = await api<EstadoReserva>(`/reservas/${encodeURIComponent(r)}`).catch(() => null);
  if (!estado || estado.reserva.listaSlug !== slug) redirect(`/l/${slug}`);
  if (estado.reserva.status !== "convertida") redirect(`/pagamento/${r}`);

  const nome = primeiroNome(estado.reserva.homenageadoNome);
  const link = `${SITE_URL}/l/${slug}`;
  const texto = `Tô ajudando a dar "${estado.reserva.presenteTitulo}" pra ${nome} no aniversário! Bora completar a lista? ${link}`;
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(texto)}`;

  return (
    <>
      <Confete />
      <Topo />
      <main className="mx-auto flex max-w-xl flex-col gap-6 px-4 py-12">
        <p className="rotulo">Tudo certo ✱ {estado.reserva.presenteTitulo}</p>
        <h1 className="titulo text-5xl">
          Presente
          <br />
          entregue<span className="text-rosa">!</span>
        </h1>
        <p className="text-lg">Seu presente já está na lista de {nome}. Agora é só esperar o abraço.</p>
        <Cartao className="flex flex-col gap-3 p-5">
          <p className="font-bold">Chama mais gente?</p>
          <p className="text-sm text-apoio">Quanto mais gente na lista, mais rápido {nome} ganha o que pediu.</p>
          <BotaoLink href={whatsapp} target="_blank" rel="noopener noreferrer" tamanho="lg" seta>
            Compartilhar a lista no WhatsApp
          </BotaoLink>
        </Cartao>
        <div className="flex flex-col gap-2 text-sm">
          <Link href={`/l/${slug}`} className="font-bold underline underline-offset-4">
            Voltar para a lista
          </Link>
          <span className="text-apoio">Quer uma lista assim no seu aniversário? Em breve dá pra criar a sua ✱</span>
        </div>
      </main>
    </>
  );
}
