-- Palpite da Rodada · atualização 002
-- 1. Placar ao vivo automático: o próprio banco consulta o placar público da ESPN
--    a cada minuto durante a rodada (pg_cron + pg_net). Ninguém precisa lançar nada.
-- 2. Classificação base completa (pontos, vitórias, saldo, gols pró), para os desempates.
-- 3. Pontos por posição: acertar a posição final dos times e quem cai.
--
-- Rode uma vez no SQL Editor do Supabase, depois de schema.sql.

create extension if not exists pg_net;
create extension if not exists pg_cron;

-- ── Classificação após a 37ª rodada (fonte: ESPN, 01/12/2026) ───────────────
create table if not exists public.base (
  sigla text primary key,
  pts   int not null,
  v     int not null,
  sg    int not null,
  gp    int not null,
  ordem int not null
);
alter table public.base enable row level security;
revoke all on public.base from anon, authenticated;

insert into public.base (sigla, pts, v, sg, gp, ordem) values
  ('FLA',81,24, 43,76, 1), ('PAL',74,21, 35,64, 2), ('CRU',69,21, 10,60, 3), ('FLU',63,18, 14,57, 4),
  ('CAP',57,16,  6,56, 5), ('BAH',57,15,  5,52, 6), ('SAN',53,14,  1,54, 7), ('CAM',52,14,  2,45, 8),
  ('RBB',50,14,  4,46, 9), ('VAS',50,14, -3,49,10), ('SAO',48,13,  1,43,11), ('CFC',46,12,-11,43,12),
  ('VIT',44,12,-13,44,13), ('COR',44,11,  0,44,14), ('MIR',44,11, -7,42,15), ('BOT',43,11,-12,48,16),
  ('INT',41,10, -7,42,17), ('GRE',41,10, -9,41,18), ('REM',32, 7,-22,42,19), ('CHA',24, 5,-37,37,20)
on conflict (sigla) do update set pts = excluded.pts, v = excluded.v, sg = excluded.sg, gp = excluded.gp, ordem = excluded.ordem;

alter table public.jogos add column if not exists manual boolean not null default false;
alter table public.jogos add column if not exists atualizado_em timestamptz;

-- ── Tabela final: real (p_jogador null) ou simulada pelos palpites de um jogador ──
-- Desempate: pontos, vitórias, saldo, gols pró; depois a ordem atual.
create or replace function public._tabela(p_jogador uuid)
returns table (sigla text, pos int)
language sql stable security definer set search_path = '' as $$
  with r as (
    select j.mandante as m, j.visitante as v,
           case when p_jogador is null then j.gols_m else p.gols_m end as gm,
           case when p_jogador is null then j.gols_v else p.gols_v end as gv
    from public.jogos j
    left join public.palpites p on p.jogo_id = j.id and p.jogador_id = p_jogador
    where (p_jogador is null and j.status <> 'agendado' and j.gols_m is not null and j.gols_v is not null)
       or (p_jogador is not null and p.jogador_id is not null)
  ), d as (
    select m as s, case when gm > gv then 3 when gm = gv then 1 else 0 end as pts, (gm > gv)::int as v, gm - gv as sg, gm as gp from r
    union all
    select v, case when gv > gm then 3 when gm = gv then 1 else 0 end, (gv > gm)::int, gv - gm, gv from r
  ), t as (
    select b.sigla, b.pts + coalesce(sum(d.pts), 0) as pts, b.v + coalesce(sum(d.v), 0) as v,
           b.sg + coalesce(sum(d.sg), 0) as sg, b.gp + coalesce(sum(d.gp), 0) as gp, b.ordem
    from public.base b left join d on d.s = b.sigla
    group by b.sigla, b.pts, b.v, b.sg, b.gp, b.ordem
  )
  select t.sigla, (row_number() over (order by t.pts desc, t.v desc, t.sg desc, t.gp desc, t.ordem))::int from t
$$;

-- Pontos por posição. Só contam quando os 10 jogos terminaram e para quem palpitou nos 10.
-- +2 por time na posição exata · +10 por time que você mandou para o Z4 (17º/18º) e caiu mesmo
create or replace function public._pontos_posicao(p_jogador uuid)
returns table (posicoes int, caem int, pts int)
language plpgsql stable security definer set search_path = '' as $$
declare v_fim boolean; v_pos int; v_caem int;
begin
  select count(*) = 10 and bool_and(status = 'encerrado') into v_fim from public.jogos;
  if not v_fim or (select count(*) from public.palpites where jogador_id = p_jogador) < 10 then
    return query select 0, 0, 0; return;
  end if;
  select count(*) filter (where m.pos = r.pos),
         count(*) filter (where m.pos in (17, 18) and r.pos in (17, 18))
    into v_pos, v_caem
  from public._tabela(p_jogador) m join public._tabela(null) r on r.sigla = m.sigla;
  return query select v_pos, v_caem, v_pos * 2 + v_caem * 10;
end $$;

-- ── Ranking com placar + posição ────────────────────────────────────────────
drop function if exists public.ranking(text);
create function public.ranking(p_liga text default null)
returns table (jogador_id uuid, apelido text, pontos int, exatos int, acertos int, palpites int,
               pts_placar int, pts_posicao int, posicoes int, caem int)
language sql stable security definer set search_path = '' as $$
  with base as (
    select g.id, g.apelido,
           coalesce(sum(public.pontos(p.gols_m, p.gols_v, j.gols_m, j.gols_v)) filter (where j.status <> 'agendado'), 0)::int as placar,
           count(*) filter (where j.status <> 'agendado' and public.pontos(p.gols_m, p.gols_v, j.gols_m, j.gols_v) = 10)::int as exatos,
           count(*) filter (where j.status <> 'agendado' and public.pontos(p.gols_m, p.gols_v, j.gols_m, j.gols_v) >= 5)::int as acertos,
           count(p.jogo_id)::int as palpites
    from public.jogadores g
    left join public.palpites p on p.jogador_id = g.id
    left join public.jogos j on j.id = p.jogo_id
    where p_liga is null
       or exists (select 1 from public.liga_membros m where m.codigo = upper(p_liga) and m.jogador_id = g.id)
    group by g.id, g.apelido
    having count(p.jogo_id) > 0 or p_liga is not null
  )
  select b.id, b.apelido, b.placar + pp.pts, b.exatos, b.acertos, b.palpites, b.placar, pp.pts, pp.posicoes, pp.caem
  from base b cross join lateral public._pontos_posicao(b.id) pp
  order by 3 desc, 4 desc, 5 desc, lower(b.apelido)
  limit 500
$$;

-- ── Placar ao vivo automático (ESPN) ────────────────────────────────────────
create table if not exists public.sync (
  id          int primary key default 1 check (id = 1),
  ativo       boolean not null default true,
  url         text not null default 'https://site.api.espn.com/apis/site/v2/sports/soccer/bra.1/scoreboard?dates=20261202',
  req_id      bigint,
  ultimo_ok   timestamptz,
  ultimo_erro text
);
alter table public.sync enable row level security;
revoke all on public.sync from anon, authenticated;
insert into public.sync (id) values (1) on conflict do nothing;

create or replace function public._sigla(p text)
returns text language sql immutable set search_path = '' as $$
  select case upper(coalesce(p, '')) when 'BRA' then 'RBB' when 'RBB' then 'RBB' when 'REMO' then 'REM' else upper(p) end
$$;

-- aplica o JSON do placar da ESPN nos jogos; devolve quantos jogos mudaram
create or replace function public._espn_aplicar(p jsonb)
returns int language plpgsql security definer set search_path = '' as $$
declare
  e jsonb; c jsonb; h jsonb; a jsonb;
  v_st text; v_comp boolean; v_novo text; v_gm int; v_gv int; v_k int; v_n int := 0;
begin
  for e in select * from jsonb_array_elements(coalesce(p->'events', '[]'::jsonb)) loop
    c := e->'competitions'->0;
    select x into h from jsonb_array_elements(c->'competitors') x where x->>'homeAway' = 'home';
    select x into a from jsonb_array_elements(c->'competitors') x where x->>'homeAway' = 'away';
    v_st := c->'status'->'type'->>'state';
    v_comp := coalesce((c->'status'->'type'->>'completed')::boolean, false);
    if v_st = 'in' then v_novo := 'ao_vivo';
    elsif v_st = 'post' and v_comp then v_novo := 'encerrado';
    else continue; -- agendado, adiado etc.: não mexe
    end if;
    if coalesce(h->>'score', '') !~ '^\d{1,2}$' or coalesce(a->>'score', '') !~ '^\d{1,2}$' then continue; end if;
    v_gm := (h->>'score')::int; v_gv := (a->>'score')::int;
    update public.jogos
       set gols_m = v_gm, gols_v = v_gv, status = v_novo, atualizado_em = now()
     where mandante = public._sigla(h->'team'->>'abbreviation')
       and visitante = public._sigla(a->'team'->>'abbreviation')
       and not manual
       and not (status = 'encerrado' and v_novo = 'ao_vivo')
       and (gols_m is distinct from v_gm or gols_v is distinct from v_gv or status <> v_novo);
    get diagnostics v_k = row_count;
    v_n := v_n + v_k;
  end loop;
  return v_n;
end $$;

-- roda a cada minuto: aplica a resposta anterior e, na janela da rodada, faz nova consulta
create or replace function public.sincronizar_placares()
returns text language plpgsql security definer set search_path = '' as $$
declare s record; r record; v_ini timestamptz; v_fim timestamptz; v_n int := 0;
begin
  select * into s from public.sync where id = 1;
  if s is null or not s.ativo then return 'desligado'; end if;
  if s.req_id is not null then
    select status_code, content, error_msg into r from net._http_response where id = s.req_id;
    if found then
      if r.status_code = 200 then
        begin
          v_n := public._espn_aplicar(r.content::jsonb);
          update public.sync set ultimo_ok = now(), ultimo_erro = null, req_id = null where id = 1;
        exception when others then
          update public.sync set ultimo_erro = 'resposta inválida: ' || sqlerrm, req_id = null where id = 1;
        end;
      else
        update public.sync set ultimo_erro = coalesce(r.error_msg, 'http ' || r.status_code), req_id = null where id = 1;
      end if;
    end if;
  end if;
  select min(inicio), max(inicio) into v_ini, v_fim from public.jogos;
  if now() between v_ini - interval '15 minutes' and v_fim + interval '4 hours'
     and exists (select 1 from public.jogos where status <> 'encerrado') then
    update public.sync set req_id = net.http_get(url := s.url, timeout_milliseconds := 8000) where id = 1;
    return 'consultando; ' || v_n || ' jogos atualizados';
  end if;
  return 'fora da janela; ' || v_n || ' jogos atualizados';
end $$;

-- situação do placar automático (público: só horários e erro genérico)
create or replace function public.status_placar()
returns json language sql stable security definer set search_path = '' as $$
  select json_build_object('ativo', ativo, 'ultimo_ok', ultimo_ok, 'erro', ultimo_erro is not null)
  from public.sync where id = 1
$$;

-- admin: lançar à mão trava o jogo no modo manual; este comando devolve ao automático
create or replace function public.definir_resultado(p_chave text, p_jogo int, p_m int, p_v int, p_status text)
returns text language plpgsql security definer set search_path = '' as $$
begin
  if not public._admin_ok(p_chave) then return 'chave_invalida'; end if;
  if p_status not in ('agendado', 'ao_vivo', 'encerrado') then raise exception 'status_invalido'; end if;
  if p_status <> 'agendado' and (p_m is null or p_v is null) then raise exception 'placar_incompleto'; end if;
  update public.jogos set gols_m = p_m, gols_v = p_v, status = p_status, manual = true, atualizado_em = now() where id = p_jogo;
  return 'ok';
end $$;

create or replace function public.voltar_automatico(p_chave text, p_jogo int)
returns text language plpgsql security definer set search_path = '' as $$
begin
  if not public._admin_ok(p_chave) then return 'chave_invalida'; end if;
  update public.jogos set manual = false where id = p_jogo;
  return 'ok';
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
  public.voltar_automatico(text, int),
  public.remover_jogador(text, text),
  public.status_placar()
to anon, authenticated;

-- ── Agenda: a cada minuto (a função só consulta a ESPN na janela da rodada) ──
select cron.schedule('palpite-placares', '* * * * *', $$select public.sincronizar_placares()$$);
