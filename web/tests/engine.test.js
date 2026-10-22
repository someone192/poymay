const fs = require('fs');
// Запуск: node web/tests/engine.test.js web/src
const dir = process.argv[2] || require('path').join(__dirname, '..', 'src');
const code = fs.readFileSync(dir + '/data.js', 'utf8') + '\n' + fs.readFileSync(dir + '/engine.js', 'utf8') +
  '\n;return {CATEGORIES, spyDistribution, dealRound, encodeGame, decodeGame, encodeShortCode, decodeShortCode, roundCode, CUSTOM, newSeed, normalizeCode};';
const E = new Function(code)();
let fails = 0;
const ok = (c, msg) => { if (!c) { fails++; console.log('FAIL', msg); } };
const fmt = d => d.map(x => x.k + ':' + (x.p * 100).toFixed(1) + '%').join(' ');

// distributions
for (const chaos of [0, 10, 25, 30, 50, 75, 100]) {
  const d = E.spyDistribution(6, { random: true, min: 0, max: 6, maxAll: true, chaos });
  const sum = d.reduce((a, x) => a + x.p, 0);
  ok(Math.abs(sum - 1) < 1e-9, 'sum ' + chaos);
  console.log('n=6 0..all chaos', chaos, fmt(d));
}
const d0 = E.spyDistribution(6, { random: true, min: 2, max: 4, maxAll: false, chaos: 0 });
console.log('range 2..4 chaos0', fmt(d0)); ok(d0.find(x=>x.k===2).p===1, 'k0 clamps to range');
const d50 = E.spyDistribution(5, { random: true, min: 0, max: 5, maxAll: true, chaos: 50 });
ok(d50.every(x => Math.abs(x.p - 1/6) < 1e-9), 'uniform at 50');
ok(E.spyDistribution(5, { random: false, fixed: 9 })[0].k === 5, 'fixed clamps to n');

// empirical check of dealRound against distribution
const g = { seed: 12345, n: 6, cat: 0, custom: [], spies: { random: true, min: 0, max: 6, maxAll: true, chaos: 30 }, white: 1, rolesOn: true };
const counts = {};
let whiteSeenWithAll = false, minCiv = 99;
for (let r = 1; r <= 20000; r++) {
  const d = E.dealRound(g, r);
  counts[d.spies] = (counts[d.spies] || 0) + 1;
  const civ = d.roles.filter(x => x === 'civ').length;
  const wh = d.roles.filter(x => x === 'white').length;
  if (d.spies === 6 && wh) whiteSeenWithAll = true;
  if (d.spies < 6) minCiv = Math.min(minCiv, civ);
  ok(d.roles.filter(x => x === 'spy').length === d.spies, 'spy count');
  if (d.spies <= 4) ok(wh === 1, 'white present when room (k=' + d.spies + ')');
  // char roles only for civs
  d.roles.forEach((role, i) => { if (role !== 'civ') ok(d.chars[i] === null, 'no char for non-civ'); });
}
console.log('empirical 20000 rounds:', Object.keys(counts).map(k => k + ':' + (counts[k] / 200).toFixed(1) + '%').join(' '));
ok(!whiteSeenWithAll, 'no white when all spies');
ok(minCiv >= 1, 'at least one civ when k<n');

// determinism
const a = JSON.stringify(E.dealRound(g, 7)), b = JSON.stringify(E.dealRound({ ...g }, 7));
ok(a === b, 'deterministic');

// words don't repeat within a cycle
const seen = new Set();
for (let r = 1; r <= E.CATEGORIES[0].words.length; r++) seen.add(E.dealRound(g, r).word);
ok(seen.size === E.CATEGORIES[0].words.length, 'no repeats within deck cycle: ' + seen.size);

// encode/decode roundtrip with names + custom words
const g2 = { seed: 0xABCDEF, n: 7, cat: E.CUSTOM, names: ['Аня', 'Борис', 'Игрок 3', 'Ёжик 🦔', 'Вика «Ки»', 'Gosha', 'Дима — ведущий'],
  custom: ['Пляж', 'Ёлка', 'Café', 'Цирк', 'Луна-парк', 'Мост', 'Река', 'Сад', 'Дом', 'Лес'], timer: 7, white: 2, rolesOn: false,
  spies: { random: true, fixed: 1, min: 1, max: 5, maxAll: false, chaos: 65 } };
const enc = E.encodeGame(g2);
const dec = E.decodeGame(enc);
console.log('payload length', enc.length, enc.slice(0, 60) + '…');
ok(dec.seed === g2.seed && dec.n === 7 && dec.cat === E.CUSTOM && dec.timer === 7 && dec.white === 2 && !dec.rolesOn, 'fields');
ok(JSON.stringify(dec.names) === JSON.stringify(g2.names), 'names ' + JSON.stringify(dec.names));
ok(JSON.stringify(dec.custom) === JSON.stringify(g2.custom), 'custom ' + JSON.stringify(dec.custom));
ok(dec.spies.random && dec.spies.min === 1 && dec.spies.max === 5 && dec.spies.chaos === 65 && !dec.spies.maxAll, 'spies');
ok(dec.dataOk, 'dataOk');
ok(JSON.stringify(E.dealRound(dec, 3)) === JSON.stringify(E.dealRound(g2, 3)), 'same deal after decode');

// short code
const g3 = { seed: 0x123456, n: 20, cat: 15, names: [], custom: [], timer: 15, white: 15, rolesOn: true,
  spies: { random: true, fixed: 0, min: 0, max: 20, maxAll: true, chaos: 100 } };
const sc = E.encodeShortCode(g3);
console.log('short code', sc);
const d3 = E.decodeShortCode(sc.toLowerCase().replace(/0/g, 'o'));
ok(d3.seed === g3.seed && d3.n === 20 && d3.cat === 15 && d3.timer === 15 && d3.white === 15 && d3.rolesOn, 'short fields');
ok(d3.spies.random && d3.spies.min === 0 && d3.spies.maxAll && d3.spies.chaos === 100, 'short spies');
ok(JSON.stringify(E.dealRound(d3, 5).roles) === JSON.stringify(E.dealRound(g3, 5).roles), 'short same deal');
// typo detection: change each char
let undetected = 0, tried = 0;
const raw = E.normalizeCode(sc);
const B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
for (let i = 0; i < raw.length; i++) for (const ch of B32) {
  if (ch === raw[i]) continue;
  tried++;
  try { E.decodeShortCode(raw.slice(0, i) + ch + raw.slice(i + 1)); undetected++; } catch (e) {}
}
console.log('single-char typos undetected', undetected, 'of', tried);
// Cyrillic lookalikes typed
const cyr = sc.replace(/A/g, 'А').replace(/K/g, 'К').replace(/M/g, 'М').replace(/E/g, 'Е');
ok(E.decodeShortCode(cyr).seed === g3.seed, 'cyrillic lookalikes');
// fixed mode code
const g4 = { ...g3, n: 3, cat: 0, white: 0, timer: 1, spies: { random: false, fixed: 3, min: 0, max: 3, maxAll: false, chaos: 30 } };
const d4 = E.decodeShortCode(E.encodeShortCode(g4));
ok(!d4.spies.random && d4.spies.fixed === 3 && d4.n === 3 && d4.timer === 1, 'fixed short');
ok(E.dealRound(d4, 1).spies === 3, 'all spies fixed');
console.log('round codes', [1,2,3,4].map(r => E.roundCode(g3.seed, r)).join(','));
console.log(fails ? fails + ' FAILURES' : 'ALL OK');
if (fails) process.exitCode = 1;
