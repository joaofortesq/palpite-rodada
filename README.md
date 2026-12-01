# Palpite da Rodada

Jogo gratuito de palpites para a 38ª rodada do Brasileirão 2026, sem apostas. É um PWA: funciona no navegador e pode ser instalado na tela inicial do Android e do iPhone.

- **Palpites:** placar dos 10 jogos, travado às 21h30 de 2/12, com salvamento automático.
- **Tabela:** como o campeonato termina com os seus palpites, com o Z4 destacado.
- **Ranking:** ranking geral e ligas privadas com código de convite (`?liga=CODIGO`).
- **Sua tabela final:** a classificação que os seus placares formam, atualizada a cada toque, com um card em imagem para postar e comparar no fim da rodada.
- **Admin (`/#admin`):** lançamento dos placares ao vivo; os pontos atualizam para todo mundo.

Pontuação: 10 pontos para placar exato, 7 para vencedor ou empate com o saldo certo, 5 só para o vencedor ou empate. Pela tabela final que os seus placares formam, vale +2 por time na posição exata (exceto as posições que já não podem mudar: 1º a 4º, 19º e 20º) e +10 por time que você mandou para o 17º ou 18º lugar e caiu mesmo; esses pontos valem para quem palpitou nos 10 jogos e entram quando a rodada termina. No ranking, o empate é decidido pelo número de placares exatos.

**Placar ao vivo automático:** o próprio banco consulta o placar público da ESPN a cada minuto durante a rodada (pg_cron + pg_net, veja `supabase/002_ao_vivo_e_posicoes.sql`). Se o admin corrigir um jogo à mão em `/#admin`, aquele jogo passa para o modo manual e o automático deixa de mexer nele, até alguém clicar em "Voltar ao automático".

## Rodar localmente

```
python3 -m http.server 8000
```

Sem `config.js` preenchido, o app roda em **modo local**: palpites e ranking ficam só no aparelho. A chave de admin nesse modo é `local`.

## Ligar o backend (Supabase)

1. Crie um projeto no Supabase.
2. No SQL Editor, rode `supabase/schema.sql`, depois `supabase/seed.sql`, `supabase/002_ao_vivo_e_posicoes.sql` e `supabase/003_posicoes_em_aberto.sql`.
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

A classificação após a 37ª rodada (pontos, vitórias, saldo e gols pró) veio da ESPN em 01/12/2026 e está em `app.js` (`TABELA`) e na tabela `base` do banco. O desempate segue vitórias, saldo e gols marcados; confronto direto não é considerado.
