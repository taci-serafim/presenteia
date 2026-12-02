# Plano da fatia 1 — jornada do convidado

Spec: `docs/superpowers/specs/presenteia.md`. Pagamento: `simulado` ou `pix_manual`.

Pronto quando: um convidado abre o link de uma lista de exemplo no celular, escolhe um presente, paga (simulado ou Pix) e chega à confirmação com o botão de compartilhar.

| # | Tarefa | Arquivos | Testes que provam | Regras da spec |
| --- | --- | --- | --- | --- |
| 1 | Domínio puro: restante, validação de valor por formato, lista aberta, taxa | `apps/api/src/dominio.ts` | `tests/dominio.test.ts` | 4, 5, formatos, taxa |
| 2 | Pix copia e cola (BR Code estático com valor e CRC16) | `apps/api/src/pix.ts` | `tests/pix.test.ts` | pagamento provisório |
| 3 | Repositório em memória com seed (3 listas: aberta, vazia, fechada) | `apps/api/src/repo/*` | via testes da API | multi-tenant |
| 4 | Services: lista pública, reservar, já paguei, simular, confirmar/recusar, expirar | `apps/api/src/services/*` | `tests/api.test.ts` | 2, 3, 4, 5, 7, 10 |
| 5 | Rotas Hono + CORS + admin por token | `apps/api/src/app.ts` | `tests/api.test.ts` | 9 |
| 6 | Migração Supabase com RLS e função atômica `reservar_presente`; seed | `supabase/migrations`, `supabase/seed.sql` | revisão humana + `supabase db reset` local | 1, 2, 4, 6, 7 |
| 7 | Repositório Supabase com o mesmo contrato | `apps/api/src/repo/supabase.ts` | rodar a jornada com `DATA_DRIVER=supabase` | 4 |
| 8 | Design system: tokens, componentes, `/showcase` | `design.md`, `apps/web/app/globals.css`, `apps/web/components/ui` | revisão visual | decisão 7 |
| 9 | Página da lista com estados (vazia, fechada, esgotado, parcial) | `apps/web/app/l/[slug]` | revisão visual | 3 |
| 10 | Checkout: formato, nome, WhatsApp, mensagem, pública/privada, consentimento | `apps/web/app/l/[slug]/p/[presenteId]` | revisão visual + API | 10 |
| 11 | Pagamento: Pix com QR e copia e cola, espera, expirada, simulado | `apps/web/app/pagamento/[reservaId]` | revisão visual | 11 |
| 12 | Confirmação com confete e compartilhar no WhatsApp | `apps/web/app/l/[slug]/obrigado` | revisão visual | pós-presente |
| 13 | Admin: listar Pix aguardando e confirmar/recusar | `apps/web/app/admin` | API | 7 |
| 14 | CI, hooks, check de chaves | `.github/workflows/ci.yml`, `.claude/` | CI verde | decisão 6 |

Fora desta fatia: login do aniversariante, criação de lista, voucher, Stripe, saque, reembolso de 7 dias (a janela é registrada, o fluxo de cancelamento vem na fatia 2), PostHog e Sentry.

**Pare e chame uma pessoa:** tarefas 2, 4, 6, 7 e 13 mexem com dinheiro ou dados pessoais.
