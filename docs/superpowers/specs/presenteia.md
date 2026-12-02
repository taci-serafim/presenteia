# Presenteia? — Especificação do produto

01/12/2026 · Taciana Serafim · fonte viva: https://claude.ai/artifact/5t1dyme5N9s5LYd1TTBD3F

> **Alteração de 01/12/2026 — Pix estático no lugar do Stripe (provisório).**
> Até o Stripe Connect entrar, o pagamento real é um Pix na chave da plataforma (variável `PIX_CHAVE` no `.env`, nunca no código).
> Consequências aceitas para esta fase:
> 1. O dinheiro cai na conta da plataforma, não na do aniversariante. Uso restrito a testes com pessoas conhecidas; não lançar assim (ver Riscos).
> 2. Um Pix estático não avisa o app. A contribuição nasce como `aguardando_confirmacao` e só vira `confirmada` quando o admin confirma o recebimento no painel. A regra 7 passa a ler: "nenhuma contribuição confirmada sem pagamento simulado, ou sem confirmação do admin para Pix".
> 3. O provedor é escolhido por `PAGAMENTO_MODO` (`simulado` ou `pix_manual`). O Stripe volta como um terceiro modo, dentro do mesmo `services/pagamentos`.

## Visão e jornada mínima

O Presenteia? é uma lista de aniversário em que cada presente, físico ou experiência, vira dinheiro para o aniversariante. O convidado escolhe o que dar e paga; o dono da lista recebe o valor, menos a taxa da plataforma.

A primeira jornada é a do **convidado**, com listas vindas de dados de exemplo:

> abrir link da lista → escolher presente (inteiro, cota ou valor livre) → nome + WhatsApp + mensagem (pública ou privada) → pagamento → confirmação → compartilhar a lista no WhatsApp

O produto atende vários aniversariantes ao mesmo tempo (multi-tenant): cada lista é isolada das outras.

### As quatro fatias

Cada fatia vai ao ar e é validada antes da próxima.

| Fatia | Entrega | Pagamento | Pronto quando |
| --- | --- | --- | --- |
| 1 | Jornada do convidado sobre listas de exemplo | Simulado ou Pix com confirmação manual | Um convidado completa a jornada no celular, do link à confirmação |
| 2 | Aniversariante entra, cria a lista, vê o painel; voucher de experiência | Simulado ou Pix manual | Uma lista criada do zero recebe um presente |
| 3 | Stripe Connect em sandbox, com Pix e cartão de teste | Sandbox | Um pagamento de teste vira contribuição pelo webhook e aparece no painel |
| 4 | Pagamento real, cadastro do aniversariante no Stripe, saque | Real | Um presente real chega à conta bancária do aniversariante |

**Fora de todas as fatias por agora:** avisos automáticos por WhatsApp e integração com lojas.

## Regras de negócio

Todo presente vira dinheiro; a taxa sai sempre do valor que o aniversariante recebe, e o convidado paga exatamente o preço mostrado.

| Tema | Regra |
| --- | --- |
| Formatos | Presente inteiro, cotas de valor fixo ou valor livre. O valor livre não passa do que falta para completar o item. |
| Tipos | Físico: foto, valor e link de referência da loja. Experiência: foto, valor, local e data opcionais; ao completar, gera um voucher digital compartilhável (fatia 2). |
| Taxa | Percentual único, descontado do aniversariante. O painel mostra bruto, taxa e líquido. Percentual exato: a definir (`TAXA_PERCENTUAL`). |
| Prazo | A lista fecha 30 dias após o aniversário (ajustável pelo dono). Fechada, continua visível e não aceita presentes. |
| Identificação do convidado | Sem login: nome, WhatsApp e mensagem, com consentimento LGPD para o WhatsApp. |
| Mensagem | O convidado escolhe pública ou privada. Fica pendente e só é publicada com o pagamento confirmado; se o pagamento falhar, é descartada. |
| Visibilidade pública | Só o progresso de cada item ("faltam 4 de 10 cotas", "esgotado") e as mensagens públicas. Valor e WhatsApp de quem deu, nunca. |
| Reserva | Ao iniciar o pagamento, a cota fica reservada por 15 minutos. No Pix manual, a reserva vira contribuição aguardando confirmação e continua ocupando o valor. |
| Reembolso | O convidado cancela sozinho em até 7 dias após pagar. |
| Saldo e saque | Cada presente fica "a liberar" por 7 dias + o prazo do provedor; depois vira "disponível" e pode ser sacado a qualquer momento (fatia 4). |
| Comunicação com o convidado | As telas do convidado falam de presente, cota e valor, **sem destacar** que o presente vira dinheiro (decisão de 01/12/2026). A explicação completa e verdadeira fica sempre disponível em `/como-funciona`, linkada no rodapé de toda página e no checkout. Nenhum texto pode afirmar que a plataforma compra ou entrega o item. |
| Pós-presente | Ação principal: compartilhar a lista no WhatsApp com mensagem pronta. Link secundário: criar a própria lista. |

## O que o sistema não pode permitir

Cada item vira um teste automatizado; os que tocam dinheiro entram na rotina obrigatória antes de cada commit.

1. Um aniversariante ver ou alterar a lista de outro.
2. Alguém além do dono da lista ver o WhatsApp ou o valor dado por um convidado.
3. Uma mensagem privada aparecer na página pública.
4. Pagar mais do que falta num item, em cota ou valor livre, inclusive dois convidados disputando a última cota ao mesmo tempo.
5. Receber presente numa lista fechada.
6. Alterar o valor ou apagar um presente que já recebeu pagamento: ele só pode ser desativado.
7. Confirmar uma contribuição sem pagamento confirmado (webhook do provedor ou, no Pix manual, confirmação do admin).
8. Guardar dados de cartão no app.
9. Sacar para uma conta que não seja a do dono da lista.
10. Um convidado mandar mensagem sem ter pago um presente.

## Arquitetura

Só a API lê e grava no banco, e o banco protege cada linha com RLS; essas decisões estão em `docs/arquitetura.md`, que o `CLAUDE.md` manda seguir.

```
Convidado ─┐
           ├─> Web (Next.js, telas, sem banco) ─> API (Hono, regras em services/) ─┬─> Supabase (RLS em toda tabela)
Aniversariante ┘                                         ^                           └─> Pagamentos (simulado | Pix manual | Stripe)
                                                         └── confirmação (webhook ou admin) ──┘
```

| # | Decisão | Escolha |
| --- | --- | --- |
| 1 | Linguagem e framework | TypeScript, Next.js na web, Hono na API |
| 2 | Repositório | Monorepo |
| 3 | Web e API | Separadas; a web só fala com a API |
| 4 | Banco | Supabase desde a fatia 1 (substitui o SQLite do canvas) |
| 5 | O que o Claude segue sempre | Textos em português, comandos do projeto, chaves só no `.env`, regras da API, do banco e do design system |
| 6 | Rotinas obrigatórias | Antes de cada commit: build, checagem de chaves e testes das regras de dinheiro |
| 7 | Padrão visual | Design system do `/showcase` |
| 8 | Não faça | Não criar componente fora do design system; não aplicar migração sem autorização; não instalar biblioteca sem perguntar; não mexer em código fora do pedido |
| 9 | Acesso ao banco | Só a API |
| 10 | Integrações | Pagamento só por `services/pagamentos`; todo webhook verifica a assinatura; um service por fornecedor |
| 11 | Interface | Tela de espera até o pagamento ser confirmado; erro diz o que houve e oferece tentar de novo; carregando e vazio sempre desenhados |

### Entidades

- **Usuário**: o adulto dono da conta, que recebe o dinheiro.
- **Lista**: homenageado (nome, foto, menor de 18 sim/não), data, prazo de fechamento, pública ou privada.
- **Presente**: tipo (físico ou experiência), formato (inteiro, cotas ou valor livre), valor, ativo sim/não.
- **Reserva**: cota ou valor segurado por 15 minutos durante o pagamento.
- **Contribuição**: nasce só de um pagamento confirmado; guarda nome, WhatsApp, valor, mensagem e se ela é pública.
- **Voucher**: gerado quando uma experiência é completada.
- **Saque**: pedido do dono, liga o saldo disponível à conta conectada do provedor.

## Design system e protótipo

O app herda a identidade de [tacianaserafim.com.br](https://tacianaserafim.com.br/): componentes no estilo shadcn sobre Radix, restilizados com estes tokens, e tudo nasce primeiro em `/showcase`.

| Token | Valor | Uso no app |
| --- | --- | --- |
| Fundo | `#ffffff` | Páginas |
| Texto e contorno | `#0b0b0b` | Texto, bordas grossas dos cards |
| Principal | `#ff2598` (rosa) | Botão Presentear, barra de progresso, interrogação do logo |
| Destaque | `#ffdb00` (amarelo) | Selos Experiência e Esgotado, voucher |
| Neutro | `#c5c1b9` | Textos de apoio, divisores |
| Títulos | Archivo Black, maiúsculas | Nome do homenageado, títulos de seção |
| Texto | Inter | Todo o resto |
| Botões | Pílula, preenchidos, contorno escuro | Ações com seta (↗) |
| Cards | Borda preta grossa + sombra deslocada | Cada presente |

**Nome:** Presenteia?, com a interrogação em rosa. **Tom dos textos:** pessoal, curto e caloroso, como o site. **Confirmação:** confete rosa e amarelo, sempre respeitando quem pede menos movimento.

### Telas e estados do protótipo (celular primeiro)

1. Lista: carregando, vazia, fechada.
2. Presente: disponível, parcialmente pago, esgotado.
3. Checkout: escolha entre inteiro, cota ou valor livre; nome, WhatsApp, mensagem e o seletor pública/privada.
4. Pagamento: Pix com QR e copia e cola; aguardando confirmação; erro com tentar de novo; reserva expirada.
5. Confirmação: "Presente entregue!", botão de compartilhar no WhatsApp, link para criar a própria lista.

## Login, papéis, privacidade e pagamentos

O convidado nunca faz login; o aniversariante entra por código no WhatsApp ou SMS (fatia 2).

**Login.** Supabase Auth por telefone, com um provedor de mensagens (ex.: Twilio). Limite de tentativas por número e Turnstile da Cloudflare no formulário. A API confere a sessão em cada pedido.

**Papéis.**

- Dono: sempre um adulto, que recebe o dinheiro. Cria lista para si ou para outra pessoa, como um filho; o homenageado é só nome e foto.
- Convidado: anônimo, só cria contribuições pela API.
- Admin da plataforma: confirma recebimentos de Pix manual (fatia 1, por `ADMIN_TOKEN`) e opera o backoffice.

**Privacidade.** Cada lista é pública ou privada; o padrão é pública. Quando o homenageado é menor de 18 e a lista fica pública, a tela avisa: "A lista pode ser encontrada no Google e na busca do app".

**LGPD.** Consentimento do convidado para guardar o WhatsApp. Consentimento explícito do responsável para nome e foto de criança. Esses dados nunca vão para analytics.

**RLS** ligado em todas as tabelas, com regra por operação.

**Pagamentos.**

1. Fatias 1 e 2: `simulado` ou `pix_manual` (chave da plataforma, confirmação pelo admin).
2. Fatia 3: Stripe em sandbox, cada aniversariante como conta conectada. O Pix no Connect exige conta Stripe brasileira ([docs do Stripe](https://docs.stripe.com/payments/pix)).
3. Fatia 4: pagamento real com cadastro do dono no Stripe e saque.

## Publicação, segurança e monitoramento

Endereço: `presenteia.tacianaserafim.com.br`. Métrica principal: conversão da lista.

- Repositório no GitHub, `main` protegida, uma branch por tarefa; CI a cada PR (com Postgres real).
- **Hospedagem (decisão de 01/12/2026): tudo no Render**, nos planos gratuitos, a partir do `render.yaml`: banco `presenteia-db`, API `presenteia-api` e web `presenteia-web`. Substitui Vercel e Supabase nesta fase; o login da fatia 2 terá de ser feito sem o Supabase Auth ou com ele conectado à parte.
- Hooks bloqueiam leitura do `.env` e `rm -rf`; `/security-review` antes de cada merge; auditoria mensal.
- Sentry para erros; PostHog com o funil `lista_vista` → `presente_aberto` → `checkout_iniciado` → `pagamento_confirmado`, mais `lista_compartilhada`. Valores, WhatsApp e dados de crianças nunca vão para o PostHog.

## IA: agradecimento automático

Depois das quatro fatias, a IA rascunha um agradecimento por convidado; o aniversariante revisa antes de enviar. Evals desde o primeiro dia: nunca citar presente que o convidado não deu, nunca citar valor, nunca trocar o nome, nunca expor mensagem privada; tom avaliado por juiz calibrado.

## Riscos e pontos a validar

- [ ] **Pix manual na chave da plataforma:** você recebe dinheiro de terceiros. Só para testes; antes de abrir ao público, voltar ao Stripe Connect ou validar com advogado.
- [ ] Validar com advogado o modelo de recebimento e repasse, os termos de uso e a janela de cancelamento de 7 dias.
- [ ] Confirmar com o Stripe a conta brasileira com Connect, Pix nas contas conectadas e o prazo de liberação.
- [ ] Definir o percentual da taxa e conferir se cobre a tarifa do provedor.
- [ ] Definir o que acontece com estorno depois que o dono já sacou.
- [ ] Revisar a exposição de crianças em listas públicas após os primeiros usos.
- [ ] Escolher e orçar o provedor de SMS/WhatsApp do login.
- [ ] Buscar o nome Presenteia? no INPI.
