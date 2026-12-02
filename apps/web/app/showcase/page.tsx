import type { Metadata } from "next";
import { CartaoPresente } from "@/components/cartao-presente";
import { Topo } from "@/components/topo";
import { Aviso, Cartao, FotoPresente, Progresso, Selo } from "@/components/ui/blocos";
import { Botao } from "@/components/ui/botao";
import { DemoCampos } from "./demo-campos";
import type { PresentePublico } from "@/lib/api";

export const metadata: Metadata = { title: "Design system", robots: { index: false, follow: false } };

const cores = [
  ["papel", "#ffffff", "Fundo"],
  ["tinta", "#0b0b0b", "Texto, bordas, sombras"],
  ["rosa", "#ff2598", "Ação principal, progresso"],
  ["amarelo", "#ffdb00", "Selos, avisos, voucher"],
  ["neutro", "#c5c1b9", "Divisores, trilhos"],
  ["apoio", "#4a4a48", "Texto secundário"],
] as const;

const exemplo: PresentePublico = {
  id: "x",
  titulo: "Viagem para Jericoacoara",
  descricao: "Cinco dias de vento, rede e pôr do sol.",
  fotoUrl: null,
  tipo: "experiencia",
  formato: "cotas",
  local: "Jericoacoara, CE",
  linkLoja: null,
  valorCentavos: 150000,
  restanteCentavos: 90000,
  valorCotaCentavos: 15000,
  cotasTotal: 10,
  cotasRestantes: 6,
  esgotado: false,
};

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="rotulo border-b-2 border-tinta pb-2">{titulo}</h2>
      {children}
    </section>
  );
}

export default function Showcase() {
  return (
    <>
      <Topo />
      <main className="mx-auto flex max-w-5xl flex-col gap-12 px-4 py-10">
        <div className="flex flex-col gap-2">
          <p className="rotulo">Design system ✱ design.md</p>
          <h1 className="titulo text-5xl">Showcase</h1>
          <p className="max-w-2xl text-apoio">
            Todo componente nasce aqui e só vai para uma tela depois de aprovado. Identidade herdada de tacianaserafim.com.br.
          </p>
        </div>

        <Secao titulo="Cores">
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {cores.map(([nome, hex, uso]) => (
              <li key={nome} className="flex flex-col gap-2">
                <span className="h-20 rounded-xl border-2 border-tinta" style={{ background: hex }} />
                <span className="text-sm font-bold">
                  {nome} <span className="font-mono font-normal">{hex}</span>
                </span>
                <span className="text-sm text-apoio">{uso}</span>
              </li>
            ))}
          </ul>
        </Secao>

        <Secao titulo="Tipografia">
          <p className="titulo text-6xl">Ana Souza</p>
          <p className="titulo text-3xl">Presentes</p>
          <p className="rotulo">Aniversário ✱ 11 de dez</p>
          <p className="text-lg">Texto de corpo em Inter, 18 px. Pessoal, curto e caloroso.</p>
          <p className="text-sm text-apoio">Texto de apoio em Inter, 14 px.</p>
        </Secao>

        <Secao titulo="Botões">
          <div className="flex flex-wrap gap-3">
            <Botao seta>Presentear</Botao>
            <Botao variante="escuro">Copiar código Pix</Botao>
            <Botao variante="destaque">Destaque</Botao>
            <Botao variante="contorno">Voltar para a lista</Botao>
            <Botao disabled>Desativado</Botao>
          </div>
          <p className="text-sm text-apoio">Um único botão rosa por tela. Texto sobre rosa é tinta (contraste 5,9:1).</p>
        </Secao>

        <Secao titulo="Selos, progresso e avisos">
          <div className="flex flex-wrap gap-2">
            <Selo variante="amarelo">Experiência</Selo>
            <Selo>Presente físico</Selo>
            <Selo variante="escuro">Completo ✓</Selo>
            <Selo variante="rosa">Novo</Selo>
          </div>
          <div className="flex max-w-sm flex-col gap-2">
            <Progresso valor={60000} total={150000} rotulo="Exemplo de progresso" />
            <span className="text-sm font-semibold">Faltam 6 de 10 cotas · R$ 150 cada</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Aviso titulo="Reservado por 14:32">Depois disso, o presente volta pra lista.</Aviso>
            <Aviso variante="erro">Alguém foi mais rápido: agora faltam R$ 150,00.</Aviso>
            <Aviso variante="ok">Pix confirmado. O presente já aparece na lista.</Aviso>
          </div>
        </Secao>

        <Secao titulo="Cartão de presente: disponível, parcial, completo, lista fechada">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <CartaoPresente presente={{ ...exemplo, restanteCentavos: 150000, cotasRestantes: 10 }} href="#" aberta indice={0} />
            <CartaoPresente presente={exemplo} href="#" aberta indice={1} />
            <CartaoPresente presente={{ ...exemplo, tipo: "fisico", formato: "inteiro", titulo: "Tênis de corrida", restanteCentavos: 0, esgotado: true }} href="#" aberta indice={2} />
            <CartaoPresente presente={{ ...exemplo, formato: "livre", titulo: "Livros do ano", tipo: "fisico", restanteCentavos: 18000, valorCentavos: 30000 }} href="#" aberta={false} indice={3} />
          </div>
        </Secao>

        <Secao titulo="Formulário">
          <DemoCampos />
        </Secao>

        <Secao titulo="Superfícies">
          <div className="grid gap-4 sm:grid-cols-2">
            <Cartao className="p-5">Cartão: borda tinta 2 px, cantos 16 px, sombra sólida 4 px.</Cartao>
            <div className="max-w-48">
              <FotoPresente titulo="Cerâmica" url={null} indice={1} />
            </div>
          </div>
        </Secao>
      </main>
    </>
  );
}
