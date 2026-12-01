-- Palpite da Rodada · atualização 003
-- Pontos por posição só para posições ainda em aberto.
-- Uma posição está definida quando nenhum resultado da última rodada (0 a 3 pontos
-- para cada time) consegue mudá-la. Com a tabela após a 37ª rodada: 1º a 4º, 19º e 20º.
-- Rode uma vez no SQL Editor, depois da 002.

create or replace function public._definidos()
returns table (sigla text)
language sql stable security definer set search_path = '' as $$
  select b.sigla from public.base b
  where 1 + (select count(*) from public.base k where k.pts > b.pts + 3)
      = 20 - (select count(*) from public.base j where j.pts + 3 < b.pts)
$$;

create or replace function public._pontos_posicao(p_jogador uuid)
returns table (posicoes int, caem int, pts int)
language plpgsql stable security definer set search_path = '' as $$
declare v_fim boolean; v_pos int; v_caem int;
begin
  select count(*) = 10 and bool_and(status = 'encerrado') into v_fim from public.jogos;
  if not v_fim or (select count(*) from public.palpites where jogador_id = p_jogador) < 10 then
    return query select 0, 0, 0; return;
  end if;
  select count(*) filter (where m.pos = r.pos and m.sigla not in (select d.sigla from public._definidos() d)),
         count(*) filter (where m.pos in (17, 18) and r.pos in (17, 18))
    into v_pos, v_caem
  from public._tabela(p_jogador) m join public._tabela(null) r on r.sigla = m.sigla;
  return query select v_pos, v_caem, v_pos * 2 + v_caem * 10;
end $$;

revoke execute on function public._definidos() from public, anon, authenticated;
revoke execute on function public._pontos_posicao(uuid) from public, anon, authenticated;
