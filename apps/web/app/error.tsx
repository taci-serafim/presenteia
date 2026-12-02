"use client";

import { Botao } from "@/components/ui/botao";
import { Logo } from "@/components/ui/blocos";

export default function Erro({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col items-start justify-center gap-5 px-4">
      <Logo />
      <h1 className="titulo text-4xl">Não carregou</h1>
      <p className="text-apoio">Algo deu errado do nosso lado ou a conexão caiu. Seu pagamento não foi feito.</p>
      <Botao onClick={reset} variante="escuro">
        Tentar de novo
      </Botao>
    </main>
  );
}
