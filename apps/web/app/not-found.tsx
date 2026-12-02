import { BotaoLink } from "@/components/ui/botao";
import { Logo } from "@/components/ui/blocos";

export default function NaoEncontrado() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col items-start justify-center gap-5 px-4">
      <Logo />
      <h1 className="titulo text-4xl">Não achamos essa lista</h1>
      <p className="text-apoio">Confira se o link chegou completo. Às vezes o WhatsApp corta o final.</p>
      <BotaoLink href="/" variante="contorno">
        Ir para o início
      </BotaoLink>
    </main>
  );
}
