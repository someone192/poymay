/* ------------------------------------------------------------------
   Игровой движок: случайность, число шпионов, раздача, коды игры.
   Всё детерминировано: одна и та же игра (зерно + номер раунда) даёт
   одинаковую раздачу на любом телефоне — так работает режим
   «у каждого свой телефон» без сервера.
------------------------------------------------------------------- */
const CUSTOM = 255;          // номер «своего набора» в коде игры
const MIN_PLAYERS = 3;
const MAX_PLAYERS = 20;
const MAX_WHITE = 15;
const FORMAT = 1;            // версия формата ссылки

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* --- Случайные числа --- */
function hash32(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rngFor = (...parts) => mulberry32(hash32(parts.join('|')));
function shuffled(arr, rnd) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function newSeed() {
  try {
    const a = new Uint32Array(1);
    crypto.getRandomValues(a);
    return a[0] & 0xFFFFFF;
  } catch (e) {
    return Math.floor(Math.random() * 0x1000000);
  }
}

/* --- Сколько шпионов: распределение вероятностей ---
   sp = { random, fixed, min, max, maxAll, chaos }
   Хаос 0%  — всегда «классика»: 1 шпион (или ближайшее к 1 число из диапазона).
   Хаос 50% — любое число из диапазона одинаково вероятно.
   Хаос 100% — чаще всего выпадают края диапазона: «никого» или «все».   */
function spyRange(n, sp) {
  if (!sp.random) { const k = clamp(sp.fixed, 0, n); return [k, k]; }
  const lo = clamp(sp.min, 0, n);
  const hi = clamp(sp.maxAll ? n : sp.max, lo, n);
  return [lo, hi];
}
function spyDistribution(n, sp) {
  const [lo, hi] = spyRange(n, sp);
  if (lo === hi) return [{ k: lo, p: 1 }];
  const c = clamp(sp.chaos, 0, 100) / 100;
  const k0 = clamp(1, lo, hi);
  const out = [];
  let sum = 0;
  for (let k = lo; k <= hi; k++) {
    let w;
    if (c <= 0.5) {
      const t = c / 0.5;
      w = k === k0 ? 1 : Math.pow(t, Math.abs(k - k0));
    } else {
      const u = (c - 0.5) / 0.5;
      const r = 1 - 0.85 * u;
      w = Math.pow(r, Math.min(k - lo, hi - k));
    }
    out.push({ k, p: w });
    sum += w;
  }
  out.forEach(d => { d.p /= sum; });
  return out;
}

/* --- Раздача одного раунда ---
   g = { seed, n, cat, custom, spies, white, rolesOn }
   Возвращает роли игроков: 'civ' | 'spy' | 'white'.                       */
function wordsOf(g) {
  return g.cat === CUSTOM ? (g.custom || []) : CATEGORIES[g.cat].words;
}
function wordIndexFor(seed, round, len) {
  if (!len) return 0;
  const cycle = Math.floor((round - 1) / len);
  const pos = (round - 1) % len;
  const perm = shuffled([...Array(len).keys()], rngFor(seed, cycle, 'deck', len));
  return perm[pos];
}
function roundCode(seed, round) {
  return String(100 + (hash32(seed + '|' + round + '|code') % 900));
}
function dealRound(g, round) {
  const n = g.n;
  const rnd = rngFor(g.seed, round, 'deal');
  const dist = spyDistribution(n, g.spies);
  let x = rnd(), k = dist[dist.length - 1].k;
  for (const d of dist) { if (x < d.p) { k = d.k; break; } x -= d.p; }
  const w = Math.min(g.white || 0, Math.max(0, n - k - 1));
  const order = shuffled([...Array(n).keys()], rnd);
  const roles = Array(n).fill('civ');
  order.slice(0, k).forEach(i => { roles[i] = 'spy'; });
  order.slice(k, k + w).forEach(i => { roles[i] = 'white'; });

  const words = wordsOf(g);
  const wi = wordIndexFor(g.seed, round, words.length);
  const word = words[wi] || '';

  const chars = Array(n).fill(null);
  if (g.rolesOn && g.cat !== CUSTOM) {
    const list = CATEGORIES[g.cat].roles[wi];
    if (list && list.length) {
      const sh = shuffled(list, rngFor(g.seed, round, 'chars'));
      let j = 0;
      for (let i = 0; i < n; i++) {
        if (roles[i] === 'civ') { chars[i] = sh[j % sh.length]; j++; }
      }
    }
  }
  return { round, spies: k, whites: w, roles, word, chars, code: roundCode(g.seed, round) };
}

/* --- Текст в байты: кириллица по одному байту, чтобы QR был помельче --- */
const CP_EXTRA = '«»—–’№¾½é…“”„';
function encText(s) {
  const out = [];
  for (const ch of String(s)) {
    const c = ch.codePointAt(0);
    if (c >= 0x20 && c < 0x7F) out.push(c);
    else if (c >= 0x410 && c <= 0x44F) out.push(0x80 + (c - 0x410));
    else if (c === 0x401) out.push(0xC0);
    else if (c === 0x451) out.push(0xC1);
    else if (CP_EXTRA.includes(ch)) out.push(0xC2 + CP_EXTRA.indexOf(ch));
    else out.push(0xFF, (c >> 16) & 0xFF, (c >> 8) & 0xFF, c & 0xFF);
  }
  return out;
}
function decText(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    if (b < 0x7F) s += String.fromCharCode(b);
    else if (b >= 0x80 && b <= 0xBF) s += String.fromCharCode(0x410 + (b - 0x80));
    else if (b === 0xC0) s += 'Ё';
    else if (b === 0xC1) s += 'ё';
    else if (b >= 0xC2 && b < 0xC2 + CP_EXTRA.length) s += CP_EXTRA[b - 0xC2];
    else if (b === 0xFF) {
      s += String.fromCodePoint((bytes[i + 1] << 16) | (bytes[i + 2] << 8) | bytes[i + 3]);
      i += 3;
    }
  }
  return s;
}
function toB64url(bytes) {
  let bin = '';
  bytes.forEach(b => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromB64url(s) {
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  const bin = atob(s);
  const out = [];
  for (let i = 0; i < bin.length; i++) out.push(bin.charCodeAt(i));
  return out;
}

/* --- Игра → строка для ссылки и обратно --- */
function encodeGame(g) {
  const hasNames = g.names.some((nm, i) => nm && nm !== defaultName(i));
  const hasCustom = g.cat === CUSTOM;
  const b = [
    FORMAT, (g.seed >> 16) & 0xFF, (g.seed >> 8) & 0xFF, g.seed & 0xFF,
    DATA_VERSION & 0xFF, g.cat, g.n,
    (g.spies.random ? 1 : 0) | (g.rolesOn ? 2 : 0) | (hasNames ? 4 : 0) | (hasCustom ? 8 : 0) | (g.spies.maxAll ? 16 : 0),
    g.spies.random ? g.spies.min : g.spies.fixed,
    g.spies.max, g.spies.chaos, g.white, g.timer,
  ];
  const pushText = s => {
    const t = encText(s).slice(0, 255);
    b.push(t.length, ...t);
  };
  if (hasNames) for (let i = 0; i < g.n; i++) pushText(g.names[i] || '');
  if (hasCustom) {
    const words = g.custom.slice(0, 2000);
    b.push((words.length >> 8) & 0xFF, words.length & 0xFF);
    words.forEach(pushText);
  }
  return toB64url(b);
}
function decodeGame(str) {
  const b = fromB64url(str);
  let p = 0;
  const u8 = () => { if (p >= b.length) throw new Error('short'); return b[p++]; };
  if (u8() !== FORMAT) throw new Error('format');
  const seed = (u8() << 16) | (u8() << 8) | u8();
  const dataVersion = u8();
  const cat = u8();
  const n = u8();
  const flags = u8();
  const a = u8(), max = u8(), chaos = u8(), white = u8(), timer = u8();
  const readText = () => { const len = u8(); const t = b.slice(p, p + len); p += len; return decText(t); };
  const names = [];
  for (let i = 0; i < n; i++) names.push(defaultName(i));
  if (flags & 4) for (let i = 0; i < n; i++) names[i] = readText() || defaultName(i);
  let custom = [];
  if (flags & 8) {
    const cnt = (u8() << 8) | u8();
    for (let i = 0; i < cnt; i++) custom.push(readText());
  }
  if (n < MIN_PLAYERS || n > MAX_PLAYERS) throw new Error('players');
  if (cat !== CUSTOM && !CATEGORIES[cat]) throw new Error('category');
  if (cat === CUSTOM && custom.length < 1) throw new Error('custom');
  return {
    seed, dataOk: dataVersion === (DATA_VERSION & 0xFF), cat, n, names, custom, white, timer,
    rolesOn: !!(flags & 2),
    spies: { random: !!(flags & 1), fixed: a, min: a, max, maxAll: !!(flags & 16), chaos },
  };
}

/* --- Короткий код для ввода вручную (15 знаков, без имён и своих слов) --- */
const B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const LOOKALIKE = { 'O': '0', 'I': '1', 'L': '1', 'U': 'V', 'А': 'A', 'В': 'B', 'Е': 'E', 'К': 'K', 'М': 'M', 'Н': 'H', 'О': '0', 'Р': 'P', 'С': 'C', 'Т': 'T', 'Х': 'X', 'У': 'Y', 'З': '3' };
const CODE_FIELDS = [
  ['ver', 2], ['seed', 24], ['data', 3], ['cat', 4], ['n', 5], ['random', 1], ['a', 5], ['b', 5],
  ['maxAll', 1], ['chaos', 5], ['white', 4], ['roles', 1], ['timer', 4],
];
function encodeShortCode(g) {
  if (g.cat === CUSTOM) return null;
  const v = {
    ver: 1, seed: g.seed, data: DATA_VERSION & 7, cat: g.cat, n: g.n - MIN_PLAYERS,
    random: g.spies.random ? 1 : 0, a: g.spies.random ? g.spies.min : g.spies.fixed,
    b: Math.min(g.spies.max, 31), maxAll: g.spies.maxAll ? 1 : 0, chaos: Math.round(g.spies.chaos / 5),
    white: g.white, roles: g.rolesOn ? 1 : 0, timer: g.timer - 1,
  };
  let x = 0n;
  for (const [k, bits] of CODE_FIELDS) x = (x << BigInt(bits)) | BigInt(v[k] & ((1 << bits) - 1));
  const check = BigInt(hash32(x.toString(16)) & 0x7FF);
  x = (x << 11n) | check;
  let s = '';
  for (let i = 0; i < 15; i++) { s = B32[Number(x & 31n)] + s; x >>= 5n; }
  return s.slice(0, 5) + '-' + s.slice(5, 10) + '-' + s.slice(10);
}
function normalizeCode(raw) {
  return String(raw).toUpperCase().split('').map(ch => LOOKALIKE[ch] || ch).join('').replace(/[^0-9A-Z]/g, '');
}
function decodeShortCode(raw) {
  const s = normalizeCode(raw);
  if (s.length !== 15) throw new Error('length');
  let x = 0n;
  for (const ch of s) {
    const i = B32.indexOf(ch);
    if (i < 0) throw new Error('char');
    x = (x << 5n) | BigInt(i);
  }
  const check = Number(x & 0x7FFn);
  x >>= 11n;
  if ((hash32(x.toString(16)) & 0x7FF) !== check) throw new Error('check');
  const v = {};
  for (let i = CODE_FIELDS.length - 1; i >= 0; i--) {
    const [k, bits] = CODE_FIELDS[i];
    v[k] = Number(x & BigInt((1 << bits) - 1));
    x >>= BigInt(bits);
  }
  if (v.ver !== 1) throw new Error('format');
  const n = v.n + MIN_PLAYERS;
  if (n > MAX_PLAYERS || !CATEGORIES[v.cat]) throw new Error('range');
  const names = [];
  for (let i = 0; i < n; i++) names.push(defaultName(i));
  return {
    seed: v.seed, dataOk: v.data === (DATA_VERSION & 7), cat: v.cat, n, names, custom: [],
    white: v.white, timer: v.timer + 1, rolesOn: !!v.roles,
    spies: { random: !!v.random, fixed: v.a, min: v.a, max: v.b, maxAll: !!v.maxAll, chaos: v.chaos * 5 },
  };
}

function defaultName(i) { return 'Игрок ' + (i + 1); }
function gameKey(g) { return g.seed.toString(36) + '-' + g.n + '-' + g.cat; }
