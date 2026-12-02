"use client";

import * as RadioGroup from "@radix-ui/react-radio-group";
import { useId, type ComponentProps, type ReactNode } from "react";

const caixa =
  "w-full rounded-xl border-2 border-tinta bg-papel px-4 py-3 text-base placeholder:text-apoio/70 " +
  "aria-[invalid=true]:border-rosa aria-[invalid=true]:bg-rosa/5";

interface Moldura {
  rotulo: string;
  ajuda?: ReactNode;
  erro?: string;
}

function Envolve({ id, rotulo, ajuda, erro, children }: Moldura & { id: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-bold">
        {rotulo}
      </label>
      {children}
      {erro ? (
        <p id={`${id}-erro`} className="text-sm font-semibold text-tinta">
          <span aria-hidden className="text-rosa">● </span>
          {erro}
        </p>
      ) : ajuda ? (
        <p id={`${id}-ajuda`} className="text-sm text-apoio">
          {ajuda}
        </p>
      ) : null}
    </div>
  );
}

export function CampoTexto({ rotulo, ajuda, erro, ...props }: Moldura & ComponentProps<"input">) {
  const id = useId();
  return (
    <Envolve id={id} rotulo={rotulo} ajuda={ajuda} erro={erro}>
      <input
        id={id}
        aria-invalid={!!erro}
        aria-describedby={erro ? `${id}-erro` : ajuda ? `${id}-ajuda` : undefined}
        className={caixa}
        {...props}
      />
    </Envolve>
  );
}

export function CampoArea({ rotulo, ajuda, erro, ...props }: Moldura & ComponentProps<"textarea">) {
  const id = useId();
  return (
    <Envolve id={id} rotulo={rotulo} ajuda={ajuda} erro={erro}>
      <textarea
        id={id}
        aria-invalid={!!erro}
        aria-describedby={erro ? `${id}-erro` : ajuda ? `${id}-ajuda` : undefined}
        className={`${caixa} min-h-28 resize-y`}
        {...props}
      />
    </Envolve>
  );
}

export function Marcar({ children, erro, ...props }: { children: ReactNode; erro?: string } & ComponentProps<"input">) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="flex cursor-pointer items-start gap-3 text-sm">
        <input
          id={id}
          type="checkbox"
          aria-invalid={!!erro}
          className="mt-0.5 size-5 shrink-0 cursor-pointer accent-tinta"
          {...props}
        />
        <span>{children}</span>
      </label>
      {erro && (
        <p className="pl-8 text-sm font-semibold">
          <span aria-hidden className="text-rosa">● </span>
          {erro}
        </p>
      )}
    </div>
  );
}

/** Escolha entre opções em cartões (Radix RadioGroup: teclado e leitor de tela prontos). */
export function Escolha({
  rotulo,
  valor,
  aoMudar,
  opcoes,
}: {
  rotulo: string;
  valor: string;
  aoMudar: (v: string) => void;
  opcoes: { valor: string; titulo: string; descricao?: string }[];
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <span id={id} className="text-sm font-bold">
        {rotulo}
      </span>
      <RadioGroup.Root aria-labelledby={id} value={valor} onValueChange={aoMudar} className="grid gap-2 sm:grid-cols-2">
        {opcoes.map((o) => (
          <RadioGroup.Item
            key={o.valor}
            value={o.valor}
            className="flex items-start gap-3 rounded-xl border-2 border-tinta bg-papel px-4 py-3 text-left data-[state=checked]:bg-amarelo data-[state=checked]:shadow-bloco-sm"
          >
            <span className="mt-1 grid size-4 shrink-0 place-items-center rounded-full border-2 border-tinta bg-papel">
              <RadioGroup.Indicator className="size-2 rounded-full bg-tinta" />
            </span>
            <span>
              <span className="block text-sm font-bold">{o.titulo}</span>
              {o.descricao && <span className="block text-sm text-apoio">{o.descricao}</span>}
            </span>
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>
    </div>
  );
}
