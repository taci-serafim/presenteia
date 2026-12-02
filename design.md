# Design do Presenteia?

Identidade herdada de tacianaserafim.com.br (extraída do site em 01/12/2026). Todo componente nasce em `apps/web/components/ui` e aparece em `/showcase` antes de ir para uma tela.

## Tokens (`apps/web/app/globals.css`)

| Token | Valor | Uso |
| --- | --- | --- |
| `papel` | `#ffffff` | Fundo |
| `tinta` | `#0b0b0b` | Texto, bordas, sombras |
| `rosa` | `#ff2598` | Ação principal, progresso, "?" do logo |
| `amarelo` | `#ffdb00` | Selos (Experiência, Esgotado), avisos, voucher |
| `neutro` | `#c5c1b9` | Divisores, trilho da barra de progresso |
| `font-titulo` | Archivo Black | Títulos, sempre em maiúsculas |
| `font-texto` | Inter | Todo o resto |

## Regras

- **Texto sobre rosa é `tinta`, nunca branco.** Branco sobre `#ff2598` tem contraste 3,5:1 e reprova no AA; tinta sobre rosa passa (5,9:1).
- **Rosa como cor de texto só em tamanho grande** (logo e títulos acima de 24 px).
- Cards: borda `tinta` de 2 px, cantos 16 px, sombra sólida deslocada 4 px (sem desfoque).
- Botões: pílula, borda `tinta` de 2 px, texto em negrito, ação com seta ↗ no fim. Um único botão rosa por tela.
- Foco: anel `tinta` de 3 px com 2 px de folga, visível em todo elemento clicável.
- Títulos curtos, em maiúsculas; rótulo pequeno em caixa alta acima (como no site).
- Separador decorativo: ✱.
- Nas telas do convidado, falar de presente, cota e valor; não destacar que o presente vira dinheiro, nunca afirmar que o item será comprado ou entregue, e manter o link "Como funciona" no rodapé e no checkout (ver spec).
- Textos: pessoais, curtos, calorosos, segunda pessoa ("seu presente", "pra Ana"). Erro diz o que houve e o que fazer.
- Movimento: só na confirmação (confete) e em feedback curto (< 300 ms). Nada anima com `prefers-reduced-motion: reduce`.
- Celular primeiro: tudo cabe em 360 px de largura.

## Correções registradas (`/learn-taste`)

_Vazio. Cada correção de design feita em sessão entra aqui com o porquê._
