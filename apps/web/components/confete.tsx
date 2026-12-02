// Confete rosa e amarelo, só CSS. Some com prefers-reduced-motion (globals.css).
const pedacos = Array.from({ length: 36 }, (_, i) => ({
  esquerda: (i * 37) % 100,
  atraso: ((i * 53) % 900) / 1000,
  duracao: 2.2 + ((i * 29) % 12) / 10,
  deriva: ((i * 17) % 60) - 30,
  cor: i % 3 === 0 ? "#ffdb00" : i % 3 === 1 ? "#ff2598" : "#0b0b0b",
  largura: 6 + (i % 4) * 2,
}));

export function Confete() {
  return (
    <div aria-hidden className="confete pointer-events-none fixed inset-0 overflow-hidden">
      {pedacos.map((p, i) => (
        <span
          key={i}
          className="absolute top-0 block rounded-[2px]"
          style={{
            left: `${p.esquerda}%`,
            width: p.largura,
            height: p.largura * 1.6,
            background: p.cor,
            animation: `confete-cai ${p.duracao}s cubic-bezier(.2,.6,.4,1) ${p.atraso}s both`,
            ["--deriva" as string]: `${p.deriva}vw`,
          }}
        />
      ))}
    </div>
  );
}
