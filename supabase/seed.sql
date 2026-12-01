-- 38ª rodada do Brasileirão 2026 · quarta, 2/12, todos às 21h30 (Brasília) = 00:30 UTC de 3/12
insert into public.jogos (id, mandante, visitante, estadio, inicio) values
  (1,  'FLA', 'CHA', 'Maracanã',                '2026-12-03 00:30:00+00'),
  (2,  'VAS', 'VIT', 'São Januário',            '2026-12-03 00:30:00+00'),
  (3,  'SAN', 'BOT', 'Vila Belmiro',            '2026-12-03 00:30:00+00'),
  (4,  'PAL', 'CFC', 'Nubank Parque',           '2026-12-03 00:30:00+00'),
  (5,  'RBB', 'FLU', 'Cícero de Souza Marques', '2026-12-03 00:30:00+00'),
  (6,  'CRU', 'INT', 'Mineirão',                '2026-12-03 00:30:00+00'),
  (7,  'GRE', 'MIR', 'Arena do Grêmio',         '2026-12-03 00:30:00+00'),
  (8,  'CAP', 'SAO', 'Arena da Baixada',        '2026-12-03 00:30:00+00'),
  (9,  'BAH', 'CAM', 'Arena Fonte Nova',        '2026-12-03 00:30:00+00'),
  (10, 'REM', 'COR', 'Mangueirão',              '2026-12-03 00:30:00+00')
on conflict (id) do update set
  mandante = excluded.mandante, visitante = excluded.visitante,
  estadio = excluded.estadio, inicio = excluded.inicio;

-- Chave de admin (para lançar placares em /#admin). Troque o texto antes de rodar.
-- insert into public.admin (id, chave_hash) values (1, public._hash('SUA-CHAVE-AQUI'))
--   on conflict (id) do update set chave_hash = excluded.chave_hash;
