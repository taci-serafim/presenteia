# Presenteia?

Lista de aniversário em que cada presente vira dinheiro para o aniversariante. Projeto do AI Product Lab.

- O que o produto faz e não pode permitir: [`docs/superpowers/specs/presenteia.md`](docs/superpowers/specs/presenteia.md)
- Arquitetura: [`docs/arquitetura.md`](docs/arquitetura.md) · Design: [`design.md`](design.md)
- Plano da fatia 1: [`docs/superpowers/plans/fatia-1.md`](docs/superpowers/plans/fatia-1.md)

## Rodar no seu computador

```bash
npm install
cp .env.example .env      # preencha o .env (veja abaixo)
npm run dev               # API em localhost:8787, web em localhost:3000
```

Abra http://localhost:3000/l/ana-30 (lista de exemplo), `/l/bia-25` (lista fechada), `/l/lucas-8` (lista vazia), `/showcase` (design system) e `/admin` (conferir Pix).

### Pagamento

| `PAGAMENTO_MODO` | Como funciona |
| --- | --- |
| `simulado` (padrão) | Botão "Simular pagamento aprovado". Nada é cobrado. |
| `pix_manual` | QR e Pix copia e cola com o valor, na sua `PIX_CHAVE`. O convidado toca "Já paguei"; você confere o extrato e confirma em `/admin` com o `ADMIN_TOKEN`. |

Para o Pix manual, preencha no `.env`: `PIX_CHAVE` (sua chave), `PIX_NOME` e `PIX_CIDADE` (como aparecem no seu banco, sem acento) e um `ADMIN_TOKEN` longo (ex.: `openssl rand -hex 24`).

> **Atenção:** no Pix manual o dinheiro cai na sua conta, não na do aniversariante. Use só para testes com pessoas conhecidas (ver Riscos na spec).

### Publicar no Render

Tudo está em `render.yaml` (banco, API e web, planos gratuitos). No painel do Render: **New → Blueprint**, escolha este repositório e aprove. Depois, no serviço `presenteia-api` → Environment, preencha `PIX_CHAVE`, `PIX_NOME` e `PIX_CIDADE` e troque `PAGAMENTO_MODO` para `pix_manual`. O `ADMIN_TOKEN` é gerado pelo Render e fica visível só no painel.

> Plano gratuito: o serviço dorme após 15 min sem uso (a primeira visita demora ~1 min) e o banco gratuito expira em 30 dias. Para uso real, suba o plano.

### Dados

`DATA_DRIVER=memoria` (padrão) roda com dados de exemplo que somem ao reiniciar. Com `DATA_DRIVER=postgres` e `DATABASE_URL`, a API aplica `db/migrations` sozinha ao subir. Testes contra Postgres real: `TEST_DATABASE_URL=postgres://... npm test` (o banco é recriado: use um descartável). Supabase (guardado para o futuro):

```bash
supabase start                  # Supabase local (precisa de Docker)
supabase db reset               # aplica a migração e o seed
# no .env: DATA_DRIVER=supabase, SUPABASE_URL e SUPABASE_SECRET_KEY do `supabase status`
```

Nunca aplique a migração no projeto remoto sem revisão humana.

## Antes de cada commit

```bash
npm run precommit   # testes + build + checagem de chaves
```

O CI roda o mesmo a cada PR. Hooks em `.claude/` impedem o agente de ler o `.env` e de rodar `rm -rf`.
