const fs = require('fs');
// Запуск: node web/tests/data.check.js web/src/data.js
const src = fs.readFileSync(process.argv[2] || require('path').join(__dirname, '..', 'src', 'data.js'), 'utf8');
const CATEGORIES = new Function(src + '; return CATEGORIES;')();
let total = 0;
for (const c of CATEGORIES) {
  const dupW = c.words.filter((w, i) => c.words.indexOf(w) !== i);
  const roleCounts = c.roles.filter(Boolean).map(r => r.length);
  const minR = roleCounts.length ? Math.min(...roleCounts) : 0;
  const maxR = roleCounts.length ? Math.max(...roleCounts) : 0;
  const missingRoles = c.hasRoles ? c.words.filter((w, i) => !c.roles[i]) : [];
  const dupRoles = c.roles.map((r, i) => r ? r.filter((x, j) => r.indexOf(x) !== j).map(x => c.words[i] + ':' + x) : []).flat();
  const commaRoles = c.roles.flat().filter(Boolean).filter(x => /^(кто|который|у кого)/.test(x));
  total += c.words.length;
  console.log(c.index, c.name, 'words', c.words.length, 'roles?', c.hasRoles, 'roles/word', minR + '-' + maxR,
    dupW.length ? 'DUPW ' + dupW : '', missingRoles.length ? 'MISSING ' + missingRoles : '', dupRoles.length ? 'DUPR ' + dupRoles : '', commaRoles.length ? 'COMMA ' + commaRoles : '');
}
console.log('total words', total);
const bad = CATEGORIES.some(c => c.words.some((w, i) => c.words.indexOf(w) !== i) || (c.hasRoles && c.words.some((w, i) => !c.roles[i])));
if (bad) { console.log('DATA PROBLEMS'); process.exitCode = 1; }
