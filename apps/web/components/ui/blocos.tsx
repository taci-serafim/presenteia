import type { ComponentProps, ReactNode } from "react";

/** Cartão com borda tinta e sombra deslocada: a assinatura visual do Presenteia?. */
export function Cartao({ className = "", ...props }: ComponentProps<"div">) {
  return <div className={`rounded-2xl border-2 border-tinta bg-papel shadow-bloco ${className}`} {...props} />;
}

type VarSelo = "amarelo" | "rosa" | "contorno" | "escuro";
const selos: Record<VarSelo, string> = {
  amarelo: "bg-amarelo text-tinta",
  rosa: "bg-rosa text-tinta",
  contorno: "bg-papel text-tinta",
  escuro: "bg-tinta text-papel",
};
export function Selo({ variante = "contorno", children }: { variante?: VarSelo; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border-2 border-tinta px-2.5 py-0.5 text-xs font-bold ${selos[variante]}`}>
      {children}
    </span>
  );
}

/** Barra de progresso de quanto já foi presenteado. */
export function Progresso({ valor, total, rotulo }: { valor: number; total: number; rotulo: string }) {
  const pct = total > 0 ? Math.min(100, Math.round((valor / total) * 100)) : 0;
  return (
    <div
      role="progressbar"
      aria-label={rotulo}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className="h-3 w-full overflow-hidden rounded-full border-2 border-tinta bg-papel"
    >
      <div className="h-full bg-rosa" style={{ width: `${pct}%` }} />
    </div>
  );
}

type VarAviso = "info" | "erro" | "ok";
const avisos: Record<VarAviso, string> = {
  info: "bg-amarelo",
  erro: "bg-papel border-l-[10px] border-l-rosa",
  ok: "bg-papel",
};
export function Aviso({ variante = "info", titulo, children }: { variante?: VarAviso; titulo?: string; children?: ReactNode }) {
  return (
    <div role={variante === "erro" ? "alert" : "status"} className={`rounded-xl border-2 border-tinta px-4 py-3 text-sm ${avisos[variante]}`}>
      {titulo && <p className="font-bold">{titulo}</p>}
      {children && <div className={titulo ? "mt-1" : ""}>{children}</div>}
    </div>
  );
}

export function Logo({ tamanho = "md" }: { tamanho?: "md" | "lg" }) {
  return (
    <span className={`titulo ${tamanho === "lg" ? "text-5xl sm:text-7xl" : "text-xl"}`}>
      Presenteia<span className="text-rosa">?</span>
    </span>
  );
}

/** Enquanto não há foto: bloco colorido com a inicial, alternando rosa e amarelo. */
export function FotoPresente({ titulo, url, indice = 0 }: { titulo: string; url: string | null; indice?: number }) {
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt="" className="aspect-[4/3] w-full rounded-xl border-2 border-tinta object-cover" />;
  }
  const cor = indice % 2 === 0 ? "bg-amarelo" : "bg-rosa";
  return (
    <div aria-hidden className={`relative grid aspect-[4/3] w-full place-items-center overflow-hidden rounded-xl border-2 border-tinta ${cor}`}>
      <span className="titulo text-7xl">{titulo.trim().charAt(0)}</span>
      <span className="absolute right-3 top-2 text-2xl">✱</span>
    </div>
  );
}
