-- Presenteia? — fatia 1, Postgres do Render. Revisão humana obrigatória antes de mudar (dinheiro e dados pessoais).
-- Aprovado em 01/12/2026: banco fechado só para a API (decisão 9). Só a API conecta, com a senha guardada no Render.
-- RLS fica ligado e sem políticas públicas: qualquer outro papel que não seja o dono das tabelas não lê nada.
-- As políticas por usuário voltam na fatia 2, junto com o login.

create table public.listas (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,60}$'),
  dono_id uuid, -- dono da lista (login na fatia 2)
  homenageado_nome text not null check (char_length(homenageado_nome) between 1 and 80),
  homenageado_foto_url text,
  menor_de_idade boolean not null default false,
  data_aniversario date not null,
  fecha_em date not null,
  publica boolean not null default true,
  criada_em timestamptz not null default now()
);

create table public.presentes (
  id uuid primary key default gen_random_uuid(),
  lista_id uuid not null references public.listas (id),
  titulo text not null check (char_length(titulo) between 1 and 120),
  descricao text,
  foto_url text,
  tipo text not null check (tipo in ('fisico', 'experiencia')),
  formato text not null check (formato in ('inteiro', 'cotas', 'livre')),
  valor_centavos integer not null check (valor_centavos >= 100),
  cotas integer check (cotas is null or cotas >= 2),
  link_loja text,
  local text,
  ativo boolean not null default true,
  ordem integer not null default 0,
  criado_em timestamptz not null default now(),
  check ((formato = 'cotas') = (cotas is not null)),
  check (formato <> 'cotas' or valor_centavos % cotas = 0)
);

create table public.reservas (
  id uuid primary key default gen_random_uuid(),
  presente_id uuid not null references public.presentes (id),
  lista_id uuid not null references public.listas (id),
  valor_centavos integer not null check (valor_centavos >= 100),
  cotas integer,
  nome text not null,
  whatsapp text not null check (whatsapp ~ '^55[0-9]{10,11}$'),
  mensagem text check (mensagem is null or char_length(mensagem) <= 500),
  mensagem_publica boolean not null default false,
  metodo text not null check (metodo in ('simulado', 'pix_manual', 'stripe')),
  status text not null default 'ativa'
    check (status in ('ativa', 'aguardando_confirmacao', 'convertida', 'expirada', 'recusada')),
  expira_em timestamptz not null,
  criada_em timestamptz not null default now()
);
create index reservas_presente_idx on public.reservas (presente_id) where status in ('ativa', 'aguardando_confirmacao');
create index reservas_aguardando_idx on public.reservas (criada_em) where status = 'aguardando_confirmacao';

-- Nasce só de pagamento confirmado (regra 7). Uma por reserva.
create table public.contribuicoes (
  id uuid primary key default gen_random_uuid(),
  reserva_id uuid not null unique references public.reservas (id),
  presente_id uuid not null references public.presentes (id),
  lista_id uuid not null references public.listas (id),
  valor_centavos integer not null check (valor_centavos >= 100),
  cotas integer,
  nome text not null,
  whatsapp text not null,
  mensagem text,
  mensagem_publica boolean not null default false,
  metodo text not null,
  confirmada_em timestamptz not null default now()
);
create index contribuicoes_presente_idx on public.contribuicoes (presente_id);

-- Regra 6: presente que recebeu pagamento não muda de valor nem é apagado.
create function public.proteger_presente_pago() returns trigger language plpgsql as $$
begin
  if exists (select 1 from public.contribuicoes where presente_id = old.id) then
    if tg_op = 'DELETE' then
      raise exception 'presente_com_pagamento: desative em vez de apagar';
    end if;
    if new.valor_centavos <> old.valor_centavos or new.cotas is distinct from old.cotas or new.formato <> old.formato then
      raise exception 'presente_com_pagamento: valor, cotas e formato não mudam depois de pago';
    end if;
  end if;
  return coalesce(new, old);
end $$;
create trigger presentes_protegidos before update or delete on public.presentes
  for each row execute function public.proteger_presente_pago();

-- Quanto falta. Espelha calcularRestante em apps/api/src/dominio.ts.
create function public.restante_presente(p_presente uuid, p_agora timestamptz) returns integer
language sql stable as $$
  select greatest(0,
    p.valor_centavos
    - coalesce((select sum(valor_centavos) from public.contribuicoes c where c.presente_id = p.id), 0)
    - coalesce((select sum(valor_centavos) from public.reservas r
                where r.presente_id = p.id and r.status in ('ativa', 'aguardando_confirmacao') and r.expira_em > p_agora), 0)
  )::integer
  from public.presentes p where p.id = p_presente
$$;

-- Reserva atômica (regra 4): trava o presente, confere o restante e insere.
create function public.reservar_presente(
  p_presente uuid, p_lista uuid, p_valor integer, p_cotas integer, p_exige_integral boolean,
  p_nome text, p_whatsapp text, p_mensagem text, p_mensagem_publica boolean,
  p_metodo text, p_expira_em timestamptz, p_agora timestamptz
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_total integer;
  v_restante integer;
  v_reserva public.reservas;
begin
  select valor_centavos into v_total from public.presentes
    where id = p_presente and lista_id = p_lista and ativo for update;
  if not found then
    return jsonb_build_object('ok', false, 'erro', 'presente_esgotado', 'restante', 0);
  end if;
  v_restante := public.restante_presente(p_presente, p_agora);
  if p_exige_integral and v_restante <> v_total then
    return jsonb_build_object('ok', false, 'erro', 'presente_esgotado', 'restante', v_restante);
  end if;
  if p_valor > v_restante then
    return jsonb_build_object('ok', false, 'erro', 'valor_excede', 'restante', v_restante);
  end if;
  insert into public.reservas (presente_id, lista_id, valor_centavos, cotas, nome, whatsapp, mensagem,
                               mensagem_publica, metodo, expira_em, criada_em)
  values (p_presente, p_lista, p_valor, p_cotas, p_nome, p_whatsapp, p_mensagem,
          p_mensagem_publica, p_metodo, p_expira_em, p_agora)
  returning * into v_reserva;
  return jsonb_build_object('ok', true, 'reserva', to_jsonb(v_reserva));
end $$;

-- Converte reserva em contribuição numa transação só (regra 7 e 10: a mensagem só nasce com o pagamento).
create function public.confirmar_reserva(p_reserva uuid, p_de text[], p_agora timestamptz)
returns public.contribuicoes language plpgsql security definer set search_path = public as $$
declare
  r public.reservas;
  c public.contribuicoes;
begin
  update public.reservas set status = 'convertida'
    where id = p_reserva and status = any (p_de)
    returning * into r;
  if not found then
    return null;
  end if;
  insert into public.contribuicoes (reserva_id, presente_id, lista_id, valor_centavos, cotas, nome, whatsapp,
                                    mensagem, mensagem_publica, metodo, confirmada_em)
  values (r.id, r.presente_id, r.lista_id, r.valor_centavos, r.cotas, r.nome, r.whatsapp,
          r.mensagem, r.mensagem_publica, r.metodo, p_agora)
  returning * into c;
  return c;
end $$;

revoke all on function public.reservar_presente from public;
revoke all on function public.confirmar_reserva from public;

-- RLS ligado em todas as tabelas, sem políticas: só o dono das tabelas (a API) acessa.
alter table public.listas enable row level security;
alter table public.presentes enable row level security;
alter table public.reservas enable row level security;
alter table public.contribuicoes enable row level security;
