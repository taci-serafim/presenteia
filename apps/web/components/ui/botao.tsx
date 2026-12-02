import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variante = "principal" | "escuro" | "destaque" | "contorno";
type Tamanho = "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-full border-2 border-tinta font-bold whitespace-nowrap " +
  "transition-[transform,box-shadow] duration-150 ease-out select-none " +
  "enabled:active:translate-x-[2px] enabled:active:translate-y-[2px] enabled:active:shadow-none " +
  "disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50";

// Texto sobre rosa é tinta (contraste 5,9:1). Ver design.md.
const variantes: Record<Variante, string> = {
  principal: "bg-rosa text-tinta shadow-bloco-sm",
  escuro: "bg-tinta text-papel",
  destaque: "bg-amarelo text-tinta shadow-bloco-sm",
  contorno: "bg-papel text-tinta",
};
const tamanhos: Record<Tamanho, string> = {
  md: "min-h-11 px-5 text-sm",
  lg: "min-h-13 px-7 py-3 text-base w-full sm:w-auto whitespace-normal text-center leading-tight",
};

export function classesBotao(variante: Variante = "principal", tamanho: Tamanho = "md", extra = "") {
  return `${base} ${variantes[variante]} ${tamanhos[tamanho]} ${extra}`;
}

interface Comum {
  variante?: Variante;
  tamanho?: Tamanho;
  seta?: boolean;
  children: ReactNode;
}

export function Botao({ variante, tamanho, seta, children, className = "", ...props }: Comum & ComponentProps<"button">) {
  return (
    <button className={classesBotao(variante, tamanho, className)} {...props}>
      {children}
      {seta && <span aria-hidden>↗</span>}
    </button>
  );
}

export function BotaoLink({
  variante,
  tamanho,
  seta,
  children,
  className = "",
  ...props
}: Comum & ComponentProps<typeof Link>) {
  return (
    <Link className={classesBotao(variante, tamanho, className)} {...props}>
      {children}
      {seta && <span aria-hidden>↗</span>}
    </Link>
  );
}
