-- Palpite da Rodada: schema do backend (Supabase / Postgres)
-- Tudo que o app faz passa por funções RPC; as tabelas ficam fechadas para o cliente.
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

create table if not exists public.admin (
  id         int primary key default 1 check (id = 1),
  chave_hash text not null
);

-- RLS ligado em tudo. Só a lista de jogos é legível direto; o resto é via RPC.
alter table public.jogos        enable row level security;
alter table public.jogadores    enable row level security;
alter table public.palpites     enable row level security;
alter table public.ligas        enable row level security;
alter table public.liga_membros enable row level security;
alter table public.admin        enable row level security;

drop policy if exists jogos_leitura on public.jogos;
create policy jogos_leitura on public.jogos for select to anon, authenticated using (true);

revoke all on public.jogadores, public.palpites, public.ligas, public.liga_membros, public.admin
  from anon, authenticated;

-- ── Regras do jogo ──────────────────────────────────────────────────────────
-- 10 placar exato · 7 vencedor/empate + saldo · 5 só vencedor/empate · 0 erro

create or replace function public.pontos(pm int, pv int, rm int, rv int)
returns int language sql immutable as $$
  select case
    when rm is null or rv is null then 0
    when pm = rm and pv = rv then 10
    when sign(pm - pv) = sign(rm - rv) and (pm - pv) = (rm - rv) then 7
    when sign(pm - pv) = sign(rm - rv) then 5
    else 0
  end
$$;

create or replace function public._hash(p text)
returns text language sql immutable
set search_path = public, extensions as $$
  select encode(extensions.digest(p, 'sha256'), 'hex')
$$;

create or replace function public._jogador(p_token text)
returns uuid language plpgsql stable security definer
set search_path = public, extensions as $$
declare v uuid;
begin
  select id into v from jogadores where token_hash = _hash(coalesce(p_token, ''));
  if v is null then raise exception 'sessao_invalida'; end if;
  return v;
end $$;

-- ── Jogador ─────────────────────────────────────────────────────────────────

create or replace function public.criar_jogador(p_apelido text)
returns json language plpgsql security definer
set search_path = public, extensions as $$
declare
  v_ap text := btrim(regexp_replace(coalesce(p_apelido, ''), '\s+', ' ', 'g'));
  v_token text := encode(extensions.gen_random_bytes(24), 'hex');
  v_id uuid;
begin
  if char_length(v_ap) < 2 or char_length(v_ap) > 20 then raise exception 'apelido_invalido'; end if;
  begin
    insert into jogadores (apelido, token_hash) values (v_ap, _hash(v_token)) returning id into v_id;
  exception when unique_violation then
    raise exception 'apelido_em_uso';
  end;
  return json_build_object('id', v_id, 'apelido', v_ap, 'token', v_token);
end $$;

create or replace function public.entrar_com_chave(p_token text)
returns json language plpgsql stable security definer
set search_path = public, extensions as $$
declare r record;
begin
  select id, apelido into r from jogadores where token_hash = _hash(coalesce(p_token, ''));
  if r.id is null then raise exception 'sessao_invalida'; end if;
  return json_build_object('id', r.id, 'apelido', r.apelido);
end $$;

-- ── Palpites ────────────────────────────────────────────────────────────────

create or replace function public.salvar_palpites(p_token text, p_palpites jsonb)
returns int language plpgsql security definer
set search_path = public, extensions as $$
declare
  v_id uuid := _jogador(p_token);
  v_n int := 0;
  e jsonb;
begin
  for e in select * from jsonb_array_elements(coalesce(p_palpites, '[]'::jsonb)) loop
    -- só aceita palpite de jogo que ainda não começou
    if exists (select 1 from jogos j
               where j.id = (e->>'jogo')::int and j.status = 'agendado' and j.inicio > now()) then
      insert into palpites (jogador_id, jogo_id, gols_m, gols_v)
      values (v_id, (e->>'jogo')::int, (e->>'m')::int, (e->>'v')::int)
      on conflict (jogador_id, jogo_id)
      do update set gols_m = excluded.gols_m, gols_v = excluded.gols_v, atualizado_em = now();
      v_n := v_n + 1;
    end if;
  end loop;
  return v_n;
end $$;

create or replace function public.meus_palpites(p_token text)
returns table (jogo_id int, gols_m int, gols_v int)
language sql stable security definer
set search_path = public, extensions as $$
  select p.jogo_id, p.gols_m, p.gols_v from palpites p where p.jogador_id = _jogador(p_token)
$$;

-- Como a galera está palpitando (só agregados, ninguém vê o placar dos outros antes do jogo)
create or replace function public.resumo_palpites()
returns table (jogo_id int, mandante int, empate int, visitante int, total int)
language sql stable security definer
set search_path = public, extensions as $$
  select jogo_id,
         count(*) filter (where gols_m > gols_v)::int,
         count(*) filter (where gols_m = gols_v)::int,
         count(*) filter (where gols_m < gols_v)::int,
         count(*)::int
  from palpites group by jogo_id
$$;

-- ── Ranking ─────────────────────────────────────────────────────────────────

create or replace function public.ranking(p_liga text default null)
returns table (jogador_id uuid, apelido text, pontos int, exatos int, acertos int, palpites int)
language sql stable security definer
set search_path = public, extensions as $$
  select g.id, g.apelido,
         coalesce(sum(public.pontos(p.gols_m, p.gols_v, j.gols_m, j.gols_v))
                  filter (where j.status <> 'agendado'), 0)::int,
         count(*) filter (where j.status <> 'agendado'
                          and public.pontos(p.gols_m, p.gols_v, j.gols_m, j.gols_v) = 10)::int,
         count(*) filter (where j.status <> 'agendado'
                          and public.pontos(p.gols_m, p.gols_v, j.gols_m, j.gols_v) >= 5)::int,
         count(p.jogo_id)::int
  from jogadores g
  left join palpites p on p.jogador_id = g.id
  left join jogos j on j.id = p.jogo_id
  where p_liga is null
     or exists (select 1 from liga_membros m where m.codigo = upper(p_liga) and m.jogador_id = g.id)
  group by g.id, g.apelido
  having count(p.jogo_id) > 0 or p_liga is not null
  order by 3 desc, 4 desc, 5 desc, lower(g.apelido)
  limit 500
$$;

-- ── Ligas entre amigos ──────────────────────────────────────────────────────

create or replace function public.criar_liga(p_token text, p_nome text)
returns json language plpgsql security definer
set search_path = public, extensions as $$
declare
  v_id uuid := _jogador(p_token);
  v_nome text := btrim(coalesce(p_nome, ''));
  v_cod text;
  abc text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  if char_length(v_nome) < 2 or char_length(v_nome) > 40 then raise exception 'nome_invalido'; end if;
  loop
    v_cod := '';
    for i in 1..6 loop
      v_cod := v_cod || substr(abc, 1 + floor(random() * length(abc))::int, 1);
    end loop;
    exit when not exists (select 1 from ligas where codigo = v_cod);
  end loop;
  insert into ligas (codigo, nome, dono) values (v_cod, v_nome, v_id);
  insert into liga_membros (codigo, jogador_id) values (v_cod, v_id);
  return json_build_object('codigo', v_cod, 'nome', v_nome);
end $$;

create or replace function public.entrar_liga(p_token text, p_codigo text)
returns json language plpgsql security definer
set search_path = public, extensions as $$
declare
  v_id uuid := _jogador(p_token);
  v_l record;
begin
  select codigo, nome into v_l from ligas where codigo = upper(btrim(coalesce(p_codigo, '')));
  if v_l.codigo is null then raise exception 'liga_inexistente'; end if;
  insert into liga_membros (codigo, jogador_id) values (v_l.codigo, v_id) on conflict do nothing;
  return json_build_object('codigo', v_l.codigo, 'nome', v_l.nome);
end $$;

create or replace function public.ver_liga(p_codigo text)
returns json language sql stable security definer
set search_path = public, extensions as $$
  select json_build_object('codigo', l.codigo, 'nome', l.nome,
                           'membros', (select count(*) from liga_membros m where m.codigo = l.codigo))
  from ligas l where l.codigo = upper(btrim(coalesce(p_codigo, '')))
$$;

create or replace function public.minhas_ligas(p_token text)
returns table (codigo text, nome text, membros int)
language sql stable security definer
set search_path = public, extensions as $$
  select l.codigo, l.nome, (select count(*) from liga_membros x where x.codigo = l.codigo)::int
  from ligas l join liga_membros m on m.codigo = l.codigo
  where m.jogador_id = _jogador(p_token)
  order by m.entrou_em
$$;

-- ── Admin: lançar placares ──────────────────────────────────────────────────

create or replace function public.definir_resultado(p_chave text, p_jogo int, p_m int, p_v int, p_status text)
returns void language plpgsql security definer
set search_path = public, extensions as $$
begin
  if not exists (select 1 from admin where chave_hash = _hash(coalesce(p_chave, ''))) then
    raise exception 'chave_invalida';
  end if;
  update jogos set gols_m = p_m, gols_v = p_v, status = p_status where id = p_jogo;
end $$;

create or replace function public.checar_admin(p_chave text)
returns boolean language sql stable security definer
set search_path = public, extensions as $$
  select exists (select 1 from admin where chave_hash = _hash(coalesce(p_chave, '')))
$$;

-- ── Permissões ──────────────────────────────────────────────────────────────

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function
  public.pontos(int, int, int, int),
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
  public.definir_resultado(text, int, int, int, text),
  public.checar_admin(text)
to anon, authenticated;
