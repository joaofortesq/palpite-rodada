(() => {
'use strict';

/* ── Dados da rodada ───────────────────────────────────────────────────────
   c = [cor base, cor do detalhe, segunda cor do detalhe], p = padrão da camisa. */
const TEAMS = {
  FLA: { n: 'Flamengo',      c: ['#c8102e', '#111111'], p: 'hoops' },
  PAL: { n: 'Palmeiras',     c: ['#0a6b3a', '#ffffff'], p: 'solid' },
  CRU: { n: 'Cruzeiro',      c: ['#1846b0', '#ffffff'], p: 'solid' },
  FLU: { n: 'Fluminense',    c: ['#7a0f2e', '#0b6b3f'], p: 'stripes' },
  CAP: { n: 'Athletico-PR',  c: ['#c8102e', '#111111'], p: 'stripes' },
  BAH: { n: 'Bahia',         c: ['#ffffff', '#1d5fbf', '#d0101e'], p: 'band', light: true },
  SAN: { n: 'Santos',        c: ['#ffffff', '#111111'], p: 'solid', light: true },
  CAM: { n: 'Atlético-MG',   c: ['#ffffff', '#111111'], p: 'stripes', light: true },
  RBB: { n: 'Bragantino',    c: ['#ffffff', '#d5001c'], p: 'band', light: true },
  VAS: { n: 'Vasco',         c: ['#161616', '#ffffff'], p: 'sash' },
  SAO: { n: 'São Paulo',     c: ['#ffffff', '#d0101e', '#111111'], p: 'band', light: true },
  CFC: { n: 'Coritiba',      c: ['#ffffff', '#0b6b48'], p: 'hoops', light: true },
  VIT: { n: 'Vitória',       c: ['#d0101e', '#111111'], p: 'hoops' },
  COR: { n: 'Corinthians',   c: ['#ffffff', '#111111'], p: 'solid', light: true },
  MIR: { n: 'Mirassol',      c: ['#f5c400', '#0a7a3b'], p: 'band' },
  BOT: { n: 'Botafogo',      c: ['#ffffff', '#111111'], p: 'stripes', light: true },
  INT: { n: 'Internacional', c: ['#d90f1b', '#ffffff'], p: 'solid' },
  GRE: { n: 'Grêmio',        c: ['#1a8ad4', '#111111'], p: 'stripes' },
  REM: { n: 'Remo',          c: ['#13285a', '#ffffff'], p: 'solid' },
  CHA: { n: 'Chapecoense',   c: ['#0a7a3b', '#ffffff'], p: 'solid' },
};

const TABELA = [ // [sigla, pontos, vitórias, saldo, gols pró] após a 37ª rodada (ESPN, 01/12/2026)
  ['FLA', 81, 24, 43, 76], ['PAL', 74, 21, 35, 64], ['CRU', 69, 21, 10, 60], ['FLU', 63, 18, 14, 57],
  ['CAP', 57, 16, 6, 56], ['BAH', 57, 15, 5, 52], ['SAN', 53, 14, 1, 54], ['CAM', 52, 14, 2, 45],
  ['RBB', 50, 14, 4, 46], ['VAS', 50, 14, -3, 49], ['SAO', 48, 13, 1, 43], ['CFC', 46, 12, -11, 43],
  ['VIT', 44, 12, -13, 44], ['COR', 44, 11, 0, 44], ['MIR', 44, 11, -7, 42], ['BOT', 43, 11, -12, 48],
  ['INT', 41, 10, -7, 42], ['GRE', 41, 10, -9, 41], ['REM', 32, 7, -22, 42], ['CHA', 24, 5, -37, 37],
];
const JA_CAIRAM = ['REM', 'CHA'];
// posições que nenhum resultado da última rodada muda (cada time soma de 0 a 3 pontos)
const DEFINIDOS = new Set(TABELA.filter(([, p]) => 1 + TABELA.filter((k) => k[1] > p + 3).length === 20 - TABELA.filter((j) => j[1] + 3 < p).length).map((t) => t[0]));
const posDefinidas = () => TABELA.map((t, i) => (DEFINIDOS.has(t[0]) ? i + 1 : null)).filter(Boolean);
const faixaDefinidas = () => { const ps = posDefinidas(); const alto = ps.filter((x) => x <= 10), baixo = ps.filter((x) => x > 10); const f = (a) => (a.length > 1 ? `${a[0]}º ao ${a[a.length - 1]}º` : `${a[0]}º`); return [alto.length ? f(alto) : '', baixo.length ? baixo.map((x) => x + 'º').join(' e ') : ''].filter(Boolean).join(', '); };

const INICIO = '2026-12-03T00:30:00Z'; // quarta 2/12, 21h30 de Brasília
const JOGOS_BASE = [
  { id: 1,  m: 'FLA', v: 'CHA', est: 'Maracanã',          stake: 'Festa do campeão no Maracanã' },
  { id: 2,  m: 'VAS', v: 'VIT', est: 'São Januário',      stake: 'Vitória, com 44, ainda olha para o Z4', hot: true },
  { id: 3,  m: 'SAN', v: 'BOT', est: 'Vila Belmiro',      stake: 'Botafogo, com 43, precisa vencer', hot: true },
  { id: 4,  m: 'PAL', v: 'CFC', est: 'Nubank Parque',     stake: 'Palmeiras já é vice' },
  { id: 5,  m: 'RBB', v: 'FLU', est: 'Cícero de Souza Marques',stake: '' },
  { id: 6,  m: 'CRU', v: 'INT', est: 'Mineirão',          stake: 'Inter começa a rodada no Z4', hot: true },
  { id: 7,  m: 'GRE', v: 'MIR', est: 'Arena do Grêmio',   stake: 'Confronto direto contra a queda', hot: true },
  { id: 8,  m: 'CAP', v: 'SAO', est: 'Arena da Baixada',  stake: '' },
  { id: 9,  m: 'BAH', v: 'CAM', est: 'Fonte Nova',        stake: '' },
  { id: 10, m: 'REM', v: 'COR', est: 'Mangueirão',        stake: 'Corinthians se salva com um empate', hot: true },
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
// ?agora=2026-12-03T01:10:00Z simula outro horário (para testar a tela depois do início)
const OFFSET = params.get('agora') && !isNaN(Date.parse(params.get('agora'))) ? Date.parse(params.get('agora')) - Date.now() : 0;
const now = () => Date.now() + OFFSET;
const nome = (s) => (TEAMS[s] ? TEAMS[s].n : s);

function pontos(pm, pv, rm, rv) {
  if (rm == null || rv == null || pm == null || pv == null) return 0;
  if (pm === rm && pv === rv) return 10;
  const s = Math.sign(pm - pv), r = Math.sign(rm - rv);
  if (s === r && pm - pv === rm - rv) return 7;
  if (s === r) return 5;
  return 0;
}

const SHIRT = 'M7.5 2.5 3 4.6.8 9.2 4 11l1.6-.8v12.3h12.8V10.2l1.6.8 3.2-1.8L21 4.6l-4.5-2.1c-.9 1.6-2.6 2.6-4.5 2.6S8.4 4.1 7.5 2.5z';
function kitInner(sig) {
  const t = TEAMS[sig];
  if (!t) return '';
  const [a, b, c] = t.c;
  let pat = '';
  if (t.p === 'stripes') pat = [5.6, 9.6, 13.6, 17.6].map((x) => `<rect x="${x}" width="2.2" height="24" fill="${b}"/>`).join('');
  else if (t.p === 'hoops') pat = [7.2, 11.6, 16, 20.4].map((y) => `<rect y="${y}" width="24" height="2.2" fill="${b}"/>`).join('');
  else if (t.p === 'sash') pat = `<path d="M3.5 4.5 7 3 22 21l-3.6 2z" fill="${b}"/>`;
  else if (t.p === 'band') pat = `<rect y="9.4" width="24" height="2.3" fill="${b}"/>` + (c ? `<rect y="11.7" width="24" height="2.3" fill="${c}"/>` : '');
  return `<g clip-path="url(#kitclip)"><rect width="24" height="24" fill="${a}"/>${pat}</g>` +
    `<path d="${SHIRT}" fill="none" stroke="currentColor" stroke-opacity="${t.light ? '.35' : '.18'}" stroke-width=".7"/>`;
}
const kit = (sig, size = 30) => `<svg class="kit" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${kitInner(sig)}</svg>`;

const CHEV_UP = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2.5 9 7 4.5 11.5 9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const CHEV_DN = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2.5 5 7 9.5 11.5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const ERROS = {
  apelido_em_uso: 'Esse apelido já está em uso. Tente outro.',
  apelido_invalido: 'Use de 2 a 20 letras, números ou espaços.',
  sessao_invalida: 'Chave não encontrada. Confira e tente de novo.',
  liga_inexistente: 'Não achamos uma liga com esse código.',
  nome_invalido: 'O nome da liga precisa ter de 2 a 40 caracteres.',
  chave_invalida: 'Chave de admin incorreta.',
  muitas_tentativas: 'Muitas tentativas seguidas. Espere alguns minutos.',
  limite_ligas: 'Você já criou ligas demais. Use uma das que existem.',
  modo_local: 'Ligas funcionam quando o app está ligado ao servidor.',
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
  const sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const rpc = async (fn, args) => { const { data, error } = await sb.rpc(fn, args); if (error) throw new Error(error.message); return data; };
  return {
    async jogos() {
      let { data, error } = await sb.from('jogos').select('id,mandante,visitante,estadio,inicio,gols_m,gols_v,status,manual,atualizado_em').order('id');
      if (error) ({ data, error } = await sb.from('jogos').select('id,mandante,visitante,estadio,inicio,gols_m,gols_v,status').order('id')); // antes da atualização 002
      if (error) throw new Error(error.message);
      return data.map((r) => ({ id: r.id, inicio: r.inicio, gm: r.gols_m, gv: r.gols_v, status: r.status, m: r.mandante, v: r.visitante, est: r.estadio, manual: r.manual, at: r.atualizado_em }));
    },
    criar: (apelido) => rpc('criar_jogador', { p_apelido: apelido }),
    entrarChave: async (token) => { const r = await rpc('entrar_com_chave', { p_token: token }); if (r && r.erro) throw new Error(r.erro); return r; },
    meus: (token) => rpc('meus_palpites', { p_token: token }),
    salvar: (token, arr) => rpc('salvar_palpites', { p_token: token, p_palpites: arr }),
    resumo: () => rpc('resumo_palpites', {}),
    ranking: (liga) => rpc('ranking', { p_liga: liga || null }),
    criarLiga: (token, n) => rpc('criar_liga', { p_token: token, p_nome: n }),
    entrarLiga: async (token, c) => { const r = await rpc('entrar_liga', { p_token: token, p_codigo: c }); if (r && r.erro) throw new Error(r.erro); return r; },
    verLiga: (c) => rpc('ver_liga', { p_codigo: c }),
    minhasLigas: (token) => rpc('minhas_ligas', { p_token: token }),
    checarAdmin: (k) => rpc('checar_admin', { p_chave: k }),
    statusPlacar: () => rpc('status_placar', {}),
    automatico: async (k, id) => { const r = await rpc('voltar_automatico', { p_chave: k, p_jogo: id }); if (r !== 'ok') throw new Error(r || 'erro'); },
    resultado: async (k, id, m, v, st) => { const r = await rpc('definir_resultado', { p_chave: k, p_jogo: id, p_m: m, p_v: v, p_status: st }); if (r !== 'ok') throw new Error(r || 'erro'); },
  };
})() : {
  async jogos() {
    const res = ls.get('pr_local_res', {});
    return JOGOS_BASE.map((j) => ({ ...j, inicio: INICIO, gm: res[j.id]?.[0] ?? null, gv: res[j.id]?.[1] ?? null, status: res[j.id]?.[2] || 'agendado' }));
  },
  async criar(apelido) {
    const a = String(apelido || '').trim().replace(/\s+/g, ' ');
    if (!/^[\p{L}\p{N} ._-]{2,20}$/u.test(a)) throw new Error('apelido_invalido');
    return { id: 'local', apelido: a, token: 'local' };
  },
  async entrarChave() { throw new Error('sessao_invalida'); },
  async meus() { return []; },
  async salvar(_t, arr) { return arr.length; },
  async resumo() { return []; },
  async ranking() {
    if (!S.me) return [];
    let p = 0, ex = 0, ac = 0, n = 0;
    S.jogos.forEach((j) => { const k = S.picks[j.id]; if (!k) return; n++; if (j.status === 'agendado') return; const x = pontos(k[0], k[1], j.gm, j.gv); p += x; if (x === 10) ex++; if (x >= 5) ac++; });
    const pp = pontosPosicao();
    return [{ jogador_id: S.me.id, apelido: S.me.apelido, pontos: p + pp.pts, exatos: ex, acertos: ac, palpites: n, pts_placar: p, pts_posicao: pp.pts, posicoes: pp.posicoes, caem: pp.caem }];
  },
  async criarLiga() { throw new Error('modo_local'); },
  async entrarLiga() { throw new Error('modo_local'); },
  async verLiga() { return null; },
  async minhasLigas() { return []; },
  async checarAdmin(k) { return k === 'local'; },
  async statusPlacar() { return null; },
  async automatico(_k, id) { const r = ls.get('pr_local_res', {}); delete r[id]; ls.set('pr_local_res', r); },
  async resultado(_k, id, m, v, st) { const r = ls.get('pr_local_res', {}); r[id] = [m, v, st]; ls.set('pr_local_res', r); },
};

/* ── Estado ──────────────────────────────────────────────────────────────── */
const limpaPicks = (o) => {
  const out = {};
  Object.entries(o || {}).forEach(([k, v]) => {
    if (JOGOS_BASE.some((j) => j.id === +k) && Array.isArray(v) && v.length === 2 && v.every((n) => Number.isInteger(n) && n >= 0 && n <= 20)) out[k] = v;
  });
  return out;
};
const S = {
  tab: 'palpites',
  jogos: JOGOS_BASE.map((j) => ({ ...j, inicio: INICIO, gm: null, gv: null, status: 'agendado' })),
  picks: limpaPicks(ls.get('pr_picks', {})),
  me: ls.get('pr_me', null),
  resumo: {},
  ranking: null,
  rkLiga: ls.get('pr_rk_liga', ''),
  ligas: [],
  modoTabela: 'meus',
  dirty: new Set(),
  saving: false,
  savedAt: null,
  saveErr: '',
  placar: null,
  admin: (() => { try { return sessionStorage.getItem('pr_admin') || ''; } catch { return ''; } })(),
};
const stakeOf = (id) => JOGOS_BASE.find((j) => j.id === id) || {};
const travado = (j) => j.status !== 'agendado' || now() >= Date.parse(j.inicio);
const algumTravado = () => S.jogos.some(travado);
const temResultado = () => S.jogos.some((j) => j.status !== 'agendado' && j.gm != null);
const nPicks = () => Object.keys(S.picks).length;

/* ── Simulação da tabela ─────────────────────────────────────────────────── */
function simular(fonte) {
  const rows = TABELA.map(([s, p, v, sg, gp], i) => ({ s, p, j: 37, v, sg, gp, o: i }));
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
    if (d > 0) { a.p += 3; a.v++; } else if (d < 0) { b.p += 3; b.v++; } else { a.p++; b.p++; }
    a.sg += d; b.sg -= d; a.gp += gm; b.gp += gv;
  });
  rows.sort((x, y) => (y.p - x.p) || (y.v - x.v) || (y.sg - x.sg) || (y.gp - x.gp) || (x.o - y.o));
  rows.forEach((r, i) => { r.pos = i + 1; r.mv = r.o - i; });
  return { rows, faltam };
}
const rodadaEncerrada = () => S.jogos.length === 10 && S.jogos.every((j) => j.status === 'encerrado' && j.gm != null);
function pontosPosicao() {
  if (!rodadaEncerrada() || nPicks() < 10) return { pts: 0, posicoes: 0, caem: 0, ok: false };
  const real = Object.fromEntries(simular('real').rows.map((r) => [r.s, r.pos]));
  let posicoes = 0, caem = 0;
  simular('meus').rows.forEach((r) => { if (real[r.s] === r.pos && !DEFINIDOS.has(r.s)) posicoes++; if (r.pos >= 17 && r.pos <= 18 && real[r.s] >= 17 && real[r.s] <= 18) caem++; });
  return { pts: posicoes * 2 + caem * 10, posicoes, caem, ok: true, real };
}
const fonteTopo = () => (temResultado() ? 'real' : nPicks() ? 'meus' : 'atual');

/* ── A linha do Z4 (gráfico do topo) ─────────────────────────────────────── */
let ladderRO = null;
function drawLadder() {
  const el = $('#ladder');
  const W = el.clientWidth, H = el.clientHeight;
  if (!W || !H) return;
  const fonte = fonteTopo();
  const { rows } = simular(fonte);
  const zona = rows.slice(12, 18);
  $('#ladderCap').textContent = fonte === 'real' ? (rodadaEncerrada() ? 'Tabela final' : 'Com os placares de agora') : fonte === 'meus' ? `Com seus palpites (${nPicks()} de 10)` : 'Antes da rodada';
  const lo = Math.min(...zona.map((r) => r.p)) - 1;
  const hi = Math.max(...zona.map((r) => r.p)) + 1;
  const L = 8, R = 8, axisY = H - 28;
  const x = (p) => L + ((p - lo) / (hi - lo)) * (W - L - R);
  const p16 = zona.find((r) => r.pos === 16).p, p17 = zona.find((r) => r.pos === 17).p;
  const empate = p16 === p17;
  const cutX = empate ? Math.max(40, x(p17) - 46) : (x(p16) + x(p17)) / 2;
  const grupos = {};
  zona.forEach((r) => { (grupos[r.p] = grupos[r.p] || []).push(r); });
  const rowH = Math.min(44, (axisY - 24) / Math.max(...Object.values(grupos).map((g) => g.length)));
  const ks = Math.min(28, rowH - 8);
  let svg = '';
  if (!empate) {
    svg += `<rect x="0" y="0" width="${cutX.toFixed(1)}" height="${axisY}" fill="#d92d27" fill-opacity=".16"/>`;
    svg += `<line x1="${cutX.toFixed(1)}" y1="0" x2="${cutX.toFixed(1)}" y2="${axisY}" stroke="#ff5b52" stroke-width="1.5" stroke-dasharray="4 4"/>`;
  }
  svg += `<text x="${empate ? 0 : 8}" y="16" font-size="13" font-weight="700" fill="#ff8f88">${empate ? 'Empate em pontos na linha do Z4: decide o desempate' : 'Zona de rebaixamento'}</text>`;
  svg += `<line x1="0" y1="${axisY}" x2="${W}" y2="${axisY}" stroke="rgba(255,255,255,.28)"/>`;
  for (let p = lo; p <= hi; p++) {
    const xx = x(p).toFixed(1);
    const show = W > 360 || (p - lo) % 2 === 0;
    svg += `<line x1="${xx}" y1="${axisY}" x2="${xx}" y2="${axisY + 5}" stroke="rgba(255,255,255,.35)"/>`;
    if (show) svg += `<text x="${xx}" y="${axisY + 21}" font-size="13" font-weight="600" fill="#a9aa9f" text-anchor="middle">${p}</text>`;
  }
  svg += `<text x="${W - R}" y="${axisY - 6}" font-size="12" fill="#a9aa9f" text-anchor="end">pontos</text>`;
  Object.entries(grupos).forEach(([p, g]) => {
    g.sort((a, b) => b.pos - a.pos);
    g.forEach((r, i) => {
      const cx = x(+p), cy = axisY - 8 - (i + 0.5) * rowH;
      const z = r.pos >= 17;
      svg += `<g style="color:#f4f2e9"><svg x="${(cx - ks / 2).toFixed(1)}" y="${(cy - ks / 2).toFixed(1)}" width="${ks}" height="${ks}" viewBox="0 0 24 24">${kitInner(r.s)}</svg></g>`;
      const right = cx < W - 70;
      if (z && empate) svg += `<rect x="${(right ? cx - ks / 2 - 5 : cx - ks / 2 - 44).toFixed(1)}" y="${(cy - ks / 2 - 3).toFixed(1)}" width="${ks + 52}" height="${ks + 6}" rx="5" fill="#d92d27" fill-opacity=".28"/>`;
      svg += `<text x="${(right ? cx + ks / 2 + 6 : cx - ks / 2 - 6).toFixed(1)}" y="${(cy + 5).toFixed(1)}" font-size="13" font-weight="700" fill="${z ? '#ff8f88' : '#f4f2e9'}" text-anchor="${right ? 'start' : 'end'}">${r.s}</text>`;
    });
  });
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${svg}</svg>`;
  const zonaTxt = zona.filter((r) => r.pos >= 17).map((r) => nome(r.s)).join(' e ');
  el.setAttribute('aria-label', `Perto da zona de rebaixamento. Hoje cairiam ${zonaTxt}.`);
}

/* ── Render: palpites ────────────────────────────────────────────────────── */
const hora = (iso) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' }).replace(':', 'h');

function dial(j, idx, k, flip) {
  const sig = idx === 0 ? j.m : j.v;
  const val = k ? k[idx] : null;
  return `<div class="dial">
    <button type="button" data-act="inc" data-j="${j.id}" data-s="${idx}" aria-label="Mais um gol do ${esc(nome(sig))}">${CHEV_UP}</button>
    <div class="tile num${val == null ? ' empty' : ''}${flip ? ' flip' : ''}" role="status" aria-label="${esc(nome(sig))}: ${val == null ? 'sem palpite' : val + ' gols'}"><span>${val == null ? '–' : val}</span></div>
    <button type="button" data-act="dec" data-j="${j.id}" data-s="${idx}" aria-label="Menos um gol do ${esc(nome(sig))}">${CHEV_DN}</button>
  </div>`;
}

function fxSide(j, k) {
  const st = stakeOf(j.id);
  const r = S.resumo[j.id];
  if (j.status !== 'agendado' && j.gm != null) {
    const p = k ? pontos(k[0], k[1], j.gm, j.gv) : null;
    const live = j.status === 'ao_vivo';
    return `<div class="res">
      <span class="res-line">${live ? '<span class="tagl"><span class="livedot"></span>AO VIVO</span>' : 'Final'} <b class="num">${j.gm}–${j.gv}</b></span>
      ${k ? `<span class="pts p${p}">+${p}<small>${live ? 'pts até agora' : 'pts'}</small></span>` : '<span class="pts p0">Sem palpite</span>'}
    </div>`;
  }
  let out = st.stake ? `<div class="stake${st.hot ? ' hot' : ''}">${esc(st.stake)}</div>` : '';
  if (r && r.total >= 3) {
    const pc = (x) => Math.round((x / r.total) * 100);
    out += `<div class="split" style="margin-top:${st.stake ? 10 : 0}px" title="${r.total} palpites">
      <div class="bar"><i style="width:${pc(r.mandante)}%"></i><i style="width:${pc(r.empate)}%"></i><i style="width:${pc(r.visitante)}%"></i></div>
      <div class="split-l"><span>${TEAMS[j.m] ? j.m : ''} ${pc(r.mandante)}%</span><span>Empate ${pc(r.empate)}%</span><span>${TEAMS[j.v] ? j.v : ''} ${pc(r.visitante)}%</span></div></div>`;
  }
  return out;
}

function fixture(j, flip = -1) {
  const k = S.picks[j.id];
  const lock = travado(j);
  return `<article class="fx${lock ? ' lock' : ''}" data-id="${j.id}">
    <div class="fx-meta"><b>${hora(j.inicio)}</b><span>${esc(j.est || '')}</span></div>
    <div class="team home"><span class="tn">${esc(nome(j.m))}</span>${kit(j.m, 34)}</div>
    <div class="score">${dial(j, 0, k, flip === 0)}<span class="sep" aria-hidden="true">×</span>${dial(j, 1, k, flip === 1)}</div>
    <div class="team away">${kit(j.v, 34)}<span class="tn">${esc(nome(j.v))}</span></div>
    <div class="fx-side">${fxSide(j, k)}</div>
  </article>`;
}

function minhaTabela() {
  const n = nPicks();
  const { rows } = simular('meus');
  const fim = pontosPosicao();
  const real = fim.ok ? fim.real : null;
  const caem = rows.filter((r) => r.pos >= 17 && r.pos <= 18).map((r) => esc(nome(r.s))).join(' e ');
  const linha = (r) => {
    const def = DEFINIDOS.has(r.s);
    const hit = real && real[r.s] === r.pos && !def;
    const mv = n === 0 || r.mv === 0 ? '<span></span>' : r.mv > 0 ? `<span class="mv up">▲${r.mv}</span>` : `<span class="mv dn">▼${-r.mv}</span>`;
    return `<li class="${r.pos >= 17 ? 'z' : ''}${def ? ' def' : ''}">
      <span class="mp num">${r.pos}</span>${kit(r.s, 22)}<span class="mn">${esc(nome(r.s))}</span>
      ${def ? '<span class="lock" title="Posição já definida, não vale ponto">definido</span>' : hit ? '<span class="hit" title="Acertou">✓</span>' : real ? `<span class="miss" title="Terminou em ${real[r.s]}º">${real[r.s]}º</span>` : mv}
      <span class="mpts num">${r.p}</span></li>`;
  };
  return `<div class="minha-head">
      <div><h3 id="minhaT">Sua tabela final</h3>
      <p>${n === 0 ? 'Marque os placares e veja aqui como o campeonato termina.' : fim.ok ? `Você acertou ${fim.posicoes} ${fim.posicoes === 1 ? 'posição' : 'posições'} e ${fim.caem} de 2 rebaixados: <b>+${fim.pts} pts</b>.` : `${n < 10 ? `Com ${n} de 10 placares, c` : 'C'}aem <b class="r">${caem}</b>.${n < 10 ? ' Jogos sem palpite contam como não disputados.' : ''}`}</p></div>
      <button class="btn${n ? ' y' : ''}" type="button" data-do="card" ${n ? '' : 'disabled'}>Postar minha tabela</button>
    </div>
    <ol class="mini">${rows.map(linha).join('')}</ol>
    <p class="note" style="margin-top:12px">Posições ${faixaDefinidas()} já estão definidas e não valem ponto.</p>`;
}

function renderPalpites() {
  const fechado = algumTravado();
  const pts = S.jogos.reduce((a, j) => { const k = S.picks[j.id]; return a + (k && j.status !== 'agendado' ? pontos(k[0], k[1], j.gm, j.gv) : 0); }, 0);
  $('#v-palpites').innerHTML = `
    <div class="head">
      <h2>${fechado ? 'Seus palpites' : 'Seus placares'}</h2>
      <p>${temResultado() ? `Você soma <b class="num">${pts + pontosPosicao().pts} pontos</b> na rodada${pontosPosicao().pts ? `, ${pontosPosicao().pts} deles pela tabela` : ''}.` : fechado ? 'Os palpites fecharam às 21h30.' : 'Use as setas para marcar os gols de cada time. Tudo é salvo sozinho.'}${fechado && S.placar && S.placar.ultimo_ok && !rodadaEncerrada() ? `<br><span class="auto">Placar automático, conferido às ${new Date(S.placar.ultimo_ok).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>` : ''}</p>
    </div>
    <div class="sheet">${S.jogos.map((j) => fixture(j)).join('')}</div>
    <section class="minha" id="minha" aria-labelledby="minhaT">${minhaTabela()}</section>
    <h3 class="how-t">Como pontua</h3>
    <div class="how" aria-label="Pontos por jogo">
      <div><span class="big y">10</span><p>Placar exato</p></div>
      <div><span class="big">7</span><p>Vencedor ou empate, com o saldo certo. Ex.: palpite 2×0, deu 3×1</p></div>
      <div><span class="big">5</span><p>Só o vencedor ou o empate</p></div>
      <div><span class="big">0</span><p>Errou o resultado</p></div>
    </div>
    <div class="how how2" aria-label="Pontos pela tabela final">
      <div><span class="big">+2</span><p>Por time na posição exata da tabela final que seus placares formam. Não valem as posições já definidas (${faixaDefinidas()})</p></div>
      <div><span class="big y">+10</span><p>Por time que você mandou para o 17º ou 18º lugar e caiu mesmo</p></div>
      <div class="wide"><p>Os pontos de tabela valem para quem palpitar nos 10 jogos e entram quando a rodada termina. Empate no ranking: mais placares exatos.</p></div>
    </div>
    ${REMOTO ? '' : '<p class="note">Modo local: os palpites ficam só neste aparelho e o ranking mostra só você.</p>'}`;
}

function renderDock() {
  const n = nPicks();
  $('#segs').innerHTML = S.jogos.map((j) => `<i class="${S.picks[j.id] ? 'on' : ''}"></i>`).join('');
  $('#dockCount').textContent = `${n} de 10`;
  $('#navCount').textContent = `${n}/10`;
  const btn = $('#dockBtn');
  const fechado = algumTravado();
  let st;
  if (S.saveErr) st = S.saveErr;
  else if (S.saving) st = 'salvando…';
  else if (!S.me) st = fechado ? 'palpites fechados' : 'só neste aparelho';
  else if (S.dirty.size) st = 'salvando em instantes';
  else if (S.savedAt) st = `salvos às ${new Date(S.savedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
  else st = n ? 'salvos no ranking' : 'nenhum palpite ainda';
  $('#dockStatus').textContent = st;
  btn.className = 'btn';
  if (!S.me && !fechado) { btn.textContent = 'Entrar no ranking'; btn.classList.add('y'); btn.dataset.do = 'entrar'; btn.disabled = false; }
  else if (S.tab !== 'ranking') { btn.textContent = 'Ver ranking'; btn.dataset.do = 'ranking'; btn.disabled = false; }
  else { btn.textContent = 'Ver palpites'; btn.dataset.do = 'palpites'; btn.disabled = false; }
  $('#dock').hidden = S.tab === 'admin';
}

/* ── Render: tabela ──────────────────────────────────────────────────────── */
function renderTabela() {
  const real = temResultado();
  if (S.modoTabela === 'real' && !real) S.modoTabela = 'meus';
  if (rodadaEncerrada() && !S.modoEscolhido) S.modoTabela = 'real';
  const { rows, faltam } = simular(S.modoTabela);
  const caem = rows.filter((r) => r.pos >= 17 && !JA_CAIRAM.includes(r.s)).map((r) => `<span class="r">${esc(nome(r.s))}</span>`).join(' e ');
  let finding;
  if (S.modoTabela === 'atual') finding = `Antes da rodada, cairiam ${caem}.`;
  else if (S.modoTabela === 'meus' && faltam === 10) finding = 'Dê seus palpites e veja aqui como o campeonato termina.';
  else if (faltam > 0) finding = `${S.modoTabela === 'meus' ? 'Com seus palpites até agora' : 'Com os placares de agora'}, caem ${caem}.`;
  else finding = `${S.modoTabela === 'meus' ? 'Pelos seus palpites' : 'Fim de campeonato'}: caem ${caem}.`;
  const sub = S.modoTabela === 'atual' ? 'Classificação após a 37ª rodada.' : faltam > 0 ? `Faltam ${faltam} ${faltam === 1 ? 'jogo' : 'jogos'} para fechar a conta.` : 'Remo e Chapecoense já estavam rebaixados.';
  const b = (k, t) => `<button type="button" data-modo="${k}" aria-pressed="${S.modoTabela === k}">${t}</button>`;
  const pp = pontosPosicao();
  const meusPos = pp.ok ? Object.fromEntries(simular('meus').rows.map((r) => [r.s, r.pos])) : null;
  const bloco = pp.ok
    ? `<div class="score-pos"><span class="big y">+${pp.pts}</span><p>Você acertou a posição de ${pp.posicoes} ${pp.posicoes === 1 ? 'time' : 'times'} e ${pp.caem} de 2 rebaixados.</p></div>`
    : `<p class="note" style="margin:0">Cada time na posição exata vale 2 pontos, menos as posições já definidas (${faixaDefinidas()}). Acertar quem cai vale 10 por time.${nPicks() < 10 ? ' Palpite nos 10 jogos para concorrer.' : ''}</p>`;
  $('#v-tabela').innerHTML = `
    <div class="head"><h2>Como termina</h2></div>
    <div class="two">
      <div class="scroll"><table>
        <thead><tr><th>#</th><th class="l">Time</th><th>P</th><th>J</th><th class="hide-s">V</th><th class="hide-s">SG</th><th><span class="mv"></span></th></tr></thead>
        <tbody>${rows.map((r) => {
          const mv = S.modoTabela === 'atual' || r.mv === 0 ? '<span class="mv"></span>' : r.mv > 0 ? `<span class="mv up">▲${r.mv}</span>` : `<span class="mv dn">▼${-r.mv}</span>`;
          return `<tr class="${r.pos >= 17 ? 'z' : ''}${r.pos === 17 ? ' z1' : ''}${r.pos <= 3 ? ' top' : ''}">
            <td class="pos num">${r.pos}</td>
            <td class="l"><span class="tt">${kit(r.s, 24)}${esc(nome(r.s))}${r.pos === 1 && r.s === 'FLA' ? '<span class="badge c">Campeão</span>' : ''}${JA_CAIRAM.includes(r.s) ? '<span class="badge b">Rebaixado</span>' : ''}</span></td>
            <td class="p num">${r.p}</td><td class="num">${r.j}</td>
            <td class="num hide-s">${r.v ?? '–'}</td><td class="num hide-s">${r.sg == null ? '–' : (r.sg > 0 ? '+' : '') + r.sg}</td>
            <td>${DEFINIDOS.has(r.s) ? '<span class="lock">definido</span>' : pp.ok && S.modoTabela === 'real' && meusPos[r.s] === r.pos ? '<span class="hit" title="Você acertou esta posição">✓</span>' : mv}</td></tr>`;
        }).join('')}</tbody>
      </table></div>
      <aside class="aside">
        <div class="seg" role="group" aria-label="Fonte da tabela">${b('meus', 'Meus palpites')}${real ? b('real', rodadaEncerrada() ? 'Resultado' : 'Ao vivo') : ''}${b('atual', 'Antes')}</div>
        <p class="finding">${finding}</p>
        <p class="note" style="margin:0">${sub}</p>
        ${bloco}
        <div class="legend">
          <span><i style="background:var(--red-tint);box-shadow:inset 3px 0 0 var(--red)"></i>Zona de rebaixamento, 4 times</span>
          <span><i style="background:var(--yellow)"></i>Flamengo já é campeão</span>
          ${pp.ok ? '<span><span class="hit">✓</span>Posição que você acertou</span>' : ''}
          <span>Desempate: vitórias, saldo de gols e gols marcados.</span>
        </div>
      </aside>
    </div>`;
}

/* ── Render: ranking ─────────────────────────────────────────────────────── */
function renderRanking() {
  const liga = S.ligas.find((l) => l.codigo === S.rkLiga);
  const segs = [`<button type="button" data-liga="" aria-pressed="${!S.rkLiga}">Geral</button>`]
    .concat(S.ligas.map((l) => `<button type="button" data-liga="${esc(l.codigo)}" aria-pressed="${S.rkLiga === l.codigo}">${esc(l.nome)}</button>`)).join('');
  let corpo;
  if (S.ranking == null) corpo = '<div class="empty"><p>Carregando…</p></div>';
  else if (!S.ranking.length) corpo = `<div class="empty"><b>${liga ? 'Liga criada' : 'O ranking começa às 21h30'}</b><p>${S.me ? (liga ? 'Copie o convite abaixo e mande no grupo.' : 'Os pontos aparecem aqui conforme os placares entram.') : 'Escolha um apelido para entrar no ranking.'}</p></div>`;
  else {
    let pos = 0, ant = null;
    corpo = `<ol class="lb">${S.ranking.map((r, i) => {
      const ch = `${r.pontos}-${r.exatos}-${r.acertos}`; if (ch !== ant) pos = i + 1; ant = ch;
      const eu = S.me && r.jogador_id === S.me.id;
      return `<li class="${eu ? 'me' : ''}${pos <= 3 ? ' podium' : ''}">
        <span class="rk num">${pos}</span>
        <span class="nm">${esc(r.apelido)}${eu ? ' <span class="sub" style="display:inline">· você</span>' : ''}<span class="sub">${r.exatos} ${r.exatos === 1 ? 'placar exato' : 'placares exatos'} · ${r.acertos} ${r.acertos === 1 ? 'acerto' : 'acertos'}${r.pts_posicao ? ` · ${r.pts_posicao} pts de tabela` : ''}</span></span>
        <span class="sc num">${r.pontos}<small>pts</small></span></li>`;
    }).join('')}</ol>`;
  }
  const link = (c) => `${location.origin}${location.pathname}?liga=${encodeURIComponent(c)}`;
  const conta = S.me ? `
    <div class="box">
      <h3>${esc(S.me.apelido)}</h3>
      <p>Para jogar em outro aparelho, use sua chave de acesso. Ela funciona como uma senha: não mande para ninguém.</p>
      <div class="inline" style="justify-content:space-between;align-items:center"><button class="btn q" type="button" data-do="chave">Mostrar chave</button><button class="link" type="button" data-do="sair">Sair deste aparelho</button></div>
      <div id="chaveBox"></div>
    </div>` : `
    <div class="box">
      <h3>Entre no ranking</h3>
      <p>Só um apelido. Sem e‑mail e sem senha.</p>
      <button class="btn y" type="button" data-do="entrar">Escolher apelido</button>
    </div>`;
  $('#v-ranking').innerHTML = `
    <div class="head"><h2>${liga ? esc(liga.nome) : 'Ranking'}</h2>${S.ligas.length ? `<div class="seg" role="group" aria-label="Liga">${segs}</div>` : ''}</div>
    <div class="two">
      <div>
        ${corpo}
        ${liga ? `<div class="invite"><div><div class="lbl">Código da liga</div><code>${esc(liga.codigo)}</code></div><button class="btn" type="button" data-copy="${esc(link(liga.codigo))}">Copiar convite</button></div>` : ''}
        <p class="note">Os pontos entram assim que cada placar é lançado, inclusive durante o jogo.</p>
      </div>
      <aside class="aside" style="top:76px">
        ${conta}
        <div class="box">
          <h3>Liga com os amigos</h3>
          <p>Crie uma liga, mande o convite no grupo e acompanhe só quem importa.</p>
          <form id="fLiga" class="stack"><input class="inp" id="ligaNome" maxlength="40" placeholder="Nome, ex.: Pelada de quinta" autocomplete="off"><button class="btn" type="submit">Criar liga</button></form>
          <form id="fEntrar" class="inline" style="margin-top:14px"><input class="inp code" id="ligaCod" maxlength="6" placeholder="CÓDIGO" autocomplete="off" aria-label="Código da liga"><button class="btn q" type="submit">Entrar</button></form>
          <p class="msg" id="ligaMsg"></p>
        </div>
      </aside>
    </div>`;
}

/* ── Render: admin (#admin) ──────────────────────────────────────────────── */
function renderAdmin() {
  const el = $('#v-admin');
  if (!S.admin) {
    el.innerHTML = `<div class="head"><h2>Placares</h2></div>
      <form id="fAdmin" class="box" style="max-width:460px;margin-top:18px"><h3>Chave de admin</h3><p>Só quem organiza o jogo lança os placares.</p>
      <div class="inline"><input class="inp" id="admKey" type="password" autocomplete="current-password" aria-label="Chave de admin"><button class="btn">Entrar</button></div><p class="msg" id="admMsg"></p></form>`;
    return;
  }
  const sp = S.placar;
  el.innerHTML = `<div class="head"><h2>Placares</h2><button class="link" type="button" data-do="admsair">Sair do admin</button></div>
    <p class="note">Os placares entram sozinhos pela ESPN, conferidos a cada minuto durante a rodada${sp && sp.ultimo_ok ? `. Última leitura às ${new Date(sp.ultimo_ok).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : ''}${sp && sp.erro ? '. A última leitura falhou; ela tenta de novo sozinha' : ''}. Salvar um placar aqui trava aquele jogo no modo manual.</p>
    <div class="adm" style="margin-top:18px">${S.jogos.map((j) => `
      <form class="fRes" data-id="${j.id}">
        <div class="tt">${kit(j.m, 24)} ${esc(nome(j.m))} × ${esc(nome(j.v))} ${kit(j.v, 24)} <span class="small">${j.manual ? 'manual' : 'automático'}</span></div>
        <div class="inputs">
          <input class="inp num" name="m" type="number" min="0" max="30" inputmode="numeric" value="${j.gm ?? ''}" aria-label="Gols ${esc(nome(j.m))}">
          <span>×</span>
          <input class="inp num" name="v" type="number" min="0" max="30" inputmode="numeric" value="${j.gv ?? ''}" aria-label="Gols ${esc(nome(j.v))}">
          <select class="inp" name="st" aria-label="Situação">${[['agendado', 'Agendado'], ['ao_vivo', 'Ao vivo'], ['encerrado', 'Encerrado']].map(([v, t]) => `<option value="${v}"${j.status === v ? ' selected' : ''}>${t}</option>`).join('')}</select>
          <button class="btn">Salvar</button>
          ${j.manual ? `<button class="btn q" type="button" data-auto="${j.id}">Voltar ao automático</button>` : ''}
        </div>
        <p class="msg" style="grid-column:1/-1;margin:0"></p>
      </form>`).join('')}</div>`;
}

/* ── Navegação e render geral ────────────────────────────────────────────── */
function setTab(t, push = true) {
  S.tab = t;
  ['palpites', 'tabela', 'ranking', 'admin'].forEach((k) => { $('#v-' + k).hidden = k !== t; const b = $('#t-' + k); if (b) b.setAttribute('aria-selected', String(k === t)); });
  if (push) { const h = t === 'palpites' ? '' : '#' + t; history.replaceState(null, '', location.pathname + location.search + h); }
  render();
  if (t === 'ranking') carregarRanking();
}
function render() {
  if (S.tab === 'palpites') renderPalpites();
  if (S.tab === 'tabela') renderTabela();
  if (S.tab === 'ranking') renderRanking();
  if (S.tab === 'admin') renderAdmin();
  renderDock();
  drawLadder();
  tick();
  const who = $('#who');
  who.hidden = !S.me;
  if (S.me) who.innerHTML = `<span class="avatar" aria-hidden="true">${esc(S.me.apelido.trim().charAt(0).toUpperCase())}</span><b>${esc(S.me.apelido)}</b>`;
}

/* ── Relógio ─────────────────────────────────────────────────────────────── */
function tick() {
  const ini = Math.min(...S.jogos.map((j) => Date.parse(j.inicio)));
  const ms = ini - now();
  const box = $('#countdown'), lbl = $('#cdLabel'), dg = $('#cdDigits');
  const fim = S.jogos.every((j) => j.status === 'encerrado');
  box.classList.toggle('live', ms <= 0);
  if (fim) { lbl.textContent = 'Rodada encerrada. Confira o ranking.'; dg.innerHTML = ''; return; }
  if (ms <= 0) { lbl.innerHTML = '<span class="livedot"></span>Bola rolando. Palpites fechados.'; dg.innerHTML = ''; return; }
  const d = Math.floor(ms / 864e5), h = Math.floor((ms % 864e5) / 36e5), m = Math.floor((ms % 36e5) / 6e4);
  const flaps = (n) => String(n).padStart(2, '0').split('').map((c) => `<span class="f num">${c}</span>`).join('');
  lbl.textContent = 'Palpites fecham em';
  dg.innerHTML = (d ? flaps(d) + '<span class="u">d</span>' : '') + flaps(h) + '<span class="u">h</span>' + flaps(m) + '<span class="u">min</span>';
}

/* ── Ações ───────────────────────────────────────────────────────────────── */
let saveTimer = null;
function mudarPlacar(id, lado, delta) {
  const j = S.jogos.find((x) => x.id === id);
  if (!j || travado(j)) return;
  const tinha = !!S.picks[id];
  const k = tinha ? [...S.picks[id]] : [0, 0];
  if (tinha || delta > 0) k[lado] = Math.max(0, Math.min(20, k[lado] + delta));
  if (tinha && k[0] === S.picks[id][0] && k[1] === S.picks[id][1]) return;
  S.picks[id] = k;
  ls.set('pr_picks', S.picks);
  S.dirty.add(id); ls.set('pr_dirty', [...S.dirty]);
  S.saveErr = '';
  const card = document.querySelector(`.fx[data-id="${id}"]`);
  if (card) {
    const foco = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.act : null;
    card.outerHTML = fixture(j, lado);
    if (foco) { const b = document.querySelector(`.fx[data-id="${id}"] button[data-act="${foco}"][data-s="${lado}"]`); if (b) b.focus({ preventScroll: true }); }
  }
  renderDock();
  drawLadder();
  const mt = $('#minha'); if (mt) mt.innerHTML = minhaTabela();
  if (S.me) { clearTimeout(saveTimer); saveTimer = setTimeout(salvar, 800); }
}

async function salvar() {
  if (!S.me || !S.dirty.size || S.saving) return;
  const ids = [...S.dirty].filter((id) => S.picks[id]);
  S.saving = true; renderDock();
  try {
    await API.salvar(S.me.token, ids.map((id) => ({ jogo: +id, m: S.picks[id][0], v: S.picks[id][1] })));
    ids.forEach((id) => S.dirty.delete(id));
    S.savedAt = Date.now();
    ls.set('pr_dirty', [...S.dirty]);
  } catch (e) {
    const inval = msgErro(e) === ERROS.sessao_invalida;
    S.saveErr = inval ? 'sessão inválida, entre de novo' : 'sem conexão, tentando de novo';
    if (!inval) setTimeout(salvar, 8000);
  } finally {
    S.saving = false; renderDock();
  }
}

let ultimoFoco = null;
function abrirModal(html) {
  ultimoFoco = document.activeElement;
  const m = $('#modal');
  m.innerHTML = `<div class="dialog" role="dialog" aria-modal="true" aria-labelledby="dlgT">${html}</div>`;
  m.hidden = false;
  const i = m.querySelector('input') || m.querySelector('button');
  if (i) setTimeout(() => i.focus(), 30);
}
function fecharModal() { $('#modal').hidden = true; $('#modal').innerHTML = ''; if (ultimoFoco && ultimoFoco.focus) ultimoFoco.focus({ preventScroll: true }); }

function modalApelido(titulo = 'Como você quer aparecer?', texto = 'O apelido aparece no ranking para todo mundo. Sem e‑mail e sem senha.', cta = 'Entrar') {
  abrirModal(`<h3 id="dlgT">${esc(titulo)}</h3><p>${esc(texto)}</p>
    <form id="fApelido"><input class="inp" id="apelidoIn" maxlength="20" autocomplete="nickname" placeholder="Ex.: Zé do Grêmio" aria-label="Apelido">
    <p class="msg err" id="mMsg"></p>
    <div class="acts"><button class="link" type="button" data-do="modal-chave">Já jogo em outro aparelho</button><span class="inline"><button class="btn q" type="button" data-do="fechar">Agora não</button><button class="btn">${esc(cta)}</button></span></div></form>`);
}
function modalChave() {
  abrirModal(`<h3 id="dlgT">Entrar com chave</h3><p>No outro aparelho, abra Ranking e toque em “Mostrar chave”.</p>
    <form id="fChave"><input class="inp" id="chaveIn" autocomplete="off" spellcheck="false" placeholder="Cole sua chave" aria-label="Chave de acesso">
    <p class="msg err" id="mMsg"></p>
    <div class="acts"><button class="link" type="button" data-do="modal-novo">Criar apelido novo</button><span class="inline"><button class="btn q" type="button" data-do="fechar">Cancelar</button><button class="btn">Entrar</button></span></div></form>`);
}

async function aposEntrar(me) {
  S.me = me; ls.set('pr_me', me);
  try {
    const srv = await API.meus(me.token);
    (srv || []).forEach((p) => { if (!S.picks[p.jogo_id]) S.picks[p.jogo_id] = [p.gols_m, p.gols_v]; });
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
  try { S.ligas = (await API.minhasLigas(S.me.token)) || []; } catch { S.ligas = []; }
  if (S.rkLiga && !S.ligas.some((l) => l.codigo === S.rkLiga)) S.rkLiga = '';
}
async function carregarRanking() {
  try { S.ranking = (await API.ranking(S.rkLiga || null)) || []; } catch { if (S.ranking == null) S.ranking = []; }
  if (S.tab === 'ranking') renderRanking();
}
async function carregarJogos() {
  try { const js = await API.jogos(); if (js && js.length) S.jogos = js; } catch {}
  try { const r = await API.resumo(); S.resumo = Object.fromEntries((r || []).map((x) => [x.jogo_id, x])); } catch {}
  if (algumTravado()) { try { S.placar = await API.statusPlacar(); } catch {} }
}

function copiar(texto, btn) {
  const ok = () => { const t = btn.textContent; btn.textContent = 'Copiado'; setTimeout(() => { btn.textContent = t; }, 1600); };
  const falha = () => { const box = btn.closest('.invite, .box'); if (box && !box.querySelector('.key.fallback')) box.insertAdjacentHTML('beforeend', `<div class="key fallback">${esc(texto)}</div>`); };
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(texto).then(ok, falha);
  else falha();
}

/* ── Card para postar (imagem 1080×1350) ─────────────────────────────────── */
const SITE = 'palpite-rodada.vercel.app';
function kitImg(sig) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="96" height="96" style="color:#121310"><defs><clipPath id="kitclip"><path d="${SHIRT}"/></clipPath></defs>${kitInner(sig)}</svg>`;
  return new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
}
async function gerarCard() {
  try { await Promise.all([document.fonts.load('850 60px Archivo'), document.fonts.load('600 26px Archivo')]); } catch {}
  const W = 1080, H = 1350;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const x = cv.getContext('2d');
  const cond = 'fontStretch' in x;
  const font = (w, px, c) => { x.font = `${w} ${px}px Archivo, Arial, sans-serif`; if (cond) x.fontStretch = c ? 'extra-condensed' : 'normal'; };
  const kits = {}; await Promise.all(Object.keys(TEAMS).map(async (k) => { kits[k] = await kitImg(k); }));
  const { rows } = simular('meus');
  const fim = pontosPosicao();
  const quem = S.me ? S.me.apelido : '';
  // faixa preta
  x.fillStyle = '#121310'; x.fillRect(0, 0, W, 250);
  x.fillStyle = '#ffd60a'; x.fillRect(60, 58, 16, 16);
  font(700, 24, false); x.fillStyle = '#f4f2e9'; x.textBaseline = 'alphabetic';
  x.fillText('PALPITE DA RODADA', 88, 75);
  font(850, 96, true); x.fillText('MINHA TABELA FINAL', 60, 172, W - 120);
  font(500, 28, false); x.fillStyle = '#a9aa9f';
  x.fillText(`Brasileirão 2026, última rodada${quem ? ` · palpite de ${quem}` : ''}`, 60, 218, W - 120);
  // papel
  x.fillStyle = '#ffffff'; x.fillRect(0, 250, W, 1010);
  // tabela
  const top = 290, rh = 47, L = 60, R = 640;
  rows.forEach((r, i) => {
    const y = top + i * rh;
    const def = DEFINIDOS.has(r.s);
    if (r.pos >= 17) { x.fillStyle = '#fdf0ef'; x.fillRect(L - 12, y - 4, R - L + 24, rh); x.fillStyle = '#d92d27'; x.fillRect(L - 12, y - 4, 4, rh); }
    if (r.pos === 17) { x.fillStyle = '#d92d27'; x.fillRect(L - 12, y - 5, R - L + 24, 3); }
    const ink = def ? '#9a9b93' : '#121310';
    font(800, 30, true); x.fillStyle = r.pos >= 17 ? '#d92d27' : ink; x.textAlign = 'right'; x.fillText(String(r.pos), L + 30, y + 30);
    if (kits[r.s]) x.drawImage(kits[r.s], L + 44, y + 4, 32, 32);
    font(600, 25, false); x.fillStyle = ink; x.textAlign = 'left'; x.fillText(nome(r.s), L + 90, y + 29, 330);
    if (fim.ok && !def) {
      const hit = fim.real[r.s] === r.pos;
      font(700, 20, false); x.fillStyle = hit ? '#11804a' : '#9a9b93'; x.textAlign = 'right';
      x.fillText(hit ? '✓ acertou' : `foi ${fim.real[r.s]}º`, R - 70, y + 28);
    } else if (def) { font(500, 18, false); x.fillStyle = '#9a9b93'; x.textAlign = 'right'; x.fillText('definido', R - 70, y + 28); }
    font(800, 30, true); x.fillStyle = ink; x.textAlign = 'right'; x.fillText(String(r.p), R, y + 30);
    x.textAlign = 'left';
  });
  // placares
  const CX = 700;
  font(800, 34, true); x.fillStyle = '#121310'; x.fillText('MEUS PLACARES', CX, 318);
  x.fillStyle = '#121310'; x.fillRect(CX, 334, 320, 3);
  S.jogos.forEach((j, i) => {
    const y = 356 + i * 88; const k = S.picks[j.id];
    if (kits[j.m]) x.drawImage(kits[j.m], CX, y + 14, 38, 38);
    if (kits[j.v]) x.drawImage(kits[j.v], CX + 282, y + 14, 38, 38);
    font(700, 20, false); x.fillStyle = '#62645c'; x.textAlign = 'center';
    x.fillText(j.m, CX + 19, y + 74); x.fillText(j.v, CX + 301, y + 74);
    [0, 1].forEach((l) => {
      const tx = CX + 90 + l * 82;
      x.fillStyle = k ? '#171814' : '#f5f5f1'; x.beginPath(); x.roundRect ? x.roundRect(tx, y + 6, 58, 62, 7) : x.rect(tx, y + 6, 58, 62); x.fill();
      x.fillStyle = 'rgba(255,255,255,.07)'; if (k) x.fillRect(tx, y + 6, 58, 31);
      font(850, 46, true); x.fillStyle = k ? '#f4f2e9' : '#8d8f86'; x.fillText(k ? String(k[l]) : '–', tx + 29, y + 54);
    });
    font(500, 24, false); x.fillStyle = '#8d8f86'; x.fillText('×', CX + 160, y + 45);
    if (fim.ok && k) { const pt = pontos(k[0], k[1], j.gm, j.gv); font(700, 18, false); x.fillStyle = pt === 10 ? '#8a6d00' : '#62645c'; x.fillText(`deu ${j.gm}–${j.gv} · +${pt}`, CX + 160, y + 86); }
    x.textAlign = 'left';
  });
  // rodapé
  x.fillStyle = '#121310'; x.fillRect(0, 1260, W, 90);
  font(700, 28, false); x.fillStyle = '#ffd60a'; x.fillText(fim.ok ? `+${fim.pts} pts de tabela` : 'Faça a sua tabela:', 60, 1315);
  x.fillStyle = '#f4f2e9'; x.textAlign = 'right'; x.fillText(SITE, W - 60, 1315); x.textAlign = 'left';
  return new Promise((ok) => cv.toBlob((b) => ok(b), 'image/png'));
}
let cardUrl = null;
async function postarTabela(btn) {
  abrirModal(`<h3 id="dlgT">Sua tabela</h3><p>Gerando a imagem…</p>`);
  let blob = null;
  try { blob = await gerarCard(); } catch {}
  if (!blob) { $('#modal .dialog p').textContent = 'Não foi possível gerar a imagem neste navegador.'; return; }
  if (cardUrl) URL.revokeObjectURL(cardUrl);
  cardUrl = URL.createObjectURL(blob);
  const file = new File([blob], 'minha-tabela-brasileirao.png', { type: 'image/png' });
  const podeCompartilhar = !!(navigator.canShare && navigator.canShare({ files: [file] }));
  const texto = `Minha tabela final do Brasileirão. Faça a sua: https://${SITE}`;
  abrirModal(`<h3 id="dlgT">Poste sua tabela</h3><p>No fim da rodada, compare com a tabela real.</p>
    <img class="card-prev" src="${cardUrl}" alt="Sua tabela final e seus placares">
    <div class="acts"><button class="link" type="button" data-do="fechar">Fechar</button><span class="inline">
      <a class="btn q" href="${cardUrl}" download="minha-tabela-brasileirao.png">Baixar</a>
      ${podeCompartilhar ? '<button class="btn y" type="button" id="shareBtn">Compartilhar</button>' : ''}</span></div>`);
  const sb = $('#shareBtn');
  if (sb) sb.addEventListener('click', () => { navigator.share({ files: [file], text: texto }).catch(() => {}); });
}

/* ── Eventos ─────────────────────────────────────────────────────────────── */
document.addEventListener('click', (ev) => {
  const t = ev.target.closest('button');
  if (!t) { if (ev.target.id === 'modal') fecharModal(); return; }
  if (t.id === 'dockBtn') {
    const d = t.dataset.do;
    if (d === 'entrar') return modalApelido();
    return setTab(d === 'ranking' ? 'ranking' : 'palpites');
  }
  if (t.dataset.tab) return setTab(t.dataset.tab);
  if (t.dataset.act) return mudarPlacar(+t.dataset.j, +t.dataset.s, t.dataset.act === 'inc' ? 1 : -1);
  if (t.dataset.modo) { S.modoTabela = t.dataset.modo; S.modoEscolhido = true; return renderTabela(); }
  if (t.dataset.liga !== undefined) { S.rkLiga = t.dataset.liga; ls.set('pr_rk_liga', S.rkLiga); S.ranking = null; renderRanking(); return carregarRanking(); }
  if (t.dataset.copy) return copiar(t.dataset.copy, t);
  if (t.dataset.auto) {
    t.disabled = true;
    API.automatico(S.admin, +t.dataset.auto).then(carregarJogos).then(renderAdmin).catch((e) => { t.disabled = false; const m = t.closest('form').querySelector('.msg'); m.textContent = msgErro(e); m.className = 'msg err'; });
    return;
  }
  switch (t.dataset.do) {
    case 'card': return postarTabela(t);
    case 'entrar': return modalApelido();
    case 'modal-chave': return modalChave();
    case 'modal-novo': return modalApelido();
    case 'fechar': return fecharModal();
    case 'chave': {
      const box = $('#chaveBox');
      box.innerHTML = `<div class="key">${esc(S.me.token)}</div><div class="inline" style="margin-top:8px"><button class="btn q" type="button" data-copy="${esc(S.me.token)}">Copiar chave</button></div>`;
      return;
    }
    case 'sair':
      return abrirModal(`<h3 id="dlgT">Sair deste aparelho?</h3><p>Sem a sua chave de acesso, não dá para voltar a esse apelido. Copie a chave antes.</p>
        <div class="acts"><span></span><span class="inline"><button class="btn q" type="button" data-do="fechar">Cancelar</button><button class="btn" type="button" data-do="sair-ok">Sair</button></span></div>`);
    case 'sair-ok':
      S.me = null; ls.del('pr_me'); ls.del('pr_dirty'); S.dirty.clear(); S.ligas = []; S.rkLiga = ''; fecharModal(); S.ranking = null; render(); return carregarRanking();
    case 'admsair':
      S.admin = ''; try { sessionStorage.removeItem('pr_admin'); } catch {} return renderAdmin();
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !$('#modal').hidden) return fecharModal();
  const b = e.target.closest && e.target.closest('.dial button');
  if (b && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); mudarPlacar(+b.dataset.j, +b.dataset.s, e.key === 'ArrowUp' ? 1 : -1); }
});

document.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const f = ev.target;
  const btn = f.querySelector('button:not([type=button])');
  const alvo = f.id === 'fLiga' || f.id === 'fEntrar' ? $('#ligaMsg') : f.id === 'fAdmin' ? $('#admMsg') : f.classList.contains('fRes') ? f.querySelector('.msg') : $('#mMsg');
  const msg = (txt, ok) => { if (alvo) { alvo.textContent = txt; alvo.className = 'msg ' + (ok ? 'ok' : 'err'); } };
  if (btn) btn.disabled = true;
  try {
    if (f.id === 'fApelido') {
      await aposEntrar(await API.criar($('#apelidoIn').value));
    } else if (f.id === 'fChave') {
      const tok = $('#chaveIn').value.trim();
      const r = await API.entrarChave(tok);
      await aposEntrar({ id: r.id, apelido: r.apelido, token: tok });
    } else if (f.id === 'fLiga' || f.id === 'fEntrar') {
      if (!S.me) { if (btn) btn.disabled = false; return modalApelido(); }
      const l = f.id === 'fLiga' ? await API.criarLiga(S.me.token, $('#ligaNome').value) : await API.entrarLiga(S.me.token, $('#ligaCod').value);
      S.rkLiga = l.codigo; ls.set('pr_rk_liga', l.codigo);
      await carregarLigas(); S.ranking = null; renderRanking(); await carregarRanking();
      const m = $('#ligaMsg'); if (m) { m.textContent = f.id === 'fLiga' ? 'Liga criada. Copie o convite e mande no grupo.' : `Você entrou na liga ${l.nome}.`; m.className = 'msg ok'; }
      return;
    } else if (f.id === 'fAdmin') {
      const k = $('#admKey').value;
      if (await API.checarAdmin(k)) { S.admin = k; try { sessionStorage.setItem('pr_admin', k); } catch {} renderAdmin(); }
      else msg(ERROS.chave_invalida);
    } else if (f.classList.contains('fRes')) {
      const id = +f.dataset.id;
      const m = f.elements.m.value === '' ? null : +f.elements.m.value;
      const v = f.elements.v.value === '' ? null : +f.elements.v.value;
      const st = f.elements.st.value;
      if (st !== 'agendado' && (m == null || v == null)) throw new Error('placar_incompleto');
      await API.resultado(S.admin, id, m, v, st);
      await carregarJogos();
      msg('Salvo.', true);
      drawLadder();
    }
  } catch (e) {
    msg(String(e && e.message).includes('placar_incompleto') ? 'Preencha os dois placares.' : msgErro(e));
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
  else if (S.tab === 'admin') renderAdmin();
  renderDock();
  drawLadder();
}

async function iniciar() {
  S.dirty = new Set(ls.get('pr_dirty', []).map(Number).filter((id) => S.picks[id]));
  const ligaUrl = (params.get('liga') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  const h = location.hash.slice(1);
  ladderRO = new ResizeObserver(() => drawLadder());
  ladderRO.observe($('#ladder'));
  setTab(['tabela', 'ranking', 'admin'].includes(h) ? h : 'palpites', false);
  tick();
  await carregarJogos();
  if (S.me) await carregarLigas();
  if (ligaUrl && REMOTO) {
    ls.set('pr_liga_pendente', ligaUrl);
    history.replaceState(null, '', location.pathname + location.hash);
    if (S.me) { await entrarLigaPendente(); await carregarLigas(); setTab('ranking'); }
    else {
      let l = null; try { l = await API.verLiga(ligaUrl); } catch {}
      if (l) modalApelido(`Liga ${l.nome}`, `${l.membros} ${l.membros === 1 ? 'pessoa já está' : 'pessoas já estão'} nessa liga. Escolha um apelido para entrar e palpitar.`, 'Entrar na liga');
    }
  }
  render();
  if (S.me && S.dirty.size) salvar();
  setInterval(tick, 15000);
  setInterval(() => { if (!document.hidden && (algumTravado() || S.tab !== 'palpites')) atualizar(); }, 20000);
}

iniciar();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
})();
