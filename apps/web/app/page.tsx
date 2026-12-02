import { BotaoLink } from "@/components/ui/botao";
import { Cartao, Logo } from "@/components/ui/blocos";

export default function Inicio() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-5xl flex-col justify-center gap-10 px-4 py-16">
      <div className="flex flex-col gap-5">
        <p className="rotulo">Lista de aniversário ✱ presentes que viram dinheiro</p>
        <Logo tamanho="lg" />
        <p className="max-w-xl text-lg">
          Monte a lista com o que você quer de verdade, da viagem ao tênis. Quem te ama escolhe o presente, e o valor vai
          direto pra você.
        </p>
        <div className="flex flex-wrap gap-3">
          <BotaoLink href="/l/ana-30" tamanho="lg" seta>
            Ver uma lista de exemplo
          </BotaoLink>
          <BotaoLink href="/showcase" variante="contorno" tamanho="lg">
            Design system
          </BotaoLink>
        </div>
      </div>
      <ol className="grid gap-4 sm:grid-cols-3">
        {[
          ["01", "Escolha o presente", "Inteiro, uma cota da viagem ou o valor que couber no bolso."],
          ["02", "Pague no Pix", "Com um recado pra quem faz aniversário, público ou só pra ela."],
          ["03", "Vira dinheiro", "O aniversariante recebe o valor e usa no que pediu."],
        ].map(([n, t, d]) => (
          <li key={n}>
            <Cartao className="flex h-full flex-col gap-2 p-5">
              <span className="titulo text-3xl text-rosa">{n}</span>
              <span className="font-extrabold">{t}</span>
              <span className="text-sm text-apoio">{d}</span>
            </Cartao>
          </li>
        ))}
      </ol>
    </main>
  );
}
