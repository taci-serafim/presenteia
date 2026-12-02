# Presenteia?

Lista de aniversário em que cada presente vira dinheiro para o aniversariante.

Antes de qualquer tarefa, leia e siga:
- `docs/superpowers/specs/presenteia.md` — o que o produto faz e o que ele **não pode** permitir
- `docs/arquitetura.md` — as 11 decisões de arquitetura
- `design.md` — tokens e regras visuais

## Comandos
- `npm install` — instala tudo (monorepo com workspaces)
- `npm run dev` — sobe a API (localhost:8787) e a web (localhost:3000)
- `npm test` — testes das regras de dinheiro (obrigatório antes de commit)
- `npm run build` — confere que API e web compilam (obrigatório antes de commit)
- `npm run check:chaves` — procura chaves e CPF no código (obrigatório antes de commit)

## Estrutura
- `apps/api` — Hono. Regras em `src/services/`, dados em `src/repo/`, pagamentos em `src/services/pagamentos.ts`
- `apps/web` — Next.js. Só telas; fala apenas com a API
- `supabase/` — migrações (com RLS) e seed

## Não faça
- Não acesse o banco pela web: só a API lê e grava (decisão 9)
- Não crie componente fora de `apps/web/components/ui` sem passar pelo `/showcase` (decisão 7)
- Não aplique migração no Supabase remoto sem autorização
- Não instale biblioteca sem perguntar
- Não mexa em código fora do pedido
- Não coloque chave, token, CPF ou chave Pix no código, no chat ou em commit: só no `.env`
- Não leia o `.env`
- Textos da interface sempre em português, no tom do `design.md`

## Toda mudança que mexa com pagamento, dados pessoais ou segurança
Pare e peça revisão humana antes do merge. Rode `/security-review`.
