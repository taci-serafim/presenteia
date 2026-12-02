import Link from "next/link";
import { Logo } from "./ui/blocos";

export function Topo() {
  return (
    <header className="border-b-2 border-tinta bg-papel">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Link href="/" aria-label="Presenteia?, página inicial" className="rounded-md">
          <Logo />
        </Link>
      </div>
    </header>
  );
}

export function Rodape() {
  return (
    <footer className="mx-auto max-w-5xl px-4 py-10 text-sm text-apoio">
      <p>
        <span aria-hidden>✱ </span>
        Valores e contatos de quem presenteia não aparecem na lista.{" "}
        <Link href="/como-funciona" className="font-semibold text-tinta underline underline-offset-4">
          Como funciona
        </Link>
      </p>
    </footer>
  );
}
