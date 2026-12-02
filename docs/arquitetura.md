# Arquitetura do Presenteia?

Decisões da Etapa 04 do AI Product Lab. Toda sessão do Claude segue este arquivo.

| # | Decisão | Escolha |
| --- | --- | --- |
| 1 | Linguagem e framework | TypeScript; Next.js na web (`apps/web`), Hono na API (`apps/api`) |
| 2 | Repositório | Monorepo com npm workspaces |
| 3 | Web e API | Separadas; a web só fala com a API por HTTP |
| 4 | Banco | **Postgres do Render** (decisão de 01/12/2026, no lugar do Supabase): migrações em `db/migrations`, aplicadas pela API ao subir. Em desenvolvimento, `DATA_DRIVER=memoria` roda sem banco, com o mesmo contrato. `supabase/` fica guardado caso o Supabase volte |
| 5 | O que o Claude segue sempre | Textos em português; comandos do `CLAUDE.md`; chaves só no `.env`; estas regras |
| 6 | Rotinas obrigatórias | Antes de cada commit: `npm test`, `npm run build`, `npm run check:chaves` |
| 7 | Padrão visual | `design.md` + componentes de `apps/web/components/ui`, vistos em `/showcase` |
| 8 | Não faça | Ver `CLAUDE.md` |
| 9 | Acesso ao banco | Só a API. Banco do Render sem acesso externo (`ipAllowList` vazio), senha só no painel. RLS ligado sem políticas: nenhum outro papel lê nada. Políticas por usuário voltam com o login (fatia 2) |
| 10 | Integrações | Um service por fornecedor; pagamento só por `apps/api/src/services/pagamentos.ts`; webhook sempre com assinatura verificada |
| 11 | Interface | Carregando, vazio, erro e espera sempre desenhados; erro diz o que houve e o que fazer |

## Camadas

```
Web (Next.js) ──HTTP──> API (Hono)
                          routes  (src/app.ts)        valida entrada, chama services
                          services (src/services/)    TODAS as regras de negócio
                          dominio  (src/dominio.ts)   cálculos puros: restante, validação de valor, lista aberta
                          repo     (src/repo/)        memoria | supabase (mesma interface)
                          pagamentos                  simulado | pix_manual | (stripe, fatia 3)
```

## Entidades e quem pode o quê

| Entidade | Público (convidado) | Dono da lista | Admin | Observação |
| --- | --- | --- | --- | --- |
| `listas` | Lê se `publica` (ou por link) | Lê e altera as suas | Tudo | Fechada após `fecha_em` |
| `presentes` | Lê os ativos | Cria; altera só se não recebeu pagamento; desativa | Tudo | Nunca apagado depois de pago |
| `reservas` | Cria pela API; lê status pelo id | Não lê WhatsApp até virar contribuição | Confirma ou recusa Pix | Ocupa valor enquanto ativa (15 min) ou aguardando confirmação (48 h) |
| `contribuicoes` | Só nome + mensagem **pública** + progresso agregado | Lê tudo das suas listas | Tudo | Nasce só de pagamento confirmado |

## Atomicidade da última cota

A checagem "quanto falta" e a criação da reserva acontecem numa operação só:
- no Postgres, a função `reservar_presente` trava a linha do presente (`for update`); testado com 10 conexões simultâneas em `tests/postgres.test.ts`;
- na memória, a checagem e a inserção rodam sem `await` entre elas.

A regra de cálculo do restante existe em `dominio.ts` e é espelhada na função SQL. Se mudar uma, mude a outra e rode os testes.

## Pagamento por Pix manual (provisório)

`PAGAMENTO_MODO=pix_manual`: a API gera o Pix copia e cola (BR Code estático com valor) na chave `PIX_CHAVE`. O convidado paga e toca "Já paguei"; a reserva vira `aguardando_confirmacao`. O admin confere o extrato e confirma em `/admin`; só então nasce a contribuição.
