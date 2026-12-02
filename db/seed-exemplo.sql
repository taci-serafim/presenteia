-- Dados de exemplo (pessoas fictícias). Espelha apps/api/src/repo/seed.ts.
insert into public.listas (id, slug, homenageado_nome, menor_de_idade, data_aniversario, fecha_em, publica) values
  ('00000000-0000-4000-8000-000000000001', 'ana-30', 'Ana Souza', false, current_date + 10, current_date + 40, true),
  ('00000000-0000-4000-8000-000000000002', 'lucas-8', 'Lucas', true, current_date + 20, current_date + 50, false),
  ('00000000-0000-4000-8000-000000000003', 'bia-25', 'Bia Lima', false, current_date - 60, current_date - 30, true);

insert into public.presentes (id, lista_id, ordem, titulo, descricao, tipo, formato, valor_centavos, cotas, local, link_loja) values
  ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', 1, 'Viagem para Jericoacoara', 'Cinco dias de vento, rede e pôr do sol na duna.', 'experiencia', 'cotas', 150000, 10, 'Jericoacoara, CE', null),
  ('10000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', 2, 'Aula de cerâmica', 'Uma tarde de torno e mão na massa.', 'experiencia', 'inteiro', 28000, null, 'São Paulo, SP', null),
  ('10000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001', 3, 'Tênis de corrida', 'Para a meia maratona de março.', 'fisico', 'inteiro', 49990, null, null, 'https://example.com/tenis'),
  ('10000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000001', 4, 'Livros do ano', 'Qualquer valor ajuda a montar a estante.', 'fisico', 'livre', 30000, null, null, null),
  ('10000000-0000-4000-8000-000000000005', '00000000-0000-4000-8000-000000000003', 1, 'Fone sem fio', null, 'fisico', 'inteiro', 35000, null, null, null);

insert into public.reservas (id, presente_id, lista_id, valor_centavos, cotas, nome, whatsapp, mensagem, mensagem_publica, metodo, status, expira_em) values
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', 45000, 3, 'Marina', '5511900000000', 'Que essa viagem seja só a primeira de muitas!', true, 'simulado', 'convertida', now()),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', 15000, 1, 'Tio Paulo', '5511900000000', 'Manda foto da duna.', false, 'simulado', 'convertida', now()),
  ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001', 49990, null, 'Carol', '5511900000000', 'Agora não tem desculpa pra não treinar.', true, 'simulado', 'convertida', now()),
  ('20000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000001', 12000, null, 'Rafa', '5511900000000', null, false, 'simulado', 'convertida', now());

insert into public.contribuicoes (reserva_id, presente_id, lista_id, valor_centavos, cotas, nome, whatsapp, mensagem, mensagem_publica, metodo)
  select id, presente_id, lista_id, valor_centavos, cotas, nome, whatsapp, mensagem, mensagem_publica, metodo
  from public.reservas where status = 'convertida';
