/* ------------------------------------------------------------------
   Интерфейс
------------------------------------------------------------------- */
const $ = s => document.querySelector(s);
/* В приложении для Android есть «мост» SpyNative: поделиться, копировать, вибрация, не гасить экран */
const NATIVE = window.SpyNative || null;
const APP_SCHEME = 'poymay://game';
const TITLE = (CONFIG.title || 'Шпион').trim();
function siteUrl() {
  let u = '';
  try { u = (NATIVE && NATIVE.siteUrl && NATIVE.siteUrl()) || ''; } catch (e) { u = ''; }
  return String(u || CONFIG.siteUrl || '').trim().split('#')[0];
}
function linkBase() {
  const s = siteUrl();
  if (s) return s;
  return NATIVE ? APP_SCHEME : location.href.split('#')[0];
}
const canScan = () => !!(NATIVE && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
function openExternal(url) {
  if (NATIVE && NATIVE.openUrl) { try { NATIVE.openUrl(url); return; } catch (e) { /* ниже */ } }
  window.open(url, '_blank', 'noopener');
}
function nativeVibrate(pattern) {
  try {
    if (NATIVE && NATIVE.vibrate) NATIVE.vibrate(pattern.join(','));
    else if (navigator.vibrate) navigator.vibrate(pattern);
  } catch (e) { /* нет вибрации */ }
}
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduceMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function plural(n, one, few, many) {
  const a = Math.abs(n) % 100, b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b === 1) return one;
  if (b >= 2 && b <= 4) return few;
  return many;
}
const catName = c => (c === CUSTOM ? 'Свой набор' : CATEGORIES[c].name);
const catHasRoles = c => c !== CUSTOM && CATEGORIES[c].hasRoles;
const ROLE_CATS = CATEGORIES.filter(c => c.hasRoles).map(c => c.name).join(', ');
function uniqueNames(list) {
  const seen = {};
  return list.map((nm, i) => {
    const base = String(nm || '').trim() || defaultName(i);
    let out = base, k = 1;
    while (seen[out.toLowerCase()]) { k++; out = base + ' ' + k; }
    seen[out.toLowerCase()] = 1;
    return out;
  });
}

/* --- Иконки --- */
const SV = (body, vb = '0 0 24 24', sw = 1.8) => `<svg viewBox="${vb}" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const ICON = {
  back: SV('<path d="M15 5l-7 7 7 7"/>', '0 0 24 24', 2),
  book: SV('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>'),
  chat: SV('<path d="M20 12a8 8 0 0 1-11.5 7.2L4 20l1-4A8 8 0 1 1 20 12z"/>'),
  grid: SV('<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>'),
  check: SV('<path d="M4 12.5l5 5L20 6.5"/>', '0 0 24 24', 2.4),
  x: SV('<path d="M5 5l14 14M19 5L5 19"/>', '0 0 24 24', 2.4),
  plus: SV('<path d="M12 5v14M5 12h14"/>', '0 0 24 24', 2.2),
  minus: SV('<path d="M5 12h14"/>', '0 0 24 24', 2.2),
  share: SV('<path d="M12 3v12"/><path d="M7.5 7.5L12 3l4.5 4.5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>'),
  copy: SV('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'),
  gear: SV('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>', '0 0 24 24', 1.6),
  go: SV('<path d="M9 5l7 7-7 7"/>', '0 0 24 24', 2),
  scan: SV('<path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16"/><path d="M8 12h8"/>', '0 0 24 24', 2),
  torch: SV('<path d="M6.5 21.5l-4-4 6.2-6.2 4 4z"/><path d="M8.7 11.3l4.6-4.6 4 4-4.6 4.6"/><path d="M13.3 6.7l1.3-1.3 4 4-1.3 1.3"/><path d="M18 2.5l-.9 1.8M21.5 6l-1.8.9M22 2l-2 2"/>', '0 0 24 24', 1.5),
  modeOne: SV('<rect x="19" y="9" width="18" height="32" rx="4"/><path d="M25.5 36h5"/><path d="M11 29a17.5 17.5 0 0 0 28.5 15"/><path d="M40.5 38.5l-1 5.8-5.8-1"/>', '0 0 56 56', 2),
  modeMany: SV('<rect x="5" y="17" width="13" height="24" rx="3"/><rect x="21.5" y="10" width="13" height="24" rx="3"/><rect x="38" y="17" width="13" height="24" rx="3"/><path d="M25.5 16h2.5v2.5h-2.5zM28 21h2.5v2.5H28zM25.5 21h.01M30.5 16h.01"/>', '0 0 56 56', 2),
};

/* --- Состояние (хранится на телефоне) --- */
const STORE_KEY = 'spy-game-v1';
function defaultState() {
  return {
    names: ['', '', ''],
    cat: 0,
    custom: [],
    spies: { random: true, fixed: 1, min: 0, max: 3, maxAll: true, chaos: 30 },
    white: 0,
    timer: 5,
    rolesOn: true,
    localSeed: newSeed(),
    localRound: 0,
    stats: [],
    host: null,      // { g, round, me }
    localGame: null, // текущая раздача на одном телефоне
    joined: null,    // { key, kind, data, me, round }
  };
}
function loadState() {
  const d = defaultState();
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return d;
    const s = JSON.parse(raw);
    const out = Object.assign(d, s);
    out.spies = Object.assign(defaultState().spies, s.spies || {});
    if (!Array.isArray(out.names) || out.names.length < MIN_PLAYERS) out.names = ['', '', ''];
    if (out.names.length > MAX_PLAYERS) out.names = out.names.slice(0, MAX_PLAYERS);
    if (out.cat !== CUSTOM && !CATEGORIES[out.cat]) out.cat = 0;
    if (!Array.isArray(out.custom)) out.custom = [];
    if (!Array.isArray(out.stats)) out.stats = [];
    return out;
  } catch (e) {
    return d;
  }
}
let S = loadState();
function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) { /* приватный режим */ } }

function normalizeSettings() {
  const n = S.names.length, sp = S.spies;
  sp.fixed = clamp(sp.fixed, 0, n);
  if (sp.maxAll) sp.max = n;
  sp.max = clamp(sp.max, 0, n);
  if (sp.max === n) sp.maxAll = true;
  sp.min = clamp(sp.min, 0, sp.max);
  sp.chaos = clamp(Math.round(sp.chaos / 5) * 5, 0, 100);
  S.white = clamp(S.white, 0, Math.min(MAX_WHITE, n - 1));
  S.timer = clamp(S.timer, 1, 15);
}
normalizeSettings();

/* Что сейчас происходит (не хранится) */
const R = {
  depth: 0,
  heroPlayed: false,
  deal: null, dealNames: [], dealCat: 0, dealTimer: 5, viewed: [], dealing: false, dealT: 0,
  card: null, cardSeen: false, cardCancel: false, cardPushed: false, autoPaused: false,
  alarm: null,
  statsTab: 'history',
  joinGame: null,
  timerRound: 0,
  confirm: null,
  scan: null,
};

/* --- Таймер-фитиль --- */
const T = { total: 300, left: 300, state: 'idle', endsAt: 0, iv: 0, owner: '' };
function timerSet(min, owner) {
  clearInterval(T.iv);
  T.total = T.left = min * 60; T.state = 'idle'; T.owner = owner;
  wake(false); timerPaint();
}
function timerStart() {
  if (T.state === 'running' || T.left <= 0) return;
  T.state = 'running';
  T.endsAt = Date.now() + T.left * 1000;
  clearInterval(T.iv);
  T.iv = setInterval(timerTick, 250);
  wake(true); timerPaint();
}
function timerPause() {
  if (T.state !== 'running') return;
  T.left = Math.max(0, (T.endsAt - Date.now()) / 1000);
  T.state = 'paused';
  clearInterval(T.iv);
  wake(false); timerPaint();
}
function timerTick() {
  T.left = Math.max(0, (T.endsAt - Date.now()) / 1000);
  if (T.left <= 0) {
    clearInterval(T.iv);
    T.state = 'done';
    wake(false); timerPaint(); onTimeUp();
    return;
  }
  timerPaint();
}
function timerStatus() {
  if (T.state === 'done') return 'Время вышло';
  if (T.state === 'running') return 'Идёт обсуждение. Нажмите для паузы';
  if (T.state === 'paused') return R.autoPaused ? 'Пауза: кто-то смотрит свою карту' : 'Пауза. Нажмите, чтобы продолжить';
  if (T.owner === 'local' && !R.viewed.every(Boolean)) return 'Запустится сам, когда все посмотрят карты';
  return 'Нажмите, чтобы запустить';
}
function timerPaint() {
  const el = $('#fuse');
  if (!el) return;
  const secs = Math.ceil(T.left - 0.001);
  const txt = Math.floor(secs / 60) + ':' + String(Math.max(0, secs % 60)).padStart(2, '0');
  $('#t-digits').textContent = txt;
  $('#t-burn').style.width = (T.total ? (T.left / T.total) * 100 : 0) + '%';
  el.classList.toggle('is-idle', T.state === 'idle');
  el.classList.toggle('is-paused', T.state === 'paused');
  el.classList.toggle('is-urgent', T.state === 'running' && T.left <= 30);
  $('#t-status').textContent = timerStatus();
  el.setAttribute('aria-label', 'Таймер ' + txt + '. ' + timerStatus());
}
function fuseHTML() {
  return `<button class="fuse is-idle" id="fuse" data-act="timer" type="button">
    <div class="fuse-digits" id="t-digits">0:00</div>
    <div class="fuse-line" aria-hidden="true"><div class="fuse-burn" id="t-burn"><span class="fuse-spark"></span></div></div>
    <div class="fuse-status" id="t-status"></div>
  </button>`;
}
let wakeLock = null;
async function wake(on) {
  if (NATIVE && NATIVE.keepAwake) { try { NATIVE.keepAwake(!!on); } catch (e) { /* без моста */ } return; }
  try {
    if (on && 'wakeLock' in navigator && !wakeLock) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    } else if (!on && wakeLock) {
      const w = wakeLock; wakeLock = null; await w.release();
    }
  } catch (e) { /* экран может погаснуть — не страшно */ }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && T.state === 'running') { wake(true); timerTick(); }
});
let audioCtx = null;
function primeAudio() {
  try {
    if (!audioCtx) { const A = window.AudioContext || window.webkitAudioContext; if (A) audioCtx = new A(); }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  } catch (e) { /* без звука */ }
}
function beep() {
  try {
    if (!audioCtx) return;
    const t0 = audioCtx.currentTime;
    [0, 0.3, 0.6].forEach(d => {
      const o = audioCtx.createOscillator(), gn = audioCtx.createGain();
      o.type = 'sine'; o.frequency.value = 880;
      gn.gain.setValueAtTime(0.0001, t0 + d);
      gn.gain.exponentialRampToValueAtTime(0.16, t0 + d + 0.02);
      gn.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.22);
      o.connect(gn); gn.connect(audioCtx.destination);
      o.start(t0 + d); o.stop(t0 + d + 0.25);
    });
  } catch (e) { /* без звука */ }
}
function onTimeUp() {
  nativeVibrate([220, 120, 220, 120, 420]);
  beep();
  if (T.owner === 'local' && R.deal) R.alarm = 'local';
  else if (T.owner === 'host' && S.host && S.host.round > 0) R.alarm = 'host';
  else return;
  if (R.card) { R.card = null; }
  renderOverlay();
}

/* --- Статистика --- */
const STATS_MAX = 50;
function recordRound(deal, names, cat, timer) {
  const n = names.length, k = deal.spies;
  const winner = k === 0 ? 'players' : 'spy';
  S.stats.unshift({
    id: Date.now(), date: Date.now(), category: catName(cat),
    word: k === n ? '' : deal.word, spies: k, n, timerMinutes: timer, winner,
    players: names.map((name, i) => {
      const role = deal.roles[i] === 'civ' ? 'default' : deal.roles[i] === 'spy' ? 'spy' : 'mr_white';
      return { name, role, survived: winner === 'spy' ? role !== 'default' : role === 'default' };
    }),
  });
  if (S.stats.length > STATS_MAX) S.stats.length = STATS_MAX;
  save();
}
function ratings() {
  const m = new Map();
  for (const game of S.stats) {
    for (const p of game.players) {
      if (!m.has(p.name)) m.set(p.name, { name: p.name, games: 0, winsSpy: 0, lossSpy: 0, winsCiv: 0, lossCiv: 0, gamesWhite: 0, survWhite: 0 });
      const r = m.get(p.name);
      r.games++;
      if (p.role === 'spy') { if (p.survived) r.winsSpy++; else r.lossSpy++; }
      else if (p.role === 'mr_white') { r.gamesWhite++; if (p.survived) r.survWhite++; }
      else if (game.winner === 'players') r.winsCiv++; else r.lossCiv++;
    }
  }
  return m;
}
function topList(kind) {
  const list = [...ratings().values()];
  const w = r => (kind === 'spy' ? r.winsSpy : r.winsCiv);
  const t = r => (kind === 'spy' ? r.winsSpy + r.lossSpy : r.winsCiv + r.lossCiv);
  return list.filter(r => t(r) > 0)
    .sort((a, b) => (w(b) / t(b)) - (w(a) / t(a)) || w(b) - w(a))
    .slice(0, 10)
    .map(r => ({ name: r.name, wins: w(r), total: t(r) }));
}

/* --- Навигация --- */
let V = { name: 'home', p: {} };
const PLAYER_VIEWS = ['join', 'player'];
function go(name, p = {}, replace = false) {
  V = { name, p };
  const url = PLAYER_VIEWS.includes(name) ? playerUrl() : location.href.split('#')[0];
  try {
    if (replace) history.replaceState({ name, p }, '', url);
    else { history.pushState({ name, p }, '', url); R.depth++; }
  } catch (e) { /* без истории */ }
  closeSheet();
  render(true);
}
function back() {
  if (R.depth > 0) history.back();
  else go('home', {}, true);
}
window.addEventListener('popstate', e => {
  if (R.scan) stopScan();
  if (R.card && R.cardPushed) { R.cardPushed = false; finishCard(); return; }
  R.depth = Math.max(0, R.depth - 1);
  closeSheet();
  if (R.card) { R.card = null; renderOverlay(); }
  const st = e.state;
  V = st && st.name ? { name: st.name, p: st.p || {} } : { name: 'home', p: {} };
  render(true);
});

/* --- Отрисовка --- */
function headerHTML() {
  const left = V.name === 'home'
    ? ((CONFIG.feedbackEmail || CONFIG.feedbackUrl) ? `<button class="bar-btn" data-act="feedback">${ICON.chat}<span>Отзыв</span></button>` : '')
    : `<button class="bar-btn" data-act="back">${ICON.back}<span>Назад</span></button>`;
  const right = [];
  if (V.name !== 'rules') right.push(`<button class="bar-btn" data-act="go" data-arg="rules">${ICON.book}<span>Правила</span></button>`);
  if (CONFIG.moreGames && CONFIG.moreGames.length) right.push(`<button class="bar-btn" data-act="more">${ICON.grid}<span>Ещё игры</span></button>`);
  return `<div class="bar-side">${left}</div><div class="bar-side">${right.join('')}</div>`;
}
function render(scrollTop) {
  const active = document.activeElement;
  const fk = active && active.dataset ? active.dataset.fk : null;
  const view = VIEWS[V.name] || VIEWS.home;
  const html = view(V.p);
  if (html === null) return;              // вид сам перенаправил
  $('#bar').innerHTML = headerHTML();
  $('#view').innerHTML = html;
  afterRender();
  if (scrollTop) window.scrollTo(0, 0);
  if (fk) {
    const el = document.querySelector(`[data-fk="${fk}"]`);
    if (el && !el.disabled) el.focus({ preventScroll: true });
  }
}
function afterRender() {
  if ($('#fuse')) timerPaint();
  const sec = $('#view #secret');
  if (sec) bindSecret(sec, () => {});
  const rng = $('#chaos');
  if (rng) rng.style.setProperty('--fill', rng.value + '%');
  if (V.name === 'home') R.heroPlayed = true;
}

/* --- Виды --- */
const VIEWS = {};

const fresh = obj => !!obj && Date.now() - (obj.at || 0) < 12 * 3600 * 1000;
VIEWS.home = () => {
  const resume = [];
  if (R.deal && fresh(S.localGame)) resume.push(`<button class="btn btn-ghost" data-act="go" data-arg="play">Вернуться к раздаче</button>`);
  if (S.host && S.host.round > 0 && fresh(S.host)) resume.push(`<button class="btn btn-ghost" data-act="resume-host">Вернуться к игре, раунд ${S.host.round}</button>`);
  if (S.joined && S.joined.me >= 0 && fresh(S.joined)) resume.push(`<button class="btn btn-ghost" data-act="resume-player">Вернуться к своей карте</button>`);
  return `<section class="screen home">
    <div class="hero">
      <h1 class="hero-title${TITLE.length > 8 ? ' long' : ''}"><span class="beam"${R.heroPlayed ? ' style="animation:none"' : ''}>${TITLE.length > 8 ? esc(TITLE).replace(/,\s+/, ',<br>') : esc(TITLE)}</span></h1>
      <p class="hero-sub">Может, это вы. Может, никто. Может, все.</p>
    </div>
    <div class="home-actions">
      ${resume.length ? `<div class="resume">${resume.join('')}</div>` : ''}
      <button class="btn btn-lamp" data-act="go" data-arg="mode">Новая игра</button>
      <button class="btn btn-ghost" data-act="go" data-arg="stats">Статистика</button>
      <button class="btn-text" data-act="go" data-arg="code">${NATIVE ? 'Подключиться к игре' : 'У меня есть код игры'}</button>
    </div>
  </section>`;
};

VIEWS.mode = () => `<section class="screen">
  <h2 class="title">Как будем играть?</h2>
  <div class="choices">
    <button class="choice" data-act="mode" data-arg="local">
      <span class="choice-icon">${ICON.modeOne}</span>
      <span><span class="choice-title">Один телефон на всех</span>
      <span class="choice-desc">Передаёте телефон по кругу, и каждый тайком смотрит свою карту</span></span>
      <span class="choice-go">${ICON.go}</span>
    </button>
    <button class="choice" data-act="mode" data-arg="host">
      <span class="choice-icon">${ICON.modeMany}</span>
      <span><span class="choice-title">У каждого свой телефон</span>
      <span class="choice-desc">Ведущий показывает QR-код, и каждый видит свою карту у себя</span></span>
      <span class="choice-go">${ICON.go}</span>
    </button>
  </div>
</section>`;

VIEWS.cat = p => {
  const rows = CATEGORIES.map(c => `<button class="cat" role="radio" aria-checked="${S.cat === c.index}" data-act="cat" data-arg="${c.index}" data-fk="cat-${c.index}">
      <span class="cat-dot" aria-hidden="true"></span>
      <span><span class="cat-name">${esc(c.name)}</span><span class="cat-desc">${esc(c.desc)}</span></span>
      ${c.hasRoles ? '<span class="tag">есть роли</span>' : '<span></span>'}
    </button>`).join('');
  const customDesc = S.custom.length ? `${S.custom.length} ${plural(S.custom.length, 'слово', 'слова', 'слов')}. Нажмите, чтобы изменить` : 'Впишите свои слова, от 10 штук';
  return `<section class="screen">
    <h2 class="title">Выберите категорию</h2>
    <div class="cats" role="radiogroup" aria-label="Категории">
      ${rows}
      <button class="cat" role="radio" aria-checked="${S.cat === CUSTOM}" data-act="cat" data-arg="custom" data-fk="cat-custom">
        <span class="cat-dot" aria-hidden="true"></span>
        <span><span class="cat-name">Свой набор</span><span class="cat-desc">${customDesc}</span></span><span></span>
      </button>
    </div>
    <div class="dock"><button class="btn btn-lamp" data-act="cat-next" data-arg="${esc(p.flow || 'local')}">Продолжить</button></div>
  </section>`;
};

function stepper(key, value, min, max, label, shown) {
  const out = shown === undefined ? value : shown;
  return `<div class="stepper" role="group" aria-label="${esc(label)}">
    <button type="button" data-act="step" data-arg="${key}:-1" data-fk="${key}-" aria-label="${esc(label)}: меньше" ${value <= min ? 'disabled' : ''}>${ICON.minus}</button>
    <output class="${String(out).length > 3 ? 'word' : ''}" aria-live="polite">${esc(out)}</output>
    <button type="button" data-act="step" data-arg="${key}:1" data-fk="${key}+" aria-label="${esc(label)}: больше" ${value >= max ? 'disabled' : ''}>${ICON.plus}</button>
  </div>`;
}
const helpBtn = key => `<button type="button" class="help" data-act="help" data-arg="${key}" aria-label="Подробнее">?</button>`;
const pct = p => { const v = p * 100; return (v > 0 && v < 1 ? 'меньше 1' : Math.round(v)) + '%'; };
function spyCountText(k, n) {
  if (k === 0) return 'без шпионов';
  if (k === n) return 'все шпионы';
  return k + ' ' + plural(k, 'шпион', 'шпиона', 'шпионов');
}
function oddsHTML() {
  const n = S.names.length;
  const dist = spyDistribution(n, S.spies);
  const maxP = Math.max(...dist.map(d => d.p));
  const many = dist.length > 11;
  const bars = dist.map(d => `<div class="bar-col${Math.abs(d.p - maxP) < 1e-9 ? ' peak' : ''}" title="${esc(spyCountText(d.k, n))}: ${pct(d.p)}"><div class="bar-fill" style="height:${Math.max(2, (d.p / maxP) * 100).toFixed(1)}%"></div></div>`).join('');
  const labels = dist.map((d, i) => {
    const show = !many || i === 0 || i === dist.length - 1 || d.k % 5 === 0;
    return `<span>${show ? (d.k === n ? 'все' : d.k) : ''}</span>`;
  }).join('');
  return `<div class="odds" aria-hidden="true"><div class="bars">${bars}</div><div class="bar-labels">${labels}</div></div>
    <p class="odds-note" aria-live="polite">${oddsSummary(dist, n)}</p>`;
}
function oddsSummary(dist, n) {
  if (dist.length < 2) return '';
  const same = dist.every(d => Math.abs(d.p - dist[0].p) < 1e-9);
  const lo = dist[0].k, hi = dist[dist.length - 1].k;
  if (same) return `Любое число шпионов от ${lo} до ${hi === n ? 'всех' : hi} выпадает одинаково часто: <b>${pct(dist[0].p)}</b>.`;
  const maxP = Math.max(...dist.map(d => d.p));
  const tops = dist.filter(d => Math.abs(d.p - maxP) < 1e-9);
  if (maxP > 0.995) return `В каждом раунде: <b>${spyCountText(tops[0].k, n)}</b>.`;
  const parts = [tops.length > 1
    ? `Чаще всего: <b>${tops.map(d => spyCountText(d.k, n)).join('</b> или <b>')}</b>, по ${pct(maxP)}.`
    : `Чаще всего: <b>${spyCountText(tops[0].k, n)}</b>, ${pct(maxP)}.`];
  const z = dist.find(d => d.k === 0), all = dist.find(d => d.k === n);
  const isTop = d => tops.some(t => t.k === d.k);
  if (z && !isTop(z) && z.p >= 0.005) parts.push(`Без шпионов: ${pct(z.p)}.`);
  if (all && !isTop(all) && all.p >= 0.005) parts.push(`Все шпионы: ${pct(all.p)}.`);
  return parts.join(' ');
}

VIEWS.setup = p => {
  const flow = p.flow || 'local';
  normalizeSettings();
  const n = S.names.length, sp = S.spies;
  const names = S.names.map((nm, i) => `<label class="name">
      <span class="sr">Имя игрока ${i + 1}</span>
      <input type="text" value="${esc(nm)}" placeholder="${defaultName(i)}" maxlength="24" autocomplete="off" autocapitalize="words" enterkeyhint="next" data-name="${i}" data-fk="name-${i}">
      <button type="button" class="name-x" data-act="name-del" data-arg="${i}" aria-label="Убрать игрока ${i + 1}" ${n <= MIN_PLAYERS ? 'disabled' : ''}>${ICON.x}</button>
    </label>`).join('');
  const hi = spyRange(n, sp)[1];
  let spyBlock;
  if (!sp.random) {
    const note = sp.fixed === 0 ? 'Шпионов не будет ни в одном раунде.' : sp.fixed === n ? 'Шпионами будут все игроки.' : '';
    spyBlock = `<div class="fields">
        <div class="field"><span class="field-label"><span>Шпионов в раунде</span></span>${stepper('fixed', sp.fixed, 0, n, 'Шпионов в раунде', sp.fixed === n ? 'все' : sp.fixed)}</div>
      </div>${note ? `<p class="note">${note}</p>` : ''}`;
  } else {
    const maxV = sp.maxAll ? n : sp.max;
    spyBlock = `<div class="fields">
        <div class="field"><span class="field-label"><span>Не меньше</span></span>${stepper('min', sp.min, 0, maxV, 'Шпионов не меньше', sp.min === n ? 'все' : sp.min)}</div>
        <div class="field"><span class="field-label"><span>Не больше</span></span>${stepper('max', maxV, sp.min, n, 'Шпионов не больше', maxV === n ? 'все' : maxV)}</div>
        ${sp.min === maxV ? `<p class="note">Шпионов всегда ${sp.min === n ? 'все' : sp.min}: диапазон из одного числа.</p>` : `<div class="chaos">
          <div class="chaos-top"><span class="field-label"><label for="chaos">Уровень хаоса</label>${helpBtn('chaos')}</span><output id="chaos-out">${sp.chaos}%</output></div>
          <input class="range" id="chaos" type="range" min="0" max="100" step="5" value="${sp.chaos}" data-fk="chaos" aria-describedby="odds-wrap">
          <div class="range-ends" aria-hidden="true"><span>классика</span><span>крайности</span></div>
          <div id="odds-wrap">${oddsHTML()}</div>
        </div>`}
      </div>`;
  }
  const whiteMax = Math.min(MAX_WHITE, n - 1);
  const whiteNote = S.white > 0 && hi + S.white > n - 1 ? '<small>В раундах, где шпионов много, его может не быть</small>' : '';
  const hasRoles = catHasRoles(S.cat);
  return `<section class="screen">
    <h2 class="title">Игроки и правила</h2>
    <p class="lead">Категория: ${esc(catName(S.cat))}. <button class="link" data-act="go-cat" data-arg="${flow}">Изменить</button></p>

    <div class="group">
      <div class="group-head"><h3 class="group-title">Игроки</h3><span class="muted">${n} из ${MAX_PLAYERS}</span></div>
      <div class="names">${names}
        <button type="button" class="name-add" data-act="name-add" data-fk="name-add" ${n >= MAX_PLAYERS ? 'disabled' : ''}>${ICON.plus}<span>Добавить</span></button>
      </div>
      ${flow === 'host' ? '<p class="note">Игроки выберут себя из этого списка, когда откроют игру по QR-коду. Без камеры подключаются по коду игры и номеру в списке.</p>' : ''}
    </div>

    <div class="group">
      <div class="group-head"><h3 class="group-title">Шпионы ${helpBtn('spies')}</h3></div>
      <div class="seg" role="group" aria-label="Число шпионов">
        <button type="button" data-act="spy-mode" data-arg="fixed" data-fk="seg-fixed" aria-pressed="${!sp.random}">Точно</button>
        <button type="button" data-act="spy-mode" data-arg="random" data-fk="seg-random" aria-pressed="${sp.random}">Случайно</button>
      </div>
      ${spyBlock}
    </div>

    <div class="group">
      <div class="fields">
        <div class="field"><span class="field-label"><span>Мистер Уайт</span>${helpBtn('white')}${whiteNote}</span>${stepper('white', S.white, 0, whiteMax, 'Мистер Уайт')}</div>
        <div class="field"><span class="field-label"><span>Таймер, мин</span>${helpBtn('timer')}</span>${stepper('timer', S.timer, 1, 15, 'Таймер, минут')}</div>
        <div class="field${hasRoles ? '' : ' is-off'}"><span class="field-label"><span>Роли персонажей</span>${helpBtn('roles')}${hasRoles ? '' : '<small>В этой категории ролей нет</small>'}</span>
          <label class="switch"><span class="sr">Роли персонажей</span><input type="checkbox" data-toggle="roles" data-fk="roles" ${S.rolesOn && hasRoles ? 'checked' : ''} ${hasRoles ? '' : 'disabled'}><span></span></label></div>
      </div>
    </div>

    <div class="dock"><button class="btn btn-lamp" data-act="setup-go" data-arg="${flow}">${flow === 'host' ? 'Создать игру' : 'Раздать карты'}</button></div>
  </section>`;
};

VIEWS.play = () => {
  if (!R.deal) { setTimeout(() => go('setup', { flow: 'local' }, true)); return null; }
  const all = R.viewed.every(Boolean);
  const btns = R.dealNames.map((nm, i) => `<button class="pl${R.viewed[i] ? ' seen' : ''}" data-act="open-card" data-arg="${i}" ${R.dealing ? 'disabled' : ''} aria-label="${esc(nm)}${R.viewed[i] ? ', карта просмотрена' : ''}">
      <span>${esc(nm)}</span>${R.viewed[i] ? `<span class="pl-check">${ICON.check}</span>` : ''}
    </button>`).join('');
  return `<section class="screen">
    <h2 class="title">${R.dealing ? 'Раздаю карты…' : all ? 'Все посмотрели карты' : 'Передавайте телефон по кругу'}</h2>
    <p class="lead">Категория: ${esc(catName(R.dealCat))}. ${all ? 'Задавайте вопросы и ищите шпионов. Свою карту можно открыть ещё раз.' : 'Нажмите на своё имя, прочитайте карту и скройте её.'}</p>
    ${fuseHTML()}
    <div class="players${R.dealing ? ' dealing' : ''}">${btns}</div>
    <div class="dock"><div class="btn-row">
      <button class="btn btn-ghost" data-act="go-cat" data-arg="local">${ICON.gear}<span>Настройки</span></button>
      <button class="btn btn-ghost" data-act="redeal" ${R.dealing ? 'disabled' : ''}>Новая раздача</button>
    </div></div>
  </section>`;
};

function hostLink() {
  const r = S.host.round > 1 ? '&r=' + S.host.round : '';
  return linkBase() + '#g=' + encodeGame(S.host.g) + r;
}
function playerUrl() {
  const base = location.href.split('#')[0];
  return S.joined && S.joined.kind === 'g' ? base + '#g=' + S.joined.data : base;
}
function qrSVG(text) {
  try {
    const qr = qrcode(0, text.length > 400 ? 'L' : 'M');
    qr.addData(text, 'Byte');
    qr.make();
    const n = qr.getModuleCount(), q = 3;
    let d = '';
    for (let r = 0; r < n; r++) {
      let c = 0;
      while (c < n) {
        if (qr.isDark(r, c)) {
          const s = c;
          while (c < n && qr.isDark(r, c)) c++;
          d += `M${s + q} ${r + q}h${c - s}v1h${s - c}z`;
        } else c++;
      }
    }
    return `<svg viewBox="0 0 ${n + q * 2} ${n + q * 2}" role="img" aria-label="QR-код со ссылкой на игру" shape-rendering="crispEdges"><path d="${d}" fill="#0E1630"/></svg>`;
  } catch (e) {
    return '<p class="error" style="color:#0E1630">Слишком много данных для QR-кода. Отправьте игрокам ссылку.</p>';
  }
}
function localWarning() {
  if (NATIVE) return siteUrl() ? '' : '<p class="warn">Пока у игры нет сайта, этот QR-код сканируют прямо в приложении: кнопка «Подключиться к игре» на главном экране.</p>';
  const h = location.hostname;
  if (location.protocol === 'file:') return '<p class="warn">Страница открыта как файл с этого устройства, поэтому на других телефонах QR-код не откроется. Разместите страницу в интернете и откройте её по адресу сайта.</p>';
  if (h === 'localhost' || h === '127.0.0.1' || h === '[::1]') return '<p class="warn">Страница открыта по адресу localhost, его не видят другие телефоны. Откройте её по адресу сайта или по IP-адресу компьютера в сети.</p>';
  return '';
}
function inviteBlock() {
  const code = encodeShortCode(S.host.g);
  return `${localWarning()}
    <div class="qr-plate">${qrSVG(hostLink())}</div>
    <div class="btn-row qr-actions">
      <button class="btn btn-ghost" data-act="share">${ICON.share}<span>Поделиться</span></button>
      <button class="btn btn-ghost" data-act="copy-link">${ICON.copy}<span>Скопировать</span></button>
    </div>
    <div class="code-box">${code
      ? `<p>${NATIVE ? 'Код можно ввести и вручную: «Подключиться к игре» на главном экране.' : 'Нет камеры? На главной странице есть кнопка «У меня есть код игры».'} Код:</p><div class="code">${code}</div>`
      : '<p>Со своим набором слов подключиться можно только по QR-коду или ссылке: слова не помещаются в короткий код.</p>'}</div>`;
}

VIEWS.invite = () => {
  if (!S.host) { setTimeout(() => go('home', {}, true)); return null; }
  const g = S.host.g;
  const roster = g.names.map((nm, i) => `<li><span class="num">${i + 1}</span><span>${esc(nm)}</span></li>`).join('');
  const me = g.names.map((nm, i) => `<button class="chip" data-act="host-me" data-arg="${i}" data-fk="me-${i}" aria-pressed="${S.host.me === i}">${esc(nm)}</button>`).join('');
  return `<section class="screen">
    <h2 class="title">Позовите игроков</h2>
    <p class="lead">${NATIVE && !siteUrl() ? 'Пусть каждый откроет приложение, нажмёт «Подключиться к игре» и наведёт камеру на код.' : 'Пусть каждый наведёт камеру телефона на код и выберет себя в списке.'}</p>
    ${inviteBlock()}
    <div class="group">
      <h3 class="group-title">Игроки</h3>
      <ol class="roster">${roster}</ol>
    </div>
    <div class="group">
      <h3 class="group-title">Ведущий тоже играет?</h3>
      <p class="note">Выберите себя, и ваша карта будет на экране ведущего.</p>
      <div class="chips">${me}<button class="chip" data-act="host-me" data-arg="-1" data-fk="me--1" aria-pressed="${S.host.me === -1}">Только веду</button></div>
    </div>
    <div class="dock"><button class="btn btn-lamp" data-act="host-start">${S.host.round > 0 ? 'Вернуться к игре' : 'Начать первый раунд'}</button></div>
  </section>`;
};

function secretContent(role, word, char) {
  if (role === 'spy') return `<p class="secret-word">Вы шпион</p><p class="secret-note">Слова вы не знаете. Сколько всего шпионов, не знает никто.</p>`;
  if (role === 'white') return `<p class="secret-word">Вы Мистер Уайт</p><p class="secret-note">Слова вы не знаете, но вы не шпион. Делайте вид, что знаете.</p>`;
  return `<p class="secret-word${word.length > 14 ? ' long' : ''}">${esc(word)}</p>${char ? `<p class="secret-role">Ваша роль: ${esc(char)}</p>` : ''}<p class="secret-note">Не выдайте слово</p>`;
}
function secretHTML(role, word, char, compact) {
  return `<div class="secret${compact ? ' compact' : ''}${role === 'spy' ? ' is-spy' : ''}" id="secret" tabindex="0" role="button" aria-pressed="false" aria-label="Карта. Нажмите и держите, чтобы прочитать">
    <div class="secret-glow" aria-hidden="true"></div>
    <div class="secret-content" aria-hidden="true">${secretContent(role, word, char)}</div>
    <div class="secret-hint" aria-hidden="true">${ICON.torch}<span>Нажмите и держите, чтобы прочитать</span></div>
  </div>`;
}
function hostDeal() { return S.host && S.host.round > 0 ? dealRound(S.host.g, S.host.round) : null; }

VIEWS.host = () => {
  if (!S.host || S.host.round < 1) { setTimeout(() => go(S.host ? 'invite' : 'home', {}, true)); return null; }
  const g = S.host.g, deal = hostDeal();
  if (T.owner !== 'host' || R.timerRound !== S.host.round) { timerSet(g.timer, 'host'); R.timerRound = S.host.round; }
  const me = S.host.me;
  const mine = me >= 0
    ? `<div class="group"><h3 class="group-title">Ваша карта, ${esc(g.names[me])}</h3>${secretHTML(deal.roles[me], deal.word, deal.chars[me], true)}</div>`
    : '';
  return `<section class="screen">
    <div class="round-head"><h2 class="title">Раунд ${S.host.round}</h2><p class="round-code">Код раунда <b>${deal.code}</b></p></div>
    <p class="lead">Категория: ${esc(catName(g.cat))}. У всех игроков на экране должен быть такой же код раунда.</p>
    ${mine}
    ${fuseHTML()}
    <div class="dock">
      <button class="btn btn-lamp" data-act="host-next">Новый раунд</button>
      <div class="btn-row">
        <button class="btn btn-ghost" data-act="host-qr">Позвать ещё</button>
        <button class="btn btn-ghost" data-act="host-settings">${ICON.gear}<span>Настройки</span></button>
      </div>
    </div>
  </section>`;
};

function getJoinGame() {
  if (R.joinGame) return R.joinGame;
  if (!S.joined) return null;
  try {
    R.joinGame = S.joined.kind === 'c' ? decodeShortCode(S.joined.data) : decodeGame(S.joined.data);
  } catch (e) { S.joined = null; save(); }
  return R.joinGame;
}
function attachGame(g, kind, data, round) {
  const key = gameKey(g);
  if (!S.joined || S.joined.key !== key) S.joined = { key, kind, data, me: -1, round: round || 1 };
  else if (round) S.joined.round = round;
  S.joined.at = Date.now();
  S.joined.kind = kind;
  S.joined.data = data;
  R.joinGame = g;
  save();
}

VIEWS.join = () => {
  const g = getJoinGame();
  if (!g) { setTimeout(() => go('code', {}, true)); return null; }
  const fromCode = S.joined.kind === 'c';
  const list = g.names.map((nm, i) => `<li><button class="pick" data-act="join-me" data-arg="${i}"><span class="num">${i + 1}</span><span>${esc(nm)}</span></button></li>`).join('');
  return `<section class="screen">
    <h2 class="title">Кто вы?</h2>
    <p class="lead">Категория: ${esc(catName(g.cat))}, ${g.n} ${plural(g.n, 'игрок', 'игрока', 'игроков')}. ${fromCode ? 'Спросите у ведущего свой номер в списке.' : 'Выберите себя в списке.'}</p>
    ${g.dataOk ? '' : '<p class="warn">У ведущего другая версия страницы, поэтому слова могут не совпасть. Обновите страницу у себя и у ведущего.</p>'}
    <ol class="roster roster-pick">${list}</ol>
  </section>`;
};

VIEWS.player = () => {
  const g = getJoinGame();
  if (!g || !S.joined || S.joined.me < 0 || S.joined.me >= g.n) { setTimeout(() => go(g ? 'join' : 'code', {}, true)); return null; }
  const r = S.joined.round, me = S.joined.me;
  const deal = dealRound(g, r);
  return `<section class="screen">
    <div class="round-head"><h2 class="title">Раунд ${r}</h2><p class="round-code">Код раунда <b>${deal.code}</b></p></div>
    <p class="lead">${esc(g.names[me])}, это ваша карта. Категория: ${esc(catName(g.cat))}.</p>
    ${g.dataOk ? '' : '<p class="warn">У ведущего другая версия страницы, поэтому слова могут не совпасть. Обновите страницу у себя и у ведущего.</p>'}
    ${secretHTML(deal.roles[me], deal.word, deal.chars[me], false)}
    <p class="note">Когда ведущий начнёт новый раунд, нажмите «Следующий раунд». Код раунда должен совпасть с кодом у ведущего.</p>
    <div class="dock">
      <button class="btn btn-lamp" data-act="pl-next">Следующий раунд</button>
      <div class="links">
        ${r > 1 ? `<button class="btn-text" data-act="pl-prev">Вернуться к раунду ${r - 1}</button>` : ''}
        <button class="btn-text" data-act="pl-who">Я не ${esc(g.names[me])}</button>
      </div>
    </div>
  </section>`;
};

VIEWS.code = p => {
  const scan = canScan();
  return `<section class="screen">
  <h2 class="title">${scan ? 'Подключиться к игре' : 'Код игры'}</h2>
  <p class="lead">${scan ? 'Отсканируйте QR-код с экрана ведущего. Или введите код игры: он написан под QR-кодом.' : 'Ведущий видит его под QR-кодом: 15 латинских букв и цифр. Регистр и дефисы не важны.'}</p>
  ${scan ? `<button class="btn btn-lamp scan-start" data-act="scan">${ICON.scan}<span>Сканировать QR-код</span></button><p class="or">или введите код</p>` : ''}
  <label class="sr" for="code-input">Код игры</label>
  <input class="code-input" id="code-input" type="text" inputmode="text" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="XXXXX-XXXXX-XXXXX" maxlength="${scan ? 4000 : 20}" enterkeyhint="go">
  <p class="error" id="code-error" ${p.error ? '' : 'hidden'}>${esc(p.error || '')}</p>
  <div class="dock"><button class="btn ${scan ? 'btn-ghost' : 'btn-lamp'}" data-act="code-go">Подключиться</button></div>
</section>`;
};

const ROLE_SHORT = { spy: 'шпион', mr_white: 'Уайт', default: 'мирный' };
function resultText(game) {
  if (game.winner === 'players') return game.spies === 0 ? 'Шпионов не было, победили мирные' : 'Победили мирные';
  if (game.winner === 'mr_white') return 'Мистер Уайт выжил';
  if (game.spies === game.n) return 'Шпионами были все';
  return game.spies > 1 ? 'Победили шпионы' : 'Победил шпион';
}
VIEWS.stats = () => {
  const tab = R.statsTab;
  let body = '';
  if (tab === 'history') {
    body = S.stats.length
      ? `<div class="games">${S.stats.map(gm => `<article class="game">
          <div class="game-top"><span>${esc(gm.category)}</span><time>${new Date(gm.date).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })}</time></div>
          <p class="game-word">${gm.word ? 'Слово: ' + esc(gm.word) : 'Слова не знал никто'}</p>
          <p class="game-result ${gm.winner}">${resultText(gm)}</p>
          <div class="chips">${gm.players.map(pl => `<button class="chip${pl.role === 'spy' ? ' is-spy' : ''}" data-act="player-stats" data-arg="${esc(pl.name)}">${esc(pl.name)} <i>${ROLE_SHORT[pl.role] || ''}</i></button>`).join('')}</div>
        </article>`).join('')}</div>`
      : '<p class="empty">Пока пусто. Партия попадает сюда, когда заканчивается время раунда и вы нажимаете «Новый раунд».</p>';
  } else {
    const list = topList(tab === 'spies' ? 'spy' : 'civ');
    body = list.length
      ? `<ol class="ranks">${list.map((r, i) => `<li><button data-act="player-stats" data-arg="${esc(r.name)}"><span class="rank-pos">${i + 1}</span><span>${esc(r.name)}</span><span class="rank-score">${r.wins} из ${r.total}</span></button></li>`).join('')}</ol>`
      : `<p class="empty">${tab === 'spies' ? 'Ещё никто не был шпионом в записанных партиях.' : 'Ещё никто не играл за мирных в записанных партиях.'}</p>`;
  }
  return `<section class="screen">
    <h2 class="title">Статистика</h2>
    <div class="seg" role="group" aria-label="Раздел статистики">
      <button data-act="stats-tab" data-arg="history" data-fk="st-h" aria-pressed="${tab === 'history'}">История</button>
      <button data-act="stats-tab" data-arg="spies" data-fk="st-s" aria-pressed="${tab === 'spies'}">Шпионы</button>
      <button data-act="stats-tab" data-arg="detectives" data-fk="st-d" aria-pressed="${tab === 'detectives'}">Детективы</button>
    </div>
    ${body}
    <div class="dock">
      ${S.stats.length ? '<button class="btn-text danger" data-act="stats-clear">Очистить статистику</button>' : ''}
      <button class="btn btn-ghost" data-act="go" data-arg="home">На главную</button>
    </div>
  </section>`;
};

VIEWS.rules = () => `<section class="screen prose">
  <h2 class="title">Правила игры</h2>
  <p>Все игроки, кроме шпионов, получают одно и то же секретное слово: место, фильм, предмет. Шпионы слова не знают. Мирные ищут шпионов, а шпионы пытаются понять, о чём речь, и не выдать себя.</p>
  <p>Главная особенность: шпионов может быть сколько угодно. Один, несколько, все до одного или ни одного.</p>

  <h3>Подготовка</h3>
  <ul>
    <li>Соберите от 3 до 20 игроков.</li>
    <li>Выберите режим: один телефон по кругу или у каждого свой.</li>
    <li>Выберите категорию, впишите имена и решите, сколько будет шпионов.</li>
    <li>Раздайте карты. Каждый тайком смотрит свою.</li>
  </ul>

  <h3>Как задавать вопросы</h3>
  <p>Игроки по очереди задают друг другу вопросы о секретном слове. Вопрос должен показать своим, что вы в теме, но не подсказать шпиону, о чём речь. Отвечать тоже стоит уклончиво.</p>
  <p class="ex">Слово «Пляж». Можно спросить: «Ты бы пошёл туда с детьми?» или «Там бывает шумно?»</p>
  <p>Кто ответил, тот задаёт следующий вопрос, но не тому, кто только что спросил его.</p>

  <h3>Как вычислить шпиона</h3>
  <ul>
    <li>Если кто-то кажется подозрительным, предложите голосование: поднятием рук или как вам удобно.</li>
    <li>Если все согласны, подозреваемый показывает свою карту. На одном телефоне для этого он нажимает на своё имя.</li>
    <li>Поймали шпиона — победа мирных. Ошиблись — победа шпионов.</li>
    <li>Шпион в любой момент может раскрыться и назвать слово. Угадал — шпионы побеждают, не угадал — проигрывают.</li>
    <li>Время вышло, а шпиона не нашли — побеждают шпионы.</li>
  </ul>

  <h3>Сколько шпионов</h3>
  <p>В режиме «Точно» шпионов всегда столько, сколько вы выбрали. В режиме «Случайно» их число выпадает заново в каждом раунде в пределах диапазона, хоть от нуля до всех. Сколько их, не знает никто, даже сами шпионы: каждый видит только «Вы шпион».</p>
  <p>Уровень хаоса решает, как часто случаются неожиданности. На 0% всегда один шпион, на 50% любое число выпадает одинаково часто, на 100% чаще всего шпионов нет совсем или ими оказываются все. График в настройках показывает точные шансы.</p>

  <h3>Если шпионов нет или шпионы все</h3>
  <p>Игра не подсказывает, что раунд особенный: это нужно почувствовать. Договоритесь заранее, как поступать. Например, так:</p>
  <ul>
    <li>Любой может заявить: «Шпионов нет!» Если все согласны и это правда, побеждают мирные. Если шпион всё-таки был, побеждают шпионы.</li>
    <li>Если шпионами оказались все, побеждает тот, кто первым скажет «Слова не знает никто» и окажется прав.</li>
    <li>Если время вышло, а шпионов в раунде не было, побеждают мирные.</li>
  </ul>

  <h3>Мистер Уайт</h3>
  <p>Не знает слово, но и не шпион. Он притворяется, что всё понимает. Если вместо шпиона раскроют его, побеждают шпионы. Мистер Уайт достаётся, только если после шпионов остаётся хотя бы один мирный, поэтому в раунде «все шпионы» его не будет.</p>

  <h3>Роли персонажей</h3>
  <p>Включите их в настройках, и каждый мирный получит роль, связанную со словом. Если слово «Школа», ролями могут быть учитель, директор или повар столовой. Спрашивайте и отвечайте в образе: так интереснее прятать слово. Шпион и Мистер Уайт ролей не получают.</p>
  <p>Роли есть в категориях: ${esc(ROLE_CATS)}. Если роли выключить, игра вернётся к классическому виду.</p>

  <h3>Таймер</h3>
  <p>От 1 до 15 минут на обсуждение. На одном телефоне таймер запускается сам, когда все посмотрели карты, и встаёт на паузу, пока кто-то смотрит свою. На экране ведущего его запускают вручную. Нажмите на таймер, чтобы поставить паузу.</p>

  <h3>Игра на нескольких телефонах</h3>
  <ol>
    <li>Ведущий выбирает «У каждого свой телефон», категорию, вписывает имена и создаёт игру.</li>
    <li>${NATIVE ? 'Игроки нажимают на главном экране «Подключиться к игре», сканируют QR-код ведущего и выбирают себя в списке. Можно и ввести код игры, тогда выбирают свой номер.' : 'Игроки наводят камеру на QR-код и выбирают себя в списке. Без камеры можно нажать на главной «У меня есть код игры», ввести код и выбрать свой номер.'}</li>
    <li>Каждый смотрит свою карту у себя на телефоне.</li>
    <li>Когда ведущий начинает новый раунд, все нажимают «Следующий раунд». Код раунда у всех должен совпадать с кодом у ведущего.</li>
  </ol>
  <p>${NATIVE ? 'Интернет не нужен' : 'Интернет нужен только чтобы открыть страницу'}: раздачу каждый телефон считает сам. Поэтому, если ведущий меняет настройки, игрокам нужно заново отсканировать QR-код.</p>

  <h3>Статистика</h3>
  <p>Партия попадает в статистику, когда заканчивается время раунда и вы нажимаете «Новый раунд». Там же лучшие шпионы и детективы. Статистика хранится только на этом телефоне.</p>
</section>`;

/* --- Карта поверх экрана (один телефон) --- */
function renderOverlay() {
  const root = $('#overlay');
  if (R.scan) {
    if (!root.querySelector('.scan')) {
      root.innerHTML = `<div class="overlay scan" role="dialog" aria-modal="true" aria-label="Сканер QR-кода">
        <video id="scan-video" playsinline muted autoplay></video>
        <div class="scan-frame" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
        <div class="scan-ui">
          <p class="scan-hint" id="scan-hint" aria-live="polite">Наведите камеру на QR-код на экране ведущего</p>
          <button class="btn btn-ghost" data-act="scan-close">Отмена</button>
        </div></div>`;
    }
    document.body.style.overflow = 'hidden';
    return;
  }
  if (R.alarm) {
    const deal = R.alarm === 'local' ? R.deal : hostDeal();
    const n = R.alarm === 'local' ? R.dealNames.length : S.host.g.n;
    const k = deal ? deal.spies : 1;
    const text = k === 0 ? 'Шпионов в этом раунде не было. Побеждают мирные.'
      : k === n ? 'Шпионами были все до одного. Победа за шпионами.'
      : k > 1 ? 'Шпионы побеждают.' : 'Шпион побеждает.';
    root.innerHTML = `<div class="overlay alarm" role="alertdialog" aria-modal="true" aria-labelledby="alarm-t">
      <div class="screen">
        <h2 class="alarm-title" id="alarm-t">Время вышло</h2>
        <p class="alarm-text">${text}</p>
        <div class="dock">
          <button class="btn btn-lamp" data-act="alarm-next">Новый раунд</button>
          <button class="btn btn-ghost" data-act="alarm-close">Закрыть</button>
        </div>
      </div></div>`;
    document.body.style.overflow = 'hidden';
    const b = root.querySelector('.btn-lamp'); if (b) b.focus();
    return;
  }
  if (R.card) {
    const i = R.card.who, role = R.deal.roles[i];
    root.innerHTML = `<div class="overlay card-screen" role="dialog" aria-modal="true" aria-labelledby="card-name">
      <div class="screen">
        <p class="card-for">Карта игрока</p>
        <h2 class="card-name" id="card-name">${esc(R.dealNames[i])}</h2>
        ${secretHTML(role, R.deal.word, R.deal.chars[i], false)}
        <div class="dock">
          <button class="btn btn-lamp" id="card-done" data-act="card-done" ${R.cardSeen ? '' : 'disabled'}>Скрыть и передать дальше</button>
          <button class="btn-text" data-act="card-cancel">Это не моя карта</button>
        </div>
      </div></div>`;
    document.body.style.overflow = 'hidden';
    bindSecret(root.querySelector('#secret'), () => {
      if (!R.cardSeen) { R.cardSeen = true; const b = $('#card-done'); if (b) b.disabled = false; }
    });
    const s = root.querySelector('#secret'); if (s) s.focus({ preventScroll: true });
    return;
  }
  root.innerHTML = '';
  document.body.style.overflow = '';
}
function openLocalCard(i) {
  if (R.dealing || !R.deal) return;
  R.card = { who: i };
  R.cardSeen = false;
  $('#toast').innerHTML = '';
  R.cardCancel = false;
  if (T.state === 'running') { timerPause(); R.autoPaused = true; }
  try { history.pushState(history.state, ''); R.cardPushed = true; } catch (e) { R.cardPushed = false; }
  renderOverlay();
}
function closeCard(cancel) {
  R.cardCancel = !!cancel;
  if (R.cardPushed) history.back();   // popstate вызовет finishCard
  else finishCard();
}
function finishCard() {
  if (!R.card) return;
  const i = R.card.who;
  if (R.cardSeen && !R.cardCancel) R.viewed[i] = true;
  R.card = null;
  saveLocalGame();
  renderOverlay();
  const allNow = R.viewed.every(Boolean);
  if (R.autoPaused) { R.autoPaused = false; timerStart(); }
  else if (allNow && T.state === 'idle') timerStart();
  if (V.name === 'play') render(false);
  const btn = document.querySelector(`.pl[data-arg="${i}"]`);
  if (btn) btn.focus({ preventScroll: true });
}

/* --- «Фонарик»: удерживайте карту, чтобы прочитать --- */
function bindSecret(el, onReveal) {
  if (!el || el.dataset.bound) return;
  el.dataset.bound = '1';
  const content = el.querySelector('.secret-content');
  let r = 0, raf = 0, held = false;
  const setXY = (cx, cy) => {
    const b = el.getBoundingClientRect();
    el.style.setProperty('--x', (cx === undefined ? b.width / 2 : cx - b.left) + 'px');
    el.style.setProperty('--y', (cy === undefined ? b.height / 2 : cy - b.top) + 'px');
  };
  const animTo = (to, dur) => {
    cancelAnimationFrame(raf);
    if (dur <= 0) { r = to; el.style.setProperty('--r', r + 'px'); return; }
    const from = r, t0 = performance.now();
    const step = now => {
      const t = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - t, 3);
      r = from + (to - from) * e;
      el.style.setProperty('--r', r.toFixed(1) + 'px');
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };
  const show = () => {
    if (held) return;
    held = true;
    el.classList.add('lit');
    el.setAttribute('aria-pressed', 'true');
    content.removeAttribute('aria-hidden');
    animTo(Math.hypot(el.clientWidth, el.clientHeight) * 1.15 + 80, reduceMotion() ? 0 : 420);
    onReveal();
  };
  const hide = () => {
    if (!held) return;
    held = false;
    el.classList.remove('lit');
    el.setAttribute('aria-pressed', 'false');
    content.setAttribute('aria-hidden', 'true');
    animTo(0, reduceMotion() ? 0 : 160);
  };
  el.addEventListener('pointerdown', e => {
    if (e.button !== undefined && e.button > 0) return;
    e.preventDefault();
    try { el.setPointerCapture(e.pointerId); } catch (err) { /* старые браузеры */ }
    setXY(e.clientX, e.clientY);
    show();
  });
  el.addEventListener('pointermove', e => { if (held) setXY(e.clientX, e.clientY); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => el.addEventListener(t, hide));
  el.addEventListener('contextmenu', e => e.preventDefault());
  el.addEventListener('keydown', e => {
    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
      e.preventDefault();
      if (held) hide(); else { setXY(); show(); }
    }
  });
  el.addEventListener('blur', hide);
}

/* --- Шторки, подтверждения, тосты --- */
function openSheet(html, label) {
  const root = $('#sheet');
  root.innerHTML = `<div class="sheet-wrap" data-sheet-bg><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(label || '')}"><div class="sheet-handle" aria-hidden="true"></div>${html}</div></div>`;
  const f = root.querySelector('textarea, .btn, button');
  if (f) f.focus({ preventScroll: true });
}
function closeSheet() { const root = $('#sheet'); if (root) root.innerHTML = ''; R.confirm = null; }
function confirmSheet(title, text, yes, onYes, no = 'Отмена') {
  R.confirm = onYes;
  openSheet(`<h2 class="sheet-title">${esc(title)}</h2><p class="sheet-text">${text}</p>
    <div class="dock"><button class="btn btn-lamp" data-act="confirm-yes">${esc(yes)}</button><button class="btn btn-ghost" data-act="sheet-close">${esc(no)}</button></div>`, title);
}
const HELP = {
  spies: ['Шпионы', 'Шпион не знает слово. Его задача: по вопросам и ответам догадаться, о чём речь, и не выдать себя.<br><br>В режиме «Точно» шпионов всегда столько, сколько вы выбрали. В режиме «Случайно» их число выпадает заново в каждом раунде в пределах диапазона, от нуля до всех игроков. Сколько их, не знает никто, даже сами шпионы.'],
  chaos: ['Уровень хаоса', 'Решает, как часто выпадают неожиданные раунды.<br><br>0% — всегда один шпион, как в классике.<br>50% — любое число из диапазона выпадает одинаково часто.<br>100% — чаще всего крайности: шпионов нет совсем или шпионы все.<br><br>График под ползунком показывает шансы для каждого числа шпионов.'],
  white: ['Мистер Уайт', 'Не знает слово, но и не шпион. Ему нужно делать вид, что слово он знает. Если вместо шпиона раскроют его, побеждают шпионы.<br><br>Мистер Уайт достаётся, только если после шпионов остаётся хотя бы один мирный игрок. В раунде, где шпионы все, его не будет.'],
  timer: ['Таймер', 'Время на обсуждение. На одном телефоне таймер запускается сам, когда все посмотрят свои карты, и встаёт на паузу, пока кто-то смотрит карту. Нажмите на таймер, чтобы поставить паузу или запустить его вручную.<br><br>Время вышло — побеждают шпионы. А если шпионов в раунде не было, побеждают мирные.'],
  roles: ['Роли персонажей', 'Каждый мирный игрок получает роль: кого-то, кто связан со словом. В больнице это может быть хирург или посетитель с апельсинами. Задавайте вопросы и отвечайте в образе.<br><br>Шпион и Мистер Уайт ролей не получают. Роли есть в категориях: ' + esc(ROLE_CATS) + '.'],
};
let toastT = 0;
function toast(msg) {
  const root = $('#toast');
  root.innerHTML = `<div class="toast" role="status">${esc(msg)}</div>`;
  clearTimeout(toastT);
  toastT = setTimeout(() => { root.innerHTML = ''; }, 2600);
}
async function copyText(t) {
  if (NATIVE && NATIVE.copy) { try { return !!NATIVE.copy(t); } catch (e) { /* ниже */ } }
  try { await navigator.clipboard.writeText(t); return true; } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = t; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
    ta.remove();
    return ok;
  }
}
function openCustomSheet() {
  openSheet(`<h2 class="sheet-title">Свой набор</h2>
    <p class="sheet-text">Каждое слово с новой строки, минимум 10. Набор сохранится на этом телефоне.</p>
    <label class="sr" for="custom-text">Слова</label>
    <textarea id="custom-text" placeholder="Например:&#10;Дача&#10;Офис&#10;Свадьба Лены">${esc(S.custom.join('\n'))}</textarea>
    <p class="counter" id="custom-count"></p>
    <div class="dock"><button class="btn btn-lamp" data-act="custom-done">Готово</button></div>`, 'Свой набор');
  updateCustomCount();
}
function customWordsFromText() {
  const seen = new Set();
  return ($('#custom-text').value || '').split('\n').map(s => s.trim().replace(/\s+/g, ' ')).filter(s => {
    if (!s || seen.has(s.toLowerCase())) return false;
    seen.add(s.toLowerCase());
    return true;
  }).map(s => s.slice(0, 60));
}
function updateCustomCount() {
  const el = $('#custom-count');
  if (!el) return;
  const k = customWordsFromText().length;
  el.textContent = k < 10 ? `${k} ${plural(k, 'слово', 'слова', 'слов')}, нужно ещё ${10 - k}` : `${k} ${plural(k, 'слово', 'слова', 'слов')}`;
  el.classList.toggle('low', k < 10);
}

/* --- Раздача на одном телефоне переживает перезагрузку страницы --- */
function saveLocalGame() {
  if (!R.deal) { S.localGame = null; save(); return; }
  const left = T.state === 'running' ? Math.max(0, (T.endsAt - Date.now()) / 1000) : T.left;
  S.localGame = { deal: R.deal, names: R.dealNames, cat: R.dealCat, timer: R.dealTimer, viewed: R.viewed, left: T.owner === 'local' ? left : R.dealTimer * 60, at: Date.now() };
  save();
}
function restoreLocalGame() {
  const lg = S.localGame;
  if (!lg || !lg.deal || !Array.isArray(lg.names)) return;
  R.deal = lg.deal; R.dealNames = lg.names; R.dealCat = lg.cat; R.dealTimer = lg.timer;
  R.viewed = Array.isArray(lg.viewed) ? lg.viewed : lg.names.map(() => false);
  timerSet(lg.timer, 'local');
  const left = clamp(+lg.left || 0, 0, T.total);
  if (left < T.total) { T.left = left; T.state = left > 0 ? 'paused' : 'done'; }
}
window.addEventListener('pagehide', () => { if (T.owner === 'local' && R.deal) saveLocalGame(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && T.owner === 'local' && R.deal) saveLocalGame(); });

/* --- Действия --- */
function startLocalDeal() {
  normalizeSettings();
  S.localRound++;
  save();
  const names = uniqueNames(S.names);
  const g = { seed: S.localSeed, n: names.length, cat: S.cat, custom: S.custom, spies: { ...S.spies }, white: S.white, rolesOn: S.rolesOn && catHasRoles(S.cat) };
  R.deal = dealRound(g, S.localRound);
  R.dealNames = names;
  R.dealCat = S.cat;
  R.dealTimer = S.timer;
  R.viewed = names.map(() => false);
  R.autoPaused = false;
  timerSet(S.timer, 'local');
  saveLocalGame();
  R.dealing = true;
  clearTimeout(R.dealT);
  R.dealT = setTimeout(() => {
    R.dealing = false;
    if (V.name === 'play') { render(false); toast('Карты розданы. Удачного раунда'); }
  }, reduceMotion() ? 60 : 900);
}
function validateSetup() {
  if (S.names.length < MIN_PLAYERS) { toast('Нужно хотя бы 3 игрока'); return false; }
  if (S.cat === CUSTOM && S.custom.length < 10) { openCustomSheet(); toast('В своём наборе нужно хотя бы 10 слов'); return false; }
  return true;
}
const ACT = {
  back,
  go: arg => go(arg),
  feedback: () => {
    if (CONFIG.feedbackUrl && !CONFIG.feedbackEmail) { openExternal(CONFIG.feedbackUrl); return; }
    openSheet(`<h2 class="sheet-title">Отзыв</h2>
      <p class="sheet-text">Что понравилось, что сломалось, каких слов не хватает?</p>
      <label class="sr" for="fb-text">Сообщение</label>
      <textarea id="fb-text" placeholder="Ваше сообщение"></textarea>
      <div class="dock"><button class="btn btn-lamp" data-act="fb-send">Отправить</button></div>`, 'Отзыв');
  },
  'fb-send': () => {
    const t = ($('#fb-text').value || '').trim();
    if (!t) { toast('Напишите хотя бы пару слов'); return; }
    if (CONFIG.feedbackEmail) {
      openExternal('mailto:' + CONFIG.feedbackEmail + '?subject=' + encodeURIComponent(TITLE + ': отзыв') + '&body=' + encodeURIComponent(t));
      toast('Откроется почта: останется нажать «Отправить»');
    } else if (CONFIG.feedbackUrl) {
      openExternal(CONFIG.feedbackUrl);
    }
    closeSheet();
  },
  more: () => {
    const items = CONFIG.moreGames.map(gm => `<a href="${esc(gm.url)}" target="_blank" rel="noopener">${esc(gm.name)}${gm.description ? `<span>${esc(gm.description)}</span>` : ''}</a>`).join('');
    openSheet(`<h2 class="sheet-title">Ещё игры для компании</h2><div class="games-list">${items}</div>
      <div class="dock"><button class="btn btn-ghost" data-act="sheet-close">Закрыть</button></div>`, 'Ещё игры');
  },
  mode: arg => go('cat', { flow: arg }),
  cat: arg => {
    if (arg === 'custom') { S.cat = CUSTOM; save(); render(false); openCustomSheet(); return; }
    S.cat = +arg; save(); render(false);
  },
  'cat-next': arg => {
    if (S.cat === CUSTOM && S.custom.length < 10) { openCustomSheet(); toast('В своём наборе нужно хотя бы 10 слов'); return; }
    go('setup', { flow: arg || 'local' });
  },
  'custom-done': () => {
    const words = customWordsFromText();
    S.custom = words;
    save();
    if (words.length < 10) { updateCustomCount(); toast('Нужно хотя бы 10 слов'); return; }
    closeSheet();
    render(false);
    toast('Набор сохранён');
  },
  'go-cat': arg => go('cat', { flow: arg || 'local' }),
  'name-add': () => {
    if (S.names.length >= MAX_PLAYERS) return;
    S.names.push('');
    normalizeSettings(); save(); render(false);
    const inp = document.querySelector(`[data-name="${S.names.length - 1}"]`);
    if (inp) inp.focus();
  },
  'name-del': arg => {
    if (S.names.length <= MIN_PLAYERS) { toast('Нужно хотя бы 3 игрока'); return; }
    S.names.splice(+arg, 1);
    normalizeSettings(); save(); render(false);
  },
  'spy-mode': arg => { S.spies.random = arg === 'random'; save(); render(false); },
  step: arg => {
    const [key, d] = arg.split(':');
    const delta = +d, n = S.names.length, sp = S.spies;
    if (key === 'fixed') sp.fixed = clamp(sp.fixed + delta, 0, n);
    if (key === 'min') sp.min = clamp(sp.min + delta, 0, sp.maxAll ? n : sp.max);
    if (key === 'max') { const v = clamp((sp.maxAll ? n : sp.max) + delta, sp.min, n); sp.max = v; sp.maxAll = v === n; }
    if (key === 'white') S.white = clamp(S.white + delta, 0, Math.min(MAX_WHITE, n - 1));
    if (key === 'timer') S.timer = clamp(S.timer + delta, 1, 15);
    save(); render(false);
  },
  help: arg => { const h = HELP[arg]; if (h) openSheet(`<h2 class="sheet-title">${h[0]}</h2><p class="sheet-text">${h[1]}</p><div class="dock"><button class="btn btn-lamp" data-act="sheet-close">Понятно</button></div>`, h[0]); },
  'sheet-close': () => closeSheet(),
  'confirm-yes': () => { const fn = R.confirm; closeSheet(); if (fn) fn(); },
  'setup-go': arg => {
    if (!validateSetup()) return;
    if (arg === 'host') {
      normalizeSettings();
      S.host = {
        g: { seed: newSeed(), n: S.names.length, cat: S.cat, custom: S.cat === CUSTOM ? S.custom.slice() : [], spies: { ...S.spies }, white: S.white, rolesOn: S.rolesOn && catHasRoles(S.cat), timer: S.timer, names: uniqueNames(S.names) },
        round: 0, me: -1, at: Date.now(),
      };
      save();
      go('invite');
    } else {
      startLocalDeal();
      go('play');
    }
  },
  'open-card': arg => openLocalCard(+arg),
  'card-done': () => closeCard(false),
  'card-cancel': () => closeCard(true),
  redeal: () => {
    const doIt = () => { startLocalDeal(); render(false); };
    if (T.state === 'running' || T.state === 'paused') confirmSheet('Новая раздача?', 'Текущий раунд закончится, таймер начнётся заново.', 'Раздать заново', doIt);
    else doIt();
  },
  timer: () => {
    if (T.state === 'running') { timerPause(); R.autoPaused = false; if (T.owner === 'local') saveLocalGame(); }
    else if (T.state === 'idle' || T.state === 'paused') { R.autoPaused = false; timerStart(); }
  },
  'alarm-next': () => {
    if (R.alarm === 'local') {
      recordRound(R.deal, R.dealNames, R.dealCat, R.dealTimer);
      R.alarm = null; renderOverlay();
      startLocalDeal();
      if (V.name === 'play') render(false); else go('play');
    } else if (R.alarm === 'host') {
      const g = S.host.g;
      recordRound(hostDeal(), g.names, g.cat, g.timer);
      R.alarm = null; renderOverlay();
      S.host.round++; S.host.at = Date.now(); save();
      render(false);
      toast(`Раунд ${S.host.round}. Пусть все нажмут «Следующий раунд»`);
    }
  },
  'alarm-close': () => { R.alarm = null; renderOverlay(); },
  share: async () => {
    const inv = inviteText();
    if (NATIVE && NATIVE.share) { try { NATIVE.share(inv.text); return; } catch (e) { /* ниже */ } }
    if (navigator.share) {
      try { await navigator.share({ title: TITLE, text: 'Заходите в игру «' + TITLE + '»', url: inv.copy }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    toast((await copyText(inv.copy)) ? inv.copied : 'Не получилось скопировать');
  },
  'copy-link': async () => { const inv = inviteText(); toast((await copyText(inv.copy)) ? inv.copied : 'Не получилось скопировать'); },
  scan: () => openScan(),
  'scan-close': () => stopScan(),
  'host-me': arg => { S.host.me = +arg; save(); render(false); },
  'host-start': () => { if (S.host.round < 1) S.host.round = 1; S.host.at = Date.now(); save(); go('host'); },
  'host-next': () => {
    const next = S.host.round + 1;
    const code = roundCode(S.host.g.seed, next);
    confirmSheet('Начать раунд ' + next + '?', `Попросите всех нажать «Следующий раунд». У всех должен появиться код раунда <b>${code}</b>.`, 'Начать раунд', () => {
      S.host.round = next; S.host.at = Date.now(); save(); render(false);
    });
  },
  'host-qr': () => openSheet(`<h2 class="sheet-title">Позовите игроков</h2><p class="sheet-text">Новый игрок наводит камеру на код и выбирает себя в списке. По этому QR-коду он сразу попадёт в раунд ${S.host.round}. Тому, кто подключается по коду игры, нужно нажимать «Следующий раунд», пока не появится раунд ${S.host.round}.</p>${inviteBlock()}<div class="dock"><button class="btn btn-ghost" data-act="sheet-close">Закрыть</button></div>`, 'Позовите игроков'),
  'host-settings': () => confirmSheet('Изменить настройки?', 'Получится новая игра с новым QR-кодом. Игрокам нужно будет отсканировать его заново.', 'Изменить', () => go('cat', { flow: 'host' })),
  'resume-host': () => go(S.host && S.host.round > 0 ? 'host' : 'invite'),
  'resume-player': () => { if (getJoinGame()) go('player'); },
  'join-me': arg => {
    S.joined.me = +arg;
    save();
    go('player', {}, true);
  },
  'pl-next': () => { S.joined.round++; S.joined.at = Date.now(); save(); render(true); toast('Раунд ' + S.joined.round + ', код ' + roundCode(getJoinGame().seed, S.joined.round)); },
  'pl-prev': () => { if (S.joined.round > 1) { S.joined.round--; save(); render(true); } },
  'pl-who': () => { S.joined.me = -1; save(); go('join', {}, true); },
  'code-go': () => {
    const inp = $('#code-input'), err = $('#code-error');
    const raw = inp ? inp.value : '';
    if (/#g=/.test(raw)) {
      if (joinFromText(raw)) return;
      err.hidden = false;
      err.textContent = 'Ссылка на игру повреждена. Скопируйте её ещё раз целиком.';
      return;
    }
    let g;
    try { g = decodeShortCode(raw); } catch (e) {
      const len = normalizeCode(raw).length;
      err.hidden = false;
      err.textContent = len !== 15 ? `В коде 15 знаков, а сейчас ${len}. Проверьте, всё ли переписано.` : 'Код не подходит: похоже, в нём опечатка. Сверьте каждый знак с экраном ведущего.';
      if (inp) inp.focus();
      return;
    }
    attachGame(g, 'c', normalizeCode(raw));
    go(S.joined.me >= 0 ? 'player' : 'join');
  },
  'stats-tab': arg => { R.statsTab = arg; render(false); },
  'stats-clear': () => confirmSheet('Очистить статистику?', 'История партий и рейтинги удалятся с этого телефона.', 'Очистить', () => { S.stats = []; save(); render(false); }),
  'player-stats': name => {
    const r = ratings().get(name);
    if (!r) return;
    openSheet(`<h2 class="sheet-title">${esc(name)}</h2><ul class="kv">
      <li><span>Игр</span><b>${r.games}</b></li>
      <li><span>Побед шпионом</span><b>${r.winsSpy}</b></li>
      <li><span>Поражений шпионом</span><b>${r.lossSpy}</b></li>
      <li><span>Побед мирным</span><b>${r.winsCiv}</b></li>
      <li><span>Поражений мирным</span><b>${r.lossCiv}</b></li>
      <li><span>Игр Мистером Уайтом</span><b>${r.gamesWhite}</b></li>
    </ul><div class="dock"><button class="btn btn-ghost" data-act="sheet-close">Закрыть</button></div>`, name);
  },
};

/* --- Приглашение: что отправлять и копировать --- */
function inviteText() {
  const link = hostLink();
  const code = encodeShortCode(S.host.g);
  if (!NATIVE || siteUrl()) return { text: 'Заходите в игру «' + TITLE + '»: ' + link, copy: link, copied: 'Ссылка скопирована' };
  if (code) return {
    text: 'Заходите в игру «' + TITLE + '». Откройте приложение, нажмите «Подключиться к игре» и введите код: ' + code,
    copy: code, copied: 'Код скопирован',
  };
  return {
    text: 'Заходите в игру «' + TITLE + '». Скопируйте ссылку и вставьте её в приложении в поле «Подключиться к игре»: ' + link,
    copy: link, copied: 'Ссылка скопирована',
  };
}

/* --- Подключение по ссылке или QR-коду --- */
function joinFromText(text) {
  const m = String(text).match(/#g=([A-Za-z0-9_-]+)(?:&r=(\d{1,5}))?/);
  if (!m) return false;
  let g;
  try { g = decodeGame(m[1]); } catch (e) { return false; }
  attachGame(g, 'g', m[1], m[2] ? Math.max(1, +m[2]) : 0);
  go(S.joined.me >= 0 ? 'player' : 'join');
  return true;
}

/* --- Сканер QR-кода (в приложении) --- */
async function openScan() {
  if (R.scan) return;
  R.scan = { stream: null, t: 0, warned: false };
  renderOverlay();
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false,
    });
    if (!R.scan) { stream.getTracks().forEach(t => t.stop()); return; }
    R.scan.stream = stream;
    const v = $('#scan-video');
    v.srcObject = stream;
    try { await v.play(); } catch (e) { /* автозапуск видео */ }
    scanLoop(v);
  } catch (e) {
    const hint = $('#scan-hint');
    if (hint) hint.textContent = 'Нет доступа к камере. Разрешите его в настройках телефона или введите код игры.';
  }
}
function stopScan() {
  if (!R.scan) return;
  clearTimeout(R.scan.t);
  if (R.scan.stream) R.scan.stream.getTracks().forEach(t => t.stop());
  R.scan = null;
  renderOverlay();
}
async function scanLoop(v) {
  let detector = null;
  try {
    if ('BarcodeDetector' in window) {
      const f = await window.BarcodeDetector.getSupportedFormats();
      if (f.includes('qr_code')) detector = new window.BarcodeDetector({ formats: ['qr_code'] });
    }
  } catch (e) { detector = null; }
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const tick = async () => {
    if (!R.scan || !R.scan.stream) return;
    let text = null;
    if (v.readyState >= 2 && v.videoWidth) {
      try {
        if (detector) {
          const codes = await detector.detect(v);
          if (codes.length) text = codes[0].rawValue;
        } else if (typeof jsQR === 'function') {
          const k = Math.min(1, 720 / Math.max(v.videoWidth, v.videoHeight));
          const w = Math.round(v.videoWidth * k), h = Math.round(v.videoHeight * k);
          canvas.width = w; canvas.height = h;
          ctx.drawImage(v, 0, 0, w, h);
          const res = jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'attemptBoth' });
          if (res) text = res.data;
        }
      } catch (e) { text = null; }
    }
    if (!R.scan) return;
    if (text) {
      if (/#g=/.test(text)) {
        const t = text;
        stopScan();
        if (joinFromText(t)) { nativeVibrate([40]); toast('Вы в игре'); return; }
        toast('QR-код повреждён. Попросите ведущего показать его ещё раз');
        return;
      }
      if (!R.scan.warned) { R.scan.warned = true; toast('Это не QR-код игры'); }
    }
    R.scan.t = setTimeout(tick, 120);
  };
  tick();
}

/* --- Кнопка «Назад» на Android --- */
window.spyBack = function () {
  if (R.scan) { stopScan(); return true; }
  if ($('#sheet').innerHTML) { closeSheet(); return true; }
  if (R.card) { closeCard(false); return true; }
  if (R.alarm) { R.alarm = null; renderOverlay(); return true; }
  if (V.name !== 'home') { back(); return true; }
  return false;
};

/* --- События --- */
document.addEventListener('click', e => {
  const bg = e.target.closest('[data-sheet-bg]');
  if (bg && e.target === bg) { closeSheet(); return; }
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  primeAudio();
  const fn = ACT[el.dataset.act];
  if (fn) fn(el.dataset.arg, el, e);
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.name !== undefined) { S.names[+t.dataset.name] = t.value; save(); return; }
  if (t.id === 'chaos') {
    S.spies.chaos = +t.value; save();
    t.style.setProperty('--fill', t.value + '%');
    const out = $('#chaos-out'); if (out) out.textContent = t.value + '%';
    const w = $('#odds-wrap'); if (w) w.innerHTML = oddsHTML();
    return;
  }
  if (t.id === 'custom-text') { updateCustomCount(); return; }
  if (t.id === 'code-input') { const err = $('#code-error'); if (err) err.hidden = true; }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.toggle === 'roles') { S.rolesOn = t.checked; save(); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (R.scan) { stopScan(); return; }
    if ($('#sheet').innerHTML) { closeSheet(); return; }
    if (R.card) closeCard(true);
  }
  if (e.key === 'Enter' && e.target && e.target.id === 'code-input') ACT['code-go']();
  if (e.key === 'Enter' && e.target && e.target.dataset && e.target.dataset.name !== undefined) {
    const next = document.querySelector(`[data-name="${+e.target.dataset.name + 1}"]`);
    if (next) { e.preventDefault(); next.focus(); }
  }
});

/* --- Старт --- */
function viewFromHash() {
  const m = location.hash.match(/^#g=([A-Za-z0-9_-]+)(?:&r=(\d{1,5}))?/);
  if (!m) return null;
  try {
    const g = decodeGame(m[1]);
    attachGame(g, 'g', m[1], m[2] ? Math.max(1, +m[2]) : 0);
    return { name: S.joined.me >= 0 ? 'player' : 'join', p: {} };
  } catch (e) {
    return { name: 'code', p: { error: 'Ссылка на игру повреждена. Попросите ведущего показать QR-код ещё раз или введите код игры.' } };
  }
}
window.addEventListener('hashchange', () => {
  const v = viewFromHash();
  if (!v) return;
  R.joinGame = null;
  getJoinGame();
  closeSheet();
  if (R.card) { R.card = null; renderOverlay(); }
  go(v.name, v.p, true);
});
(function boot() {
  restoreLocalGame();
  const v = viewFromHash();
  if (v) V = v;
  else if (history.state && history.state.name && VIEWS[history.state.name]) V = { name: history.state.name, p: history.state.p || {} };
  try { history.replaceState({ name: V.name, p: V.p }, '', PLAYER_VIEWS.includes(V.name) ? playerUrl() : location.href.split('#')[0]); } catch (e) { /* без истории */ }
  render(true);
})();
