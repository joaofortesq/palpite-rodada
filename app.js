(() => {
'use strict';

/* ── Dados da rodada ───────────────────────────────────────────────────────
   Classificação após a 37ª rodada (fontes: imprensa esportiva, 30/11–01/12/2026).
   v = vitórias e sg = saldo, só onde a imprensa confirmou; null = não confirmado.
   A ordem da lista já reflete os critérios de desempate atuais. */
const TEAMS = {
  FLA: { n: 'Flamengo',      c: ['#c8102e', '#111111', '#fff'] },
  PAL: { n: 'Palmeiras',     c: ['#006437', '#ffffff', '#fff'] },
  CRU: { n: 'Cruzeiro',      c: ['#0033a0', '#ffffff', '#fff'] },
  FLU: { n: 'Fluminense',    c: ['#7a0f2e', '#00613c', '#fff'] },
  CAP: { n: 'Athletico-PR',  c: ['#c8102e', '#111111', '#fff'] },
  BAH: { n: 'Bahia',         c: ['#0055a5', '#d0101e', '#fff'] },
  SAN: { n: 'Santos',        c: ['#ffffff', '#111111', '#111'], light: true },
  CAM: { n: 'Atlético-MG',   c: ['#111111', '#ffffff', '#fff'] },
  RBB: { n: 'Bragantino',    c: ['#ffffff', '#d5001c', '#111'], light: true },
  VAS: { n: 'Vasco',         c: ['#111111', '#ffffff', '#fff'] },
  SAO: { n: 'São Paulo',     c: ['#ffffff', '#d0101e', '#111'], light: true },
  CFC: { n: 'Coritiba',      c: ['#00544e', '#ffffff', '#fff'] },
  VIT: { n: 'Vitória',       c: ['#d0101e', '#111111', '#fff'] },
  COR: { n: 'Corinthians',   c: ['#ffffff', '#111111', '#111'], light: true },
  MIR: { n: 'Mirassol',      c: ['#f7d117', '#0a7a3b', '#111'] },
  BOT: { n: 'Botafogo',      c: ['#111111', '#ffffff', '#fff'] },
  INT: { n: 'Internacional', c: ['#e30613', '#ffffff', '#fff'] },
  GRE: { n: 'Grêmio',        c: ['#0d80bf', '#111111', '#fff'] },
  REM: { n: 'Remo',          c: ['#0b2a5b', '#ffffff', '#fff'] },
  CHA: { n: 'Chapecoense',   c: ['#0a7a3b', '#ffffff', '#fff'] },
};

const TABELA = [
  ['FLA', 81, 24, 43], ['PAL', 74, 21, 35], ['CRU', 69, 21, 10], ['FLU', 63, null, null],
  ['CAP', 57, null, null], ['BAH', 57, null, null], ['SAN', 53, null, null], ['CAM', 52, null, null],
  ['RBB', 50, null, null], ['VAS', 50, null, null], ['SAO', 48, null, null], ['CFC', 46, null, null],
  ['VIT', 44, null, null], ['COR', 44, null, null], ['MIR', 44, null, null], ['BOT', 43, null, null],
  ['INT', 41, 10, -7], ['GRE', 41, 10, -9], ['REM', 32, null, null], ['CHA', 24, null, null],
];
const JA_CAIRAM = ['REM', 'CHA'];

const INICIO = '2026-12-03T00:30:00Z'; // quarta 2/12, 21h30 de Brasília
const JOGOS_BASE = [
  { id: 1,  m: 'FLA', v: 'CHA', est: 'Maracanã',                stake: 'Festa do campeão' },
  { id: 2,  m: 'VAS', v: 'VIT', est: 'São Januário',            stake: 'Vitória (44) ainda olha o Z4', hot: true },
  { id: 3,  m: 'SAN', v: 'BOT', est: 'Vila Belmiro',            stake: 'Botafogo (43) precisa vencer', hot: true },
  { id: 4,  m: 'PAL', v: 'CFC', est: 'Nubank Parque',           stake: 'Palmeiras fecha como vice' },
  { id: 5,  m: 'RBB', v: 'FLU', est: 'Cícero de Souza Marques', stake: '' },
  { id: 6,  m: 'CRU', v: 'INT', est: 'Mineirão',                stake: 'Inter (41) começa no Z4', hot: true },
  { id: 7,  m: 'GRE', v: 'MIR', est: 'Arena do Grêmio',         stake: 'Confronto direto contra a queda', hot: true },
  { id: 8,  m: 'CAP', v: 'SAO', est: 'Arena da Baixada',        stake: '' },
  { id: 9,  m: 'BAH', v: 'CAM', est: 'Arena Fonte Nova',        stake: '' },
  { id: 10, m: 'REM', v: 'COR', est: 'Mangueirão',              stake: 'Corinthians (44) se salva com empate', hot: true },
];

/* ── Utilidades ──────────────────────────────────────────────────────────── */
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ls = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} },
};
const params = new URLSearchParams(location.search);
// ?agora=2026-12-03T01:10:00Z simula outro horário (útil para testar a tela pós-início)
const OFFSET = params.get('agora') ? Date.parse(params.get('agora')) - Date.now() : 0;
const now = () => Date.now() + OFFSET;

function pontos(pm, pv, rm, rv) {
  if (rm == null || rv == null || pm == null || pv == null) return 0;
  if (pm === rm && pv === rv) return 10;
  const s = Math.sign(pm - pv), r = Math.sign(rm - rv);
  if (s === r && pm - pv === rm - rv) return 7;
  if (s === r) return 5;
  return 0;
}

function crest(sig, extra = '') {
  const t = TEAMS[sig] || { c: ['#777', '#555', '#fff'] };
  return `<span class="crest${t.light ? ' light' : ''} ${extra}" style="--c1:${t.c[0]};--c2:${t.c[1]};--t:${t.c[2]}" aria-hidden="true">${sig}</span>`;
}
const nome = (s) => (TEAMS[s] ? TEAMS[s].n : s);

const ERROS = {
  apelido_em_uso: 'Esse apelido já está em uso. Tente outro.',
  apelido_invalido: 'O apelido precisa ter de 2 a 20 caracteres.',
  sessao_invalida: 'Chave não encontrada. Confira e tente de novo.',
  liga_inexistente: 'Não achamos uma liga com esse código.',
  nome_invalido: 'O nome da liga precisa ter de 2 a 40 caracteres.',
  chave_invalida: 'Chave de admin incorreta.',
  modo_local: 'Ligas funcionam quando o app está conectado ao servidor.',
};
const msgErro = (e) => {
  const m = String((e && e.message) || e || '');
  const k = Object.keys(ERROS).find((x) => m.includes(x));
  return k ? ERROS[k] : 'Não deu certo agora. Verifique a conexão e tente de novo.';
};

/* ── API: Supabase quando configurado, senão modo local ─────────────────── */
const CFG = window.PALPITE_CONFIG || {};
const REMOTO = !!(CFG.supabaseUrl && CFG.supabaseKey && window.supabase);

const API = REMOTO ? (() => {
  const sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey, { auth: { persistSession: false } });
  const rpc = async (fn, args) => { const { data, error } = await sb.rpc(fn, args); if (error) throw new Error(error.message); return data; };
  return {
    async jogos() {
      const { data, error } = await sb.from('jogos').select('*').order('id');
      if (error) throw new Error(error.message);
      return data.map((r) => ({ id: r.id, inicio: r.inicio, gm: r.gols_m, gv: r.gols_v, status: r.status, m: r.mandante, v: r.visitante, est: r.estadio }));
    },
    criar: (apelido) => rpc('criar_jogador', { p_apelido: apelido }),
    entrarChave: (token) => rpc('entrar_com_chave', { p_token: token }),
    meus: (token) => rpc('meus_palpites', { p_token: token }),
    salvar: (token, arr) => rpc('salvar_palpites', { p_token: token, p_palpites: arr }),
    resumo: () => rpc('resumo_palpites', {}),
    ranking: (liga) => rpc('ranking', { p_liga: liga || null }),
    criarLiga: (token, n) => rpc('criar_liga', { p_token: token, p_nome: n }),
    entrarLiga: (token, c) => rpc('entrar_liga', { p_token: token, p_codigo: c }),
    verLiga: (c) => rpc('ver_liga', { p_codigo: c }),
    minhasLigas: (token) => rpc('minhas_ligas', { p_token: token }),
    checarAdmin: (k) => rpc('checar_admin', { p_chave: k }),
    resultado: (k, id, m, v, st) => rpc('definir_resultado', { p_chave: k, p_jogo: id, p_m: m, p_v: v, p_status: st }),
  };
})() : {
  async jogos() {
    const res = ls.get('pr_local_res', {});
    return JOGOS_BASE.map((j) => ({ ...j, inicio: INICIO, gm: res[j.id]?.[0] ?? null, gv: res[j.id]?.[1] ?? null, status: res[j.id]?.[2] || 'agendado' }));
  },
  async criar(apelido) { const a = apelido.trim(); if (a.length < 2 || a.length > 20) throw new Error('apelido_invalido'); return { id: 'local', apelido: a, token: 'local-' + Math.random().toString(36).slice(2, 10) }; },
  async entrarChave() { throw new Error('sessao_invalida'); },
  async meus() { return []; },
  async salvar(_t, arr) { return arr.length; },
  async resumo() { return []; },
  async ranking() {
    if (!S.me) return [];
    let p = 0, ex = 0, ac = 0, n = 0;
    S.jogos.forEach((j) => { const k = S.picks[j.id]; if (!k) return; n++; if (j.status === 'agendado') return; const x = pontos(k[0], k[1], j.gm, j.gv); p += x; if (x === 10) ex++; if (x >= 5) ac++; });
    return [{ jogador_id: S.me.id, apelido: S.me.apelido, pontos: p, exatos: ex, acertos: ac, palpites: n }];
  },
  async criarLiga() { throw new Error('modo_local'); },
  async entrarLiga() { throw new Error('modo_local'); },
  async verLiga() { return null; },
  async minhasLigas() { return []; },
  async checarAdmin(k) { return k === 'local'; },
  async resultado(_k, id, m, v, st) { const r = ls.get('pr_local_res', {}); r[id] = [m, v, st]; ls.set('pr_local_res', r); },
};

/* ── Estado ──────────────────────────────────────────────────────────────── */
const S = {
  tab: 'palpites',
  jogos: JOGOS_BASE.map((j) => ({ ...j, inicio: INICIO, gm: null, gv: null, status: 'agendado' })),
  picks: ls.get('pr_picks', {}),        // { [jogoId]: [m, v] }
  me: ls.get('pr_me', null),             // { id, apelido, token }
  resumo: {},
  ranking: null,
  rkLiga: ls.get('pr_rk_liga', ''),
  ligas: [],
  modoTabela: 'meus',
  dirty: new Set(),
  saving: false,
  savedAt: null,
  saveErr: '',
  admin: (() => { try { return sessionStorage.getItem('pr_admin') || ''; } catch { return ''; } })(),
};
const stakeOf = (id) => JOGOS_BASE.find((j) => j.id === id) || {};
const travado = (j) => j.status !== 'agendado' || now() >= Date.parse(j.inicio);
const algumTravado = () => S.jogos.some(travado);
const temResultado = () => S.jogos.some((j) => j.status !== 'agendado' && j.gm != null);

/* ── Simulação da tabela ─────────────────────────────────────────────────── */
function simular(fonte) {
  const rows = TABELA.map(([s, p, v, sg], i) => ({ s, p, j: 37, v, sg, o: i }));
  const by = Object.fromEntries(rows.map((r) => [r.s, r]));
  let faltam = 0;
  S.jogos.forEach((j) => {
    let gm, gv;
    if (fonte === 'meus') { const k = S.picks[j.id]; if (!k) { faltam++; return; } [gm, gv] = k; }
    else if (fonte === 'real') { if (j.status === 'agendado' || j.gm == null) { faltam++; return; } gm = j.gm; gv = j.gv; }
    else return;
    const a = by[j.m], b = by[j.v];
    if (!a || !b) return;
    a.j++; b.j++;
    const d = gm - gv;
    if (d > 0) { a.p += 3; if (a.v != null) a.v++; } else if (d < 0) { b.p += 3; if (b.v != null) b.v++; } else { a.p++; b.p++; }
    if (a.sg != null) a.sg += d; if (b.sg != null) b.sg -= d;
  });
  rows.sort((x, y) => (y.p - x.p)
    || (x.v != null && y.v != null ? y.v - x.v : 0)
    || (x.sg != null && y.sg != null ? y.sg - x.sg : 0)
    || x.o - y.o);
  rows.forEach((r, i) => { r.pos = i + 1; r.mv = r.o - i; });
  return { rows, faltam };
}

/* ── Render: a linha do Z4 no topo ───────────────────────────────────────── */
function renderCut() {
  const fonte = temResultado() ? 'real' : 'atual';
  const { rows } = simular(fonte);
  const zona = rows.slice(12, 18); // 13º a 18º
  $('#cut').innerHTML = zona.map((r) => `
    ${r.pos === 17 ? '<div class="cutline">zona de rebaixamento</div>' : ''}
    <div class="cutrow${r.pos >= 17 ? ' z' : ''}">
      <span class="pos cond">${r.pos}º</span>${crest(r.s)}
      <span>${esc(nome(r.s))}</span><span class="pts num">${r.p}</span>
    </div>`).join('');
}

/* ── Render: palpites ────────────────────────────────────────────────────── */
function hora(iso) {
  const d = new Date(iso);
  return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' }).replace(':', 'h');
}

function cardJogo(j) {
  const k = S.picks[j.id];
  const lock = travado(j);
  const st = stakeOf(j.id);
  const lado = (sig, idx) => `
    <div class="lado">
      ${crest(sig)}
      <div class="tname">${esc(nome(sig))}<small>${idx === 0 ? 'mandante' : 'visitante'}</small></div>
      <div class="step">
        <button type="button" data-act="dec" data-j="${j.id}" data-s="${idx}" aria-label="Menos um gol para ${esc(nome(sig))}">−</button>
        <output class="score num${k ? ' set' : ''}" aria-label="Gols ${esc(nome(sig))}">${k ? k[idx] : '–'}</output>
        <button type="button" data-act="inc" data-j="${j.id}" data-s="${idx}" aria-label="Mais um gol para ${esc(nome(sig))}">+</button>
      </div>
    </div>`;
  let foot = '';
  const r = S.resumo[j.id];
  if (j.status !== 'agendado' && j.gm != null) {
    const p = k ? pontos(k[0], k[1], j.gm, j.gv) : null;
    const live = j.status === 'ao_vivo';
    foot = `<div class="real">${live ? '<span class="chip live">Ao vivo</span>' : '<span>Final</span>'}
      <b class="num">${esc(nome(j.m))} ${j.gm} × ${j.gv} ${esc(nome(j.v))}</b></div>
      <span style="margin-left:auto">${k ? `<span class="chip p${p}">${live ? 'Até agora ' : ''}+${p} pts</span>` : '<span class="chip p0">Sem palpite</span>'}</span>`;
  } else if (r && r.total > 0) {
    const pc = (x) => Math.round((x / r.total) * 100);
    foot = `<div class="split"><div class="bar"><span style="width:${pc(r.mandante)}%"></span><span style="width:${pc(r.empate)}%"></span><span style="width:${pc(r.visitante)}%"></span></div>
      <div class="lbl"><span>${esc(nome(j.m))} ${pc(r.mandante)}%</span><span>Empate ${pc(r.empate)}%</span><span>${esc(nome(j.v))} ${pc(r.visitante)}%</span></div></div>`;
  } else if (lock) {
    foot = '<span>Bola rolando. Palpites fechados.</span>';
  } else {
    foot = `<span>${REMOTO ? 'Seja o primeiro a palpitar neste jogo.' : 'Toque em + e − para marcar o placar.'}</span>`;
  }
  return `<article class="jogo${k ? ' ok' : ''}${lock ? ' lock' : ''}" data-id="${j.id}">
    <div class="jhead"><span>${esc(j.est || '')} · ${hora(j.inicio)}</span>${st.stake ? `<span class="stake${st.hot ? ' hot' : ''}">${esc(st.stake)}</span>` : ''}</div>
    ${lado(j.m, 0)}${lado(j.v, 1)}
    <div class="jfoot">${foot}</div>
  </article>`;
}

function renderPalpites() {
  const fechado = algumTravado();
  const pts = S.jogos.reduce((a, j) => { const k = S.picks[j.id]; return a + (k && j.status !== 'agendado' ? pontos(k[0], k[1], j.gm, j.gv) : 0); }, 0);
  $('#v-palpites').innerHTML = `
    <div class="sec-head">
      <h2>${fechado ? 'Seus palpites' : 'Crave os placares'}</h2>
      <p>${temResultado() ? `Você soma <b class="num">${pts}</b> pontos na rodada.` : 'Placar exato vale 10 pontos. Todos os jogos começam às 21h30.'}</p>
    </div>
    <div class="grid">${S.jogos.map(cardJogo).join('')}</div>
    <div class="panel" style="margin-top:18px">
      <h3>Como pontua</h3>
      <div class="rules">
        <span class="chip p10">10 pts</span><span>Placar exato</span>
        <span class="chip p7">7 pts</span><span>Acertou o vencedor (ou empate) e o saldo de gols. Ex.: palpite 2×0, deu 3×1</span>
        <span class="chip p5">5 pts</span><span>Acertou só o vencedor ou o empate</span>
        <span class="chip p0">0 pts</span><span>Errou o resultado</span>
      </div>
      <p class="small" style="margin:12px 0 0">Empate no ranking: decide quem tiver mais placares exatos.</p>
    </div>
    ${REMOTO ? '' : '<p class="note">Modo local: seus palpites ficam só neste aparelho e o ranking mostra só você até o app ser ligado ao servidor.</p>'}`;
  renderSaveBar();
}

function renderSaveBar() {
  const n = Object.keys(S.picks).length;
  $('#pcount').textContent = `${n}/10`;
  $('#pbar').style.width = `${n * 10}%`;
  const btn = $('#saveBtn');
  const fechado = algumTravado();
  let st;
  if (S.saveErr) st = S.saveErr;
  else if (S.saving) st = 'salvando…';
  else if (!S.me) st = fechado ? 'palpites fechados' : 'salvos só neste aparelho';
  else if (S.dirty.size) st = 'alterações não salvas';
  else if (S.savedAt) st = `salvos às ${new Date(S.savedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
  else st = n ? 'salvos' : 'nenhum palpite ainda';
  $('#pstatus').textContent = st;
  if (!S.me) { btn.textContent = fechado ? 'Ver ranking' : 'Entrar no ranking'; btn.disabled = false; btn.dataset.do = fechado ? 'ranking' : 'entrar'; }
  else if (fechado) { btn.textContent = 'Ver ranking'; btn.disabled = false; btn.dataset.do = 'ranking'; }
  else { btn.textContent = S.dirty.size ? 'Salvar' : 'Salvo'; btn.disabled = !S.dirty.size || S.saving; btn.dataset.do = 'salvar'; }
  $('#savebar').hidden = S.tab === 'admin';
}

/* ── Render: tabela ──────────────────────────────────────────────────────── */
function renderTabela() {
  const real = temResultado();
  if (S.modoTabela === 'real' && !real) S.modoTabela = 'meus';
  const { rows, faltam } = simular(S.modoTabela);
  const caem = rows.filter((r) => r.pos >= 17 && !JA_CAIRAM.includes(r.s)).map((r) => nome(r.s));
  let finding;
  if (S.modoTabela === 'atual') finding = 'Classificação antes da última rodada.';
  else if (S.modoTabela === 'meus' && faltam === 10) finding = 'Dê seus palpites e veja aqui como a tabela termina.';
  else if (faltam > 0) finding = `${S.modoTabela === 'meus' ? 'Com seus palpites até agora' : 'Com os placares até agora'}, caem <span class="r">${caem.map(esc).join(' e ')}</span>. Faltam ${faltam} ${faltam === 1 ? 'jogo' : 'jogos'}.`;
  else finding = `${S.modoTabela === 'meus' ? 'Pelos seus palpites' : 'Resultado final'}: caem <span class="r">${caem.map(esc).join(' e ')}</span>, junto com Remo e Chapecoense.`;
  const btn = (k, t) => `<button type="button" data-modo="${k}" aria-pressed="${S.modoTabela === k}">${t}</button>`;
  $('#v-tabela').innerHTML = `
    <div class="sec-head">
      <h2>Como termina</h2>
      <div class="seg" role="group" aria-label="Tabela">${btn('meus', 'Com meus palpites')}${real ? btn('real', 'Placares reais') : ''}${btn('atual', 'Antes da rodada')}</div>
    </div>
    <p class="finding">${finding}</p>
    <div class="tblwrap"><table>
      <thead><tr><th>#</th><th>Time</th><th>P</th><th>J</th><th class="hide-s">V</th><th class="hide-s">SG</th><th><span class="mv"></span></th></tr></thead>
      <tbody>${rows.map((r) => {
        const caiu = r.pos >= 17;
        const mv = S.modoTabela === 'atual' || r.mv === 0 ? '' : r.mv > 0 ? `<span class="mv up">▲${r.mv}</span>` : `<span class="mv dn">▼${-r.mv}</span>`;
        return `<tr class="${caiu ? 'z' : ''}${r.pos === 16 ? ' zcut' : ''}${r.pos === 1 ? ' c1' : ''}">
          <td class="pos">${r.pos}</td>
          <td><span class="tteam">${crest(r.s)}${esc(nome(r.s))}${r.pos === 1 && r.s === 'FLA' ? '<span class="tag camp">Campeão</span>' : ''}${JA_CAIRAM.includes(r.s) ? '<span class="tag caiu">Rebaixado</span>' : ''}</span></td>
          <td class="pts num">${r.p}</td><td class="num">${r.j}</td>
          <td class="num hide-s">${r.v ?? '–'}</td><td class="num hide-s">${r.sg == null ? '–' : (r.sg > 0 ? '+' : '') + r.sg}</td>
          <td>${mv || '<span class="mv"></span>'}</td></tr>`;
      }).join('')}</tbody>
    </table></div>
    <div class="legend"><span><i style="background:var(--red-soft);border:1px solid var(--red)"></i>Zona de rebaixamento (4 times)</span><span>Desempate: vitórias, depois saldo de gols</span></div>
    <p class="note">Vitórias e saldo aparecem só para os times em que esses números foram confirmados. Nos demais, empates de pontos mantêm a ordem atual da tabela.</p>`;
}

/* ── Render: ranking ─────────────────────────────────────────────────────── */
function renderRanking() {
  const ligaAtual = S.ligas.find((l) => l.codigo === S.rkLiga);
  const segs = [`<button type="button" data-liga="" aria-pressed="${!S.rkLiga}">Geral</button>`]
    .concat(S.ligas.map((l) => `<button type="button" data-liga="${esc(l.codigo)}" aria-pressed="${S.rkLiga === l.codigo}">${esc(l.nome)}</button>`)).join('');
  let corpo;
  if (S.ranking == null) corpo = '<div class="empty">Carregando ranking…</div>';
  else if (!S.ranking.length) corpo = `<div class="empty"><b>Ninguém pontuou ainda</b>${S.me ? 'Chame os amigos e acompanhe aqui a partir das 21h30.' : 'Escolha um apelido e entre no ranking.'}</div>`;
  else {
    let pos = 0, ant = null;
    corpo = `<div class="tblwrap"><table class="rk"><thead><tr><th>#</th><th>Jogador</th><th>Pts</th><th>Exatos</th><th class="hide-s">Acertos</th></tr></thead><tbody>${
      S.ranking.map((r, i) => { const chave = `${r.pontos}-${r.exatos}-${r.acertos}`; if (chave !== ant) pos = i + 1; ant = chave;
        const eu = S.me && r.jogador_id === S.me.id;
        return `<tr class="${eu ? 'eu' : ''}"><td class="pos">${pos}</td><td>${esc(r.apelido)}${eu ? ' <span class="small">(você)</span>' : ''}</td><td class="pts num">${r.pontos}</td><td class="num">${r.exatos}</td><td class="num hide-s">${r.acertos}</td></tr>`; }).join('')
    }</tbody></table></div>`;
  }
  const link = (c) => `${location.origin}${location.pathname}?liga=${encodeURIComponent(c)}`;
  const conta = S.me ? `
      <div class="panel">
        <h3>${esc(S.me.apelido)}</h3>
        <p>Seus palpites estão salvos neste aparelho. Para jogar em outro, use sua chave de acesso. Guarde-a com você e não compartilhe.</p>
        <div class="row"><button class="btn ghost" type="button" data-do="chave">Mostrar minha chave</button><button class="linkbtn" type="button" data-do="sair">Sair deste aparelho</button></div>
        <div id="chaveBox"></div>
      </div>` : `
      <div class="panel">
        <h3>Entre no ranking</h3>
        <p>Escolha um apelido. Não pedimos e-mail nem senha.</p>
        <button class="btn" type="button" data-do="entrar">Escolher apelido</button>
      </div>`;
  $('#v-ranking').innerHTML = `
    <div class="sec-head"><h2>${ligaAtual ? esc(ligaAtual.nome) : 'Ranking geral'}</h2>${S.ligas.length ? `<div class="seg" role="group" aria-label="Liga">${segs}</div>` : ''}</div>
    <div class="cols">
      <div>${corpo}
        ${ligaAtual ? `<div class="codebox"><div><div class="small">Código da liga</div><code>${esc(ligaAtual.codigo)}</code></div><button class="btn ghost" type="button" data-copy="${esc(link(ligaAtual.codigo))}">Copiar convite</button></div>` : ''}
        <p class="note">Os pontos entram assim que o placar de cada jogo é lançado, inclusive durante a partida.</p>
      </div>
      <div>
        ${conta}
        <div class="panel">
          <h3>Liga com os amigos</h3>
          <p>Crie uma liga e mande o convite no grupo. Cada um entra com o próprio apelido.</p>
          <form id="fLiga" class="row"><input class="inp" id="ligaNome" maxlength="40" placeholder="Ex.: Pelada de quinta" autocomplete="off"><button class="btn dark" type="submit">Criar</button></form>
          <form id="fEntrar" class="row" style="margin-top:10px"><input class="inp" id="ligaCod" maxlength="6" placeholder="Código, ex.: K7QF2M" autocomplete="off" style="text-transform:uppercase"><button class="btn ghost" type="submit">Entrar</button></form>
          <div class="msg" id="ligaMsg"></div>
        </div>
      </div>
    </div>`;
}

/* ── Render: admin (#admin) ──────────────────────────────────────────────── */
function renderAdmin() {
  const el = $('#v-admin');
  if (!S.admin) {
    el.innerHTML = `<div class="sec-head"><h2>Lançar placares</h2></div>
      <form id="fAdmin" class="panel" style="max-width:480px"><h3>Chave de admin</h3><p>Só quem organiza o jogo lança os placares.</p>
      <div class="row"><input class="inp" id="admKey" type="password" autocomplete="off"><button class="btn dark">Entrar</button></div><div class="msg" id="admMsg"></div></form>`;
    return;
  }
  el.innerHTML = `<div class="sec-head"><h2>Lançar placares</h2><button class="linkbtn" type="button" data-do="admsair">Sair do admin</button></div>
    <div class="grid">${S.jogos.map((j) => `
      <form class="jogo fRes" data-id="${j.id}">
        <div class="jhead"><span>${esc(nome(j.m))} × ${esc(nome(j.v))}</span><span>${esc(j.status)}</span></div>
        <div class="row" style="align-items:center">
          <input class="inp num" name="m" type="number" min="0" max="30" inputmode="numeric" value="${j.gm ?? ''}" style="width:80px;flex:0 0 80px" aria-label="Gols ${esc(nome(j.m))}">
          <span>×</span>
          <input class="inp num" name="v" type="number" min="0" max="30" inputmode="numeric" value="${j.gv ?? ''}" style="width:80px;flex:0 0 80px" aria-label="Gols ${esc(nome(j.v))}">
          <select class="inp" name="st" style="flex:1 1 130px">${['agendado', 'ao_vivo', 'encerrado'].map((s) => `<option value="${s}"${j.status === s ? ' selected' : ''}>${s.replace('_', ' ')}</option>`).join('')}</select>
          <button class="btn dark">Salvar</button>
        </div>
        <div class="msg"></div>
      </form>`).join('')}</div>`;
}

/* ── Navegação ───────────────────────────────────────────────────────────── */
function setTab(t, push = true) {
  S.tab = t;
  ['palpites', 'tabela', 'ranking', 'admin'].forEach((k) => { $('#v-' + k).hidden = k !== t; const b = $('#t-' + k); if (b) b.setAttribute('aria-selected', String(k === t)); });
  if (push) { const h = t === 'palpites' ? '' : '#' + t; if (location.hash !== h) history.replaceState(null, '', location.pathname + location.search + h); }
  render();
  if (t === 'ranking') carregarRanking();
}
function render() {
  renderCut();
  if (S.tab === 'palpites') renderPalpites();
  if (S.tab === 'tabela') renderTabela();
  if (S.tab === 'ranking') renderRanking();
  if (S.tab === 'admin') renderAdmin();
  renderSaveBar();
  const me = $('#meBtn');
  me.innerHTML = S.me ? `Jogando como <b>${esc(S.me.apelido)}</b>` : '';
}

/* ── Relógio ─────────────────────────────────────────────────────────────── */
function tick() {
  const ini = Math.min(...S.jogos.map((j) => Date.parse(j.inicio)));
  const ms = ini - now();
  const el = $('#clock'), txt = $('#clockTxt');
  const todosFim = S.jogos.every((j) => j.status === 'encerrado');
  el.classList.toggle('live', ms <= 0 && !todosFim);
  if (todosFim) txt.textContent = 'Rodada encerrada';
  else if (ms <= 0) txt.textContent = 'Bola rolando · palpites fechados';
  else {
    const h = Math.floor(ms / 3.6e6), m = Math.floor((ms % 3.6e6) / 6e4);
    txt.textContent = h >= 24 ? 'Palpites fecham quarta, 21h30' : `Palpites fecham em ${h ? h + 'h ' : ''}${m}min`;
  }
}

/* ── Ações ───────────────────────────────────────────────────────────────── */
let saveTimer = null;
function mudarPlacar(id, lado, delta) {
  const j = S.jogos.find((x) => x.id === id);
  if (!j || travado(j)) return;
  const k = S.picks[id] ? [...S.picks[id]] : [0, 0];
  if (S.picks[id] || delta > 0) k[lado] = Math.max(0, Math.min(20, k[lado] + delta));
  S.picks[id] = k;
  ls.set('pr_picks', S.picks);
  S.dirty.add(id);
  S.saveErr = '';
  const card = document.querySelector(`.jogo[data-id="${id}"]`);
  if (card) card.outerHTML = cardJogo(j);
  renderSaveBar();
  renderCut();
  if (S.me) { clearTimeout(saveTimer); saveTimer = setTimeout(salvar, 900); }
}

async function salvar() {
  if (!S.me || !S.dirty.size || S.saving) return;
  const ids = [...S.dirty];
  S.saving = true; renderSaveBar();
  try {
    await API.salvar(S.me.token, ids.map((id) => ({ jogo: id, m: S.picks[id][0], v: S.picks[id][1] })));
    ids.forEach((id) => S.dirty.delete(id));
    S.savedAt = Date.now();
    ls.set('pr_dirty', [...S.dirty]);
  } catch (e) {
    S.saveErr = msgErro(e) === ERROS.sessao_invalida ? 'sessão expirou, entre de novo' : 'sem conexão, tentando de novo';
    if (!S.saveErr.startsWith('sessão')) setTimeout(salvar, 8000);
  } finally {
    S.saving = false; renderSaveBar();
  }
}

function abrirModal(html) { const m = $('#modal'); m.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`; m.hidden = false; const i = m.querySelector('input'); if (i) setTimeout(() => i.focus(), 30); }
function fecharModal() { $('#modal').hidden = true; $('#modal').innerHTML = ''; }

function modalEntrar(modo = 'novo') {
  if (modo === 'chave') {
    abrirModal(`<h3>Entrar com chave</h3><p>Cole a chave de acesso que aparece em “Mostrar minha chave” no outro aparelho.</p>
      <form id="fChave"><input class="inp" id="chaveIn" autocomplete="off" spellcheck="false" placeholder="Sua chave de acesso">
      <div class="msg err" id="mMsg"></div>
      <div class="acts"><button class="linkbtn" type="button" data-do="modal-novo">Criar apelido novo</button><span class="row"><button class="btn ghost" type="button" data-do="fechar">Cancelar</button><button class="btn">Entrar</button></span></div></form>`);
    return;
  }
  abrirModal(`<h3>Como você quer aparecer?</h3><p>Esse apelido aparece no ranking para todo mundo.</p>
    <form id="fApelido"><input class="inp" id="apelidoIn" maxlength="20" autocomplete="nickname" placeholder="Ex.: Zé do Grêmio">
    <div class="msg err" id="mMsg"></div>
    <div class="acts"><button class="linkbtn" type="button" data-do="modal-chave">Já jogo em outro aparelho</button><span class="row"><button class="btn ghost" type="button" data-do="fechar">Cancelar</button><button class="btn">Entrar</button></span></div></form>`);
}

async function aposEntrar(me) {
  S.me = me; ls.set('pr_me', me);
  // traz palpites já salvos no servidor e envia os deste aparelho
  try {
    const srv = await API.meus(me.token);
    srv.forEach((p) => { if (!S.picks[p.jogo_id]) S.picks[p.jogo_id] = [p.gols_m, p.gols_v]; });
  } catch {}
  Object.keys(S.picks).forEach((id) => { const j = S.jogos.find((x) => x.id === +id); if (j && !travado(j)) S.dirty.add(+id); });
  ls.set('pr_picks', S.picks);
  await entrarLigaPendente();
  await carregarLigas();
  fecharModal();
  render();
  salvar();
}

async function entrarLigaPendente() {
  const c = ls.get('pr_liga_pendente', '');
  if (!c || !S.me) return;
  try { const l = await API.entrarLiga(S.me.token, c); S.rkLiga = l.codigo; ls.set('pr_rk_liga', l.codigo); } catch {}
  ls.del('pr_liga_pendente');
}

async function carregarLigas() {
  if (!S.me) { S.ligas = []; return; }
  try { S.ligas = await API.minhasLigas(S.me.token); } catch { S.ligas = []; }
  if (S.rkLiga && !S.ligas.some((l) => l.codigo === S.rkLiga)) S.rkLiga = '';
}

async function carregarRanking() {
  try { S.ranking = await API.ranking(S.rkLiga || null); } catch { if (S.ranking == null) S.ranking = []; }
  if (S.tab === 'ranking') renderRanking();
}

async function carregarJogos() {
  try {
    const js = await API.jogos();
    if (js && js.length) S.jogos = js;
  } catch {}
  try { const r = await API.resumo(); S.resumo = Object.fromEntries((r || []).map((x) => [x.jogo_id, x])); } catch {}
}

function copiar(texto, btn) {
  const ok = () => { const t = btn.textContent; btn.textContent = 'Copiado'; setTimeout(() => { btn.textContent = t; }, 1600); };
  if (navigator.clipboard) navigator.clipboard.writeText(texto).then(ok, () => prompt('Copie o link:', texto));
  else prompt('Copie o link:', texto);
}

/* ── Eventos ─────────────────────────────────────────────────────────────── */
document.addEventListener('click', async (ev) => {
  const t = ev.target.closest('button');
  if (!t) { if (ev.target.id === 'modal') fecharModal(); return; }
  if (t.dataset.tab) return setTab(t.dataset.tab);
  if (t.dataset.act) return mudarPlacar(+t.dataset.j, +t.dataset.s, t.dataset.act === 'inc' ? 1 : -1);
  if (t.dataset.modo) { S.modoTabela = t.dataset.modo; return renderTabela(); }
  if (t.dataset.liga !== undefined) { S.rkLiga = t.dataset.liga; ls.set('pr_rk_liga', S.rkLiga); S.ranking = null; renderRanking(); return carregarRanking(); }
  if (t.dataset.copy) return copiar(t.dataset.copy, t);
  switch (t.dataset.do) {
    case 'entrar': return modalEntrar('novo');
    case 'modal-chave': return modalEntrar('chave');
    case 'modal-novo': return modalEntrar('novo');
    case 'fechar': return fecharModal();
    case 'salvar': clearTimeout(saveTimer); return salvar();
    case 'ranking': return setTab('ranking');
    case 'chave': {
      const box = $('#chaveBox');
      box.innerHTML = `<div class="codebox"><code style="font-size:15px;letter-spacing:0;overflow-wrap:anywhere">${esc(S.me.token)}</code><button class="btn ghost" type="button" data-copy="${esc(S.me.token)}">Copiar</button></div>`;
      return;
    }
    case 'sair':
      abrirModal(`<h3>Sair deste aparelho?</h3><p>Sem sua chave de acesso, não dá para voltar a esse apelido. Copie a chave antes de sair.</p>
        <div class="acts"><span></span><span class="row"><button class="btn ghost" type="button" data-do="fechar">Cancelar</button><button class="btn" type="button" data-do="sair-ok">Sair</button></span></div>`);
      return;
    case 'sair-ok':
      S.me = null; ls.del('pr_me'); S.ligas = []; S.rkLiga = ''; fecharModal(); S.ranking = null; render(); return carregarRanking();
    case 'admsair':
      S.admin = ''; try { sessionStorage.removeItem('pr_admin'); } catch {} return renderAdmin();
  }
});
$('#saveBtn').addEventListener('click', (e) => { const d = e.currentTarget.dataset.do; if (d === 'entrar') modalEntrar('novo'); else if (d === 'ranking') setTab('ranking'); else { clearTimeout(saveTimer); salvar(); } });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#modal').hidden) fecharModal(); });

document.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const f = ev.target;
  const btn = f.querySelector('button:not([type=button])');
  const setMsg = (sel, txt, ok) => { const m = f.querySelector(sel) || $(sel); if (m) { m.textContent = txt; m.className = 'msg ' + (ok ? 'ok' : 'err'); } };
  if (btn) btn.disabled = true;
  try {
    if (f.id === 'fApelido') {
      const me = await API.criar($('#apelidoIn').value);
      await aposEntrar(me);
    } else if (f.id === 'fChave') {
      const tok = $('#chaveIn').value.trim();
      const r = await API.entrarChave(tok);
      await aposEntrar({ id: r.id, apelido: r.apelido, token: tok });
    } else if (f.id === 'fLiga' || f.id === 'fEntrar') {
      if (!S.me) { if (btn) btn.disabled = false; return modalEntrar('novo'); }
      const l = f.id === 'fLiga' ? await API.criarLiga(S.me.token, $('#ligaNome').value) : await API.entrarLiga(S.me.token, $('#ligaCod').value);
      S.rkLiga = l.codigo; ls.set('pr_rk_liga', l.codigo);
      await carregarLigas(); S.ranking = null; renderRanking(); carregarRanking();
      setMsg('#ligaMsg', f.id === 'fLiga' ? 'Liga criada. Copie o convite e mande no grupo.' : `Você entrou em ${l.nome}.`, true);
    } else if (f.id === 'fAdmin') {
      const k = $('#admKey').value;
      if (await API.checarAdmin(k)) { S.admin = k; try { sessionStorage.setItem('pr_admin', k); } catch {} renderAdmin(); }
      else setMsg('#admMsg', ERROS.chave_invalida);
    } else if (f.classList.contains('fRes')) {
      const id = +f.dataset.id;
      const m = f.elements.m.value === '' ? null : +f.elements.m.value;
      const v = f.elements.v.value === '' ? null : +f.elements.v.value;
      const st = f.elements.st.value;
      if (st !== 'agendado' && (m == null || v == null)) throw new Error('Preencha os dois placares.');
      await API.resultado(S.admin, id, m, v, st);
      await carregarJogos();
      setMsg('.msg', 'Salvo.', true);
      renderCut();
    }
  } catch (e) {
    const txt = e.message === 'Preencha os dois placares.' ? e.message : msgErro(e);
    setMsg(f.id === 'fLiga' || f.id === 'fEntrar' ? '#ligaMsg' : f.id === 'fAdmin' ? '#admMsg' : f.classList.contains('fRes') ? '.msg' : '#mMsg', txt);
  } finally {
    if (btn && document.contains(btn)) btn.disabled = false;
  }
});

window.addEventListener('hashchange', () => { const h = location.hash.slice(1); setTab(['tabela', 'ranking', 'admin'].includes(h) ? h : 'palpites', false); });
window.addEventListener('online', salvar);
document.addEventListener('visibilitychange', () => { if (!document.hidden) atualizar(); });

/* ── Inicialização ───────────────────────────────────────────────────────── */
async function atualizar() {
  await carregarJogos();
  tick();
  if (S.tab === 'palpites') renderPalpites();
  else if (S.tab === 'tabela') renderTabela();
  else if (S.tab === 'ranking') carregarRanking();
  renderCut();
}

async function iniciar() {
  S.dirty = new Set(ls.get('pr_dirty', []));
  const ligaUrl = (params.get('liga') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  const h = location.hash.slice(1);
  setTab(['tabela', 'ranking', 'admin'].includes(h) ? h : 'palpites', false);
  tick();
  await carregarJogos();
  if (S.me) { await carregarLigas(); }
  if (ligaUrl && REMOTO) {
    ls.set('pr_liga_pendente', ligaUrl);
    history.replaceState(null, '', location.pathname + location.hash);
    if (S.me) { await entrarLigaPendente(); await carregarLigas(); setTab('ranking'); }
    else {
      let l = null; try { l = await API.verLiga(ligaUrl); } catch {}
      if (l) {
        abrirModal(`<h3>Convite: ${esc(l.nome)}</h3><p>${l.membros} ${l.membros === 1 ? 'pessoa já está' : 'pessoas já estão'} nessa liga. Escolha seu apelido para entrar e dar seus palpites.</p>
          <form id="fApelido"><input class="inp" id="apelidoIn" maxlength="20" autocomplete="nickname" placeholder="Ex.: Zé do Grêmio">
          <div class="msg err" id="mMsg"></div>
          <div class="acts"><button class="linkbtn" type="button" data-do="modal-chave">Já jogo em outro aparelho</button><span class="row"><button class="btn ghost" type="button" data-do="fechar">Depois</button><button class="btn">Entrar na liga</button></span></div></form>`);
      }
    }
  }
  render();
  if (S.me && S.dirty.size) salvar();
  setInterval(tick, 20000);
  setInterval(() => { if (!document.hidden && (algumTravado() || S.tab !== 'palpites')) atualizar(); }, 30000);
}

iniciar();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
})();
