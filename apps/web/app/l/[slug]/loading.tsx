import { Topo } from "@/components/topo";

export default function Carregando() {
  return (
    <>
      <Topo />
      <main aria-busy className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-8">
        <span className="sr-only">Carregando a lista…</span>
        <div className="h-4 w-40 animate-pulse rounded bg-neutro/60" />
        <div className="h-12 w-72 animate-pulse rounded bg-neutro/60" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-96 animate-pulse rounded-2xl border-2 border-neutro bg-papel" />
          ))}
        </div>
      </main>
    </>
  );
}
