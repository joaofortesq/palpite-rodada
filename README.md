# Palpite da Rodada

Jogo gratuito de palpites para a 38ª rodada do Brasileirão 2026, sem apostas. É um PWA: funciona no navegador e pode ser instalado na tela inicial do Android e do iPhone.

- **Palpites:** placar dos 10 jogos, travado às 21h30 de 2/12, com salvamento automático.
- **Tabela:** como o campeonato termina com os seus palpites, com o Z4 destacado.
- **Ranking:** ranking geral e ligas privadas com código de convite (`?liga=CODIGO`).
- **Admin (`/#admin`):** lançamento dos placares ao vivo; os pontos atualizam para todo mundo.

Pontuação: 10 pontos para placar exato, 7 para vencedor ou empate com o saldo certo, 5 só para o vencedor ou empate. No ranking, o empate é decidido pelo número de placares exatos.

## Rodar localmente

```
python3 -m http.server 8000
```

Sem `config.js` preenchido, o app roda em **modo local**: palpites e ranking ficam só no aparelho. A chave de admin nesse modo é `local`.

## Ligar o backend (Supabase)

1. Crie um projeto no Supabase.
2. No SQL Editor, rode `supabase/schema.sql` e depois `supabase/seed.sql`.
3. Defina a chave de admin:
   `insert into public.admin (id, chave_hash) values (1, public._hash('SUA-CHAVE')) on conflict (id) do update set chave_hash = excluded.chave_hash;`
4. Preencha `config.js` com a URL do projeto e a chave publicável (anon).

### Segurança

- O navegador só usa a chave publicável. Nenhuma tabela pode ser lida ou alterada diretamente, exceto a leitura da lista de jogos; todo o resto passa por funções RPC.
- Cada jogador recebe uma chave aleatória de 192 bits, e o banco guarda só o hash dela. O mesmo vale para a chave de admin.
- Palpites enviados depois do início do jogo são recusados pelo servidor.
- Ninguém vê o placar dos outros, só as porcentagens de mandante, empate e visitante.
- Há limite de tentativas por IP para criar apelidos, entrar com chave, entrar em ligas e usar a chave de admin.
- Apelidos aceitam só letras, números e `. _ -`, com filtro de palavrões. Um apelido ofensivo é removido com `select remover_jogador('CHAVE-ADMIN', 'apelido');`.
- O `vercel.json` define CSP restritiva (só scripts do próprio site), HSTS, anti-iframe e outros cabeçalhos de segurança.

## Publicar

É um site estático, sem build. Para publicar na Vercel, rode `vercel deploy --prod` nesta pasta. Também funciona em Netlify, Cloudflare Pages ou GitHub Pages.

## Testar outros horários

Use `?agora=2026-12-03T01:10:00Z` para ver a tela depois que os jogos começam.

## Dados

A classificação após a 37ª rodada está em `app.js` (`TABELA`) e foi tirada da imprensa esportiva. Vitórias e saldo de gols só foram confirmados para Flamengo, Palmeiras, Cruzeiro, Internacional e Grêmio. Confira na tabela oficial da CBF antes de divulgar.
