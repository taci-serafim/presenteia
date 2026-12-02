"use client";

import { useState } from "react";
import { CampoArea, CampoTexto, Escolha, Marcar } from "@/components/ui/campos";

export function DemoCampos() {
  const [vis, setVis] = useState("privada");
  const [ok, setOk] = useState(false);
  return (
    <div className="grid max-w-2xl gap-4">
      <CampoTexto rotulo="Seu nome" placeholder="Como a Ana te conhece" />
      <CampoTexto rotulo="Seu WhatsApp" defaultValue="(11) 9888" erro="Confira o WhatsApp com DDD." />
      <CampoArea rotulo="Recado (opcional)" ajuda="0/500 · Só aparece depois do pagamento." />
      <Escolha
        rotulo="Quem pode ler o recado?"
        valor={vis}
        aoMudar={setVis}
        opcoes={[
          { valor: "privada", titulo: "Só a Ana", descricao: "Fica entre vocês." },
          { valor: "publica", titulo: "Todo mundo da lista", descricao: "Aparece em Recados, com seu nome." },
        ]}
      />
      <Marcar checked={ok} onChange={(e) => setOk(e.target.checked)}>
        Pode guardar meu WhatsApp para a Ana me agradecer.
      </Marcar>
    </div>
  );
}
