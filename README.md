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

### Publicar (Vercel + Supabase)

1. **Supabase:** crie o projeto, aplique `supabase/migrations` (revisão humana antes) e, se quiser as listas de exemplo, `supabase/seed.sql`.
2. **Vercel, projeto da API:** importe este repositório com *Root Directory* `apps/api`. A Vercel detecta o Hono em `src/index.ts`. Variáveis: `DATA_DRIVER=supabase`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY` (chave secret), `WEB_ORIGIN` (endereço da web), `ADMIN_TOKEN`, `PAGAMENTO_MODO` e, para Pix, `PIX_CHAVE`, `PIX_NOME`, `PIX_CIDADE`.
3. **Vercel, projeto da web:** importe de novo com *Root Directory* `apps/web`. Variável: `NEXT_PUBLIC_API_URL` (endereço da API).
4. Volte à API e ajuste `WEB_ORIGIN` com o endereço final da web.

> Plano Hobby da Vercel é só para uso pessoal e não comercial: serve para testar; para cobrar taxa de verdade, é preciso o plano Pro.

### Dados

`DATA_DRIVER=memoria` (padrão) roda com dados de exemplo que somem ao reiniciar. Para usar o Supabase:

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
