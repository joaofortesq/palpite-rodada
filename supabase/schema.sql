-- Palpite da Rodada: backend (Supabase / Postgres)
--
-- Modelo de segurança
-- • O navegador só usa a chave publicável (anon). Nenhuma tabela é acessível direto,
--   exceto a leitura da lista de jogos. Todo o resto passa por funções RPC.
-- • Cada jogador recebe uma chave aleatória de 192 bits; o banco guarda só o hash SHA-256.
-- • Palpites só são aceitos para jogos que ainda não começaram (checado no servidor).
-- • Ninguém vê o placar dos outros; só agregados (% mandante/empate/visitante).
-- • Limite de tentativas por IP para criar jogador, entrar com chave e usar a chave de admin.
-- • A chave de admin também é guardada só como hash.
--
-- Rode uma vez num projeto novo. Depois rode seed.sql e defina a chave de admin.

create extension if not exists pgcrypto with schema extensions;

-- ── Tabelas ─────────────────────────────────────────────────────────────────

create table if not exists public.jogos (
  id         int primary key,
  rodada     int not null default 38,
  mandante   text not null,
  visitante  text not null,
  estadio    text,
  inicio     timestamptz not null,
  gols_m     int check (gols_m between 0 and 30),
  gols_v     int check (gols_v between 0 and 30),
  status     text not null default 'agendado'
             check (status in ('agendado', 'ao_vivo', 'encerrado'))
);

create table if not exists public.jogadores (
  id         uuid primary key default gen_random_uuid(),
  apelido    text not null check (char_length(apelido) between 2 and 20),
  token_hash text not null unique,
  criado_em  timestamptz not null default now()
);
create unique index if not exists jogadores_apelido_idx on public.jogadores (lower(apelido));

create table if not exists public.palpites (
  jogador_id    uuid not null references public.jogadores on delete cascade,
  jogo_id       int  not null references public.jogos on delete cascade,
  gols_m        int  not null check (gols_m between 0 and 20),
  gols_v        int  not null check (gols_v between 0 and 20),
  atualizado_em timestamptz not null default now(),
  primary key (jogador_id, jogo_id)
);

create table if not exists public.ligas (
  codigo    text primary key,
  nome      text not null check (char_length(nome) between 2 and 40),
  dono      uuid references public.jogadores on delete set null,
  criado_em timestamptz not null default now()
);

create table if not exists public.liga_membros (
  codigo     text not null references public.ligas on delete cascade,
  jogador_id uuid not null references public.jogadores on delete cascade,
  entrou_em  timestamptz not null default now(),
  primary key (codigo, jogador_id)
);
create index if not exists liga_membros_jogador_idx on public.liga_membros (jogador_id);

create table if not exists public.admin (
  id         int primary key default 1 check (id = 1),
  chave_hash text not null
);

-- registro de tentativas para limitar abuso (por IP e por ação)
create table if not exists public.tentativas (
  id     bigint generated always as identity primary key,
  chave  text not null,
  em     timestamptz not null default now()
);
create index if not exists tentativas_idx on public.tentativas (chave, em);

alter table public.jogos        enable row level security;
alter table public.jogadores    enable row level security;
alter table public.palpites     enable row level security;
alter table public.ligas        enable row level security;
alter table public.liga_membros enable row level security;
alter table public.admin        enable row level security;
alter table public.tentativas   enable row level security;

drop policy if exists jogos_leitura on public.jogos;
create policy jogos_leitura on public.jogos for select to anon, authenticated using (true);

revoke all on public.jogadores, public.palpites, public.ligas, public.liga_membros,
              public.admin, public.tentativas from anon, authenticated;
revoke insert, update, delete, truncate on public.jogos from anon, authenticated;

-- ── Auxiliares (não expostas) ───────────────────────────────────────────────

create or replace function public.pontos(pm int, pv int, rm int, rv int)
returns int language sql immutable set search_path = '' as $$
  select case
    when rm is null or rv is null then 0
    when pm = rm and pv = rv then 10
    when sign(pm - pv) = sign(rm - rv) and (pm - pv) = (rm - rv) then 7
    when sign(pm - pv) = sign(rm - rv) then 5
    else 0
  end
$$;

create or replace function public._hash(p text)
returns text language sql immutable set search_path = '' as $$
  select encode(extensions.digest(p, 'sha256'), 'hex')
$$;

create or replace function public._ip()
returns text language sql stable set search_path = '' as $$
  select coalesce(
    nullif(current_setting('request.headers', true)::json ->> 'cf-connecting-ip', ''),
    nullif(btrim(split_part(current_setting('request.headers', true)::json ->> 'x-forwarded-for', ',', 1)), ''),
    'sem-ip')
$$;

-- registra a tentativa e falha se passou do limite na janela
create or replace function public._limitar(p_acao text, p_max int, p_janela interval)
returns void language plpgsql security definer set search_path = '' as $$
declare v_chave text := p_acao || ':' || public._ip(); v_n int;
begin
  delete from public.tentativas where em < now() - interval '1 day';
  select count(*) into v_n from public.tentativas where chave = v_chave and em > now() - p_janela;
  if v_n >= p_max then raise exception 'muitas_tentativas'; end if;
  insert into public.tentativas (chave) values (v_chave);
end $$;

create or replace function public._jogador(p_token text)
returns uuid language plpgsql stable security definer set search_path = '' as $$
declare v uuid;
begin
  if p_token is null or char_length(p_token) <> 48 then raise exception 'sessao_invalida'; end if;
  select id into v from public.jogadores where token_hash = public._hash(p_token);
  if v is null then raise exception 'sessao_invalida'; end if;
  return v;
end $$;

create or replace function public._apelido_ok(p text)
returns boolean language sql immutable set search_path = '' as $$
  select p ~ '^[A-Za-zÀ-ÖØ-öø-ÿ0-9][A-Za-zÀ-ÖØ-öø-ÿ0-9 ._-]{1,19}$'
     and lower(p) !~ '(porra|caralh|buceta|puta|viad|merda|foda|arromba|vagabund|fdp|pqp|bosta|piroca|xoxota|cuzao|cuzão|admin|moderador)'
$$;

-- ── Jogador ─────────────────────────────────────────────────────────────────

create or replace function public.criar_jogador(p_apelido text)
returns json language plpgsql security definer set search_path = '' as $$
declare
  v_ap text := btrim(regexp_replace(coalesce(p_apelido, ''), '\s+', ' ', 'g'));
  v_token text := encode(extensions.gen_random_bytes(24), 'hex');
  v_id uuid;
begin
  if not public._apelido_ok(v_ap) then raise exception 'apelido_invalido'; end if;
  perform public._limitar('criar', 8, interval '1 hour');
  begin
    insert into public.jogadores (apelido, token_hash) values (v_ap, public._hash(v_token)) returning id into v_id;
  exception when unique_violation then
    raise exception 'apelido_em_uso';
  end;
  return json_build_object('id', v_id, 'apelido', v_ap, 'token', v_token);
end $$;

create or replace function public.entrar_com_chave(p_token text)
returns json language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  perform public._limitar('chave', 15, interval '15 minutes');
  select id, apelido into r from public.jogadores
   where token_hash = public._hash(coalesce(p_token, '')) and char_length(coalesce(p_token, '')) = 48;
  -- devolve o erro em vez de abortar, para a tentativa ficar registrada no limite
  if r.id is null then return json_build_object('erro', 'sessao_invalida'); end if;
  return json_build_object('id', r.id, 'apelido', r.apelido);
end $$;

-- ── Palpites ────────────────────────────────────────────────────────────────

create or replace function public.salvar_palpites(p_token text, p_palpites jsonb)
returns int language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := public._jogador(p_token);
  v_n int := 0;
  e jsonb;
  v_jogo int; v_m int; v_v int;
begin
  if jsonb_typeof(p_palpites) <> 'array' or jsonb_array_length(p_palpites) > 20 then
    raise exception 'palpites_invalidos';
  end if;
  for e in select * from jsonb_array_elements(p_palpites) loop
    if jsonb_typeof(e->'jogo') <> 'number' or jsonb_typeof(e->'m') <> 'number' or jsonb_typeof(e->'v') <> 'number' then
      raise exception 'palpites_invalidos';
    end if;
    v_jogo := (e->>'jogo')::int; v_m := (e->>'m')::int; v_v := (e->>'v')::int;
    if v_m not between 0 and 20 or v_v not between 0 and 20 then raise exception 'palpites_invalidos'; end if;
    -- só aceita palpite de jogo que ainda não começou
    if exists (select 1 from public.jogos j where j.id = v_jogo and j.status = 'agendado' and j.inicio > now()) then
      insert into public.palpites (jogador_id, jogo_id, gols_m, gols_v)
      values (v_id, v_jogo, v_m, v_v)
      on conflict (jogador_id, jogo_id)
      do update set gols_m = excluded.gols_m, gols_v = excluded.gols_v, atualizado_em = now();
      v_n := v_n + 1;
    end if;
  end loop;
  return v_n;
end $$;

create or replace function public.meus_palpites(p_token text)
returns table (jogo_id int, gols_m int, gols_v int)
language sql stable security definer set search_path = '' as $$
  select p.jogo_id, p.gols_m, p.gols_v from public.palpites p where p.jogador_id = public._jogador(p_token)
$$;

create or replace function public.resumo_palpites()
returns table (jogo_id int, mandante int, empate int, visitante int, total int)
language sql stable security definer set search_path = '' as $$
  select jogo_id,
         count(*) filter (where gols_m > gols_v)::int,
         count(*) filter (where gols_m = gols_v)::int,
         count(*) filter (where gols_m < gols_v)::int,
         count(*)::int
  from public.palpites group by jogo_id
$$;

-- ── Ranking ─────────────────────────────────────────────────────────────────

create or replace function public.ranking(p_liga text default null)
returns table (jogador_id uuid, apelido text, pontos int, exatos int, acertos int, palpites int)
language sql stable security definer set search_path = '' as $$
  select g.id, g.apelido,
         coalesce(sum(public.pontos(p.gols_m, p.gols_v, j.gols_m, j.gols_v))
                  filter (where j.status <> 'agendado'), 0)::int,
         count(*) filter (where j.status <> 'agendado'
                          and public.pontos(p.gols_m, p.gols_v, j.gols_m, j.gols_v) = 10)::int,
         count(*) filter (where j.status <> 'agendado'
                          and public.pontos(p.gols_m, p.gols_v, j.gols_m, j.gols_v) >= 5)::int,
         count(p.jogo_id)::int
  from public.jogadores g
  left join public.palpites p on p.jogador_id = g.id
  left join public.jogos j on j.id = p.jogo_id
  where p_liga is null
     or exists (select 1 from public.liga_membros m where m.codigo = upper(p_liga) and m.jogador_id = g.id)
  group by g.id, g.apelido
  having count(p.jogo_id) > 0 or p_liga is not null
  order by 3 desc, 4 desc, 5 desc, lower(g.apelido)
  limit 500
$$;

-- ── Ligas ───────────────────────────────────────────────────────────────────

create or replace function public.criar_liga(p_token text, p_nome text)
returns json language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := public._jogador(p_token);
  v_nome text := btrim(regexp_replace(coalesce(p_nome, ''), '\s+', ' ', 'g'));
  v_cod text;
  abc text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  b bytea;
begin
  if char_length(v_nome) < 2 or char_length(v_nome) > 40 or v_nome ~ '[<>]' then raise exception 'nome_invalido'; end if;
  if (select count(*) from public.ligas where dono = v_id) >= 5 then raise exception 'limite_ligas'; end if;
  loop
    b := extensions.gen_random_bytes(6);
    v_cod := '';
    for i in 0..5 loop
      v_cod := v_cod || substr(abc, 1 + (get_byte(b, i) % 32), 1);
    end loop;
    exit when not exists (select 1 from public.ligas where codigo = v_cod);
  end loop;
  insert into public.ligas (codigo, nome, dono) values (v_cod, v_nome, v_id);
  insert into public.liga_membros (codigo, jogador_id) values (v_cod, v_id);
  return json_build_object('codigo', v_cod, 'nome', v_nome);
end $$;

create or replace function public.entrar_liga(p_token text, p_codigo text)
returns json language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := public._jogador(p_token);
  v_l record;
begin
  perform public._limitar('liga', 30, interval '1 hour');
  select codigo, nome into v_l from public.ligas where codigo = upper(btrim(coalesce(p_codigo, '')));
  if v_l.codigo is null then return json_build_object('erro', 'liga_inexistente'); end if;
  insert into public.liga_membros (codigo, jogador_id) values (v_l.codigo, v_id) on conflict do nothing;
  return json_build_object('codigo', v_l.codigo, 'nome', v_l.nome);
end $$;

create or replace function public.ver_liga(p_codigo text)
returns json language sql stable security definer set search_path = '' as $$
  select json_build_object('codigo', l.codigo, 'nome', l.nome,
                           'membros', (select count(*) from public.liga_membros m where m.codigo = l.codigo))
  from public.ligas l where l.codigo = upper(btrim(coalesce(p_codigo, '')))
$$;

create or replace function public.minhas_ligas(p_token text)
returns table (codigo text, nome text, membros int)
language sql stable security definer set search_path = '' as $$
  select l.codigo, l.nome, (select count(*) from public.liga_membros x where x.codigo = l.codigo)::int
  from public.ligas l join public.liga_membros m on m.codigo = l.codigo
  where m.jogador_id = public._jogador(p_token)
  order by m.entrou_em
$$;

-- ── Admin ───────────────────────────────────────────────────────────────────

create or replace function public._admin_ok(p_chave text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  perform public._limitar('admin', 10, interval '15 minutes');
  return exists (select 1 from public.admin where chave_hash = public._hash(coalesce(p_chave, '')));
end $$;

create or replace function public.checar_admin(p_chave text)
returns boolean language sql security definer set search_path = '' as $$
  select public._admin_ok(p_chave)
$$;

create or replace function public.definir_resultado(p_chave text, p_jogo int, p_m int, p_v int, p_status text)
returns text language plpgsql security definer set search_path = '' as $$
begin
  if not public._admin_ok(p_chave) then return 'chave_invalida'; end if;
  if p_status not in ('agendado', 'ao_vivo', 'encerrado') then raise exception 'status_invalido'; end if;
  if p_status <> 'agendado' and (p_m is null or p_v is null) then raise exception 'placar_incompleto'; end if;
  update public.jogos set gols_m = p_m, gols_v = p_v, status = p_status where id = p_jogo;
  return 'ok';
end $$;

-- moderação: remove um apelido ofensivo (e os palpites dele)
create or replace function public.remover_jogador(p_chave text, p_apelido text)
returns int language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if not public._admin_ok(p_chave) then return -1; end if;
  delete from public.jogadores where lower(apelido) = lower(btrim(p_apelido));
  get diagnostics n = row_count;
  return n;
end $$;

-- ── Permissões ──────────────────────────────────────────────────────────────

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function
  public.criar_jogador(text),
  public.entrar_com_chave(text),
  public.salvar_palpites(text, jsonb),
  public.meus_palpites(text),
  public.resumo_palpites(),
  public.ranking(text),
  public.criar_liga(text, text),
  public.entrar_liga(text, text),
  public.ver_liga(text),
  public.minhas_ligas(text),
  public.checar_admin(text),
  public.definir_resultado(text, int, int, int, text),
  public.remover_jogador(text, text)
to anon, authenticated;

-- funções novas não ficam executáveis por padrão
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
