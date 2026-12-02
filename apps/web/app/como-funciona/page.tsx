import type { Metadata } from "next";
import { Rodape, Topo } from "@/components/topo";
import { Cartao } from "@/components/ui/blocos";

export const metadata: Metadata = { title: "Como funciona" };

// Página de transparência: a conversão não é destacada nas telas do convidado,
// mas precisa estar disponível e correta (CDC: informação clara sobre o que se paga).
// Mudar este texto exige revisão humana.
export default function ComoFunciona() {
  return (
    <>
      <Topo />
      <main className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-10">
        <p className="rotulo">Presenteia? ✱ Como funciona</p>
        <h1 className="titulo text-4xl">Como funciona</h1>
        <Cartao className="flex flex-col gap-4 p-6 text-base">
          <p>
            Quem faz aniversário monta uma lista com presentes e experiências. Você escolhe um item e contribui com o valor dele,
            inteiro, em cotas ou com a quantia que preferir.
          </p>
          <p>
            O valor de cada presente é repassado para quem criou a lista, que cuida da compra ou da experiência do jeito que
            preferir. O Presenteia? não compra nem entrega os itens.
          </p>
          <p>
            Você paga exatamente o valor mostrado, sem taxa. Seu WhatsApp e o valor que você deu ficam visíveis só para quem criou
            a lista. Se mudar de ideia, o cancelamento pode ser pedido em até 7 dias após o pagamento.
          </p>
        </Cartao>
      </main>
      <Rodape />
    </>
  );
}
