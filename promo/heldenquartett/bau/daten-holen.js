// Liest Helden (DEF_NAMES, TRAITS) und Einheiten (U) aus dem Spiel und schreibt helden.json und einheiten.json.
// Aufruf: node promo/heldenquartett/bau/daten-holen.js   (nach Änderungen an Helden oder Einheiten im Spiel)
const fs = require('fs'), path = require('path');
const s = fs.readFileSync(path.join(__dirname, '..', '..', '..', 'heroes-of-chiemgau', 'index.html'), 'utf8');
const cut = (a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); return s.slice(i, j) };
let code = cut('const DEF_NAMES=', '// Startort') + cut('function cleanName', '/* Stadtbild') + cut('function perksOf', 'function heroPerks');
eval(code.replace(/const /g, 'var '));
const helden = {};
for (const l of [...DEF_NAMES.ally, ...DEF_NAMES.enemy, ...DEF_NAMES.austria]) {
  const p = parseName(l), k = perksOf(p.d);
  helden[p.n] = { d: p.d, list: k.list.map(t => t.replace(/[^\u0000-⿿]/g, '').replace(/‍|️/g, '').trim()) };
}
fs.writeFileSync(path.join(__dirname, 'helden.json'), JSON.stringify(helden, null, 1));
const i = s.indexOf('const U={'); let d = 0, j = i + 8;
for (; j < s.length; j++) { if (s[j] == '{') d++; else if (s[j] == '}') { d--; if (!d) break } }
let U; eval('U=' + s.slice(i + 8, j + 1));
const einheiten = {};
for (const k in U) { const u = U[k]; einheiten[k] = { n: u.n, f: u.f, tier: u.tier, att: u.att, def: u.def, min: u.min, max: u.max, hp: u.hp, spd: u.spd, hb: u.hb ? 1 : 0, boss: u.boss ? 1 : 0 } }
fs.writeFileSync(path.join(__dirname, 'einheiten.json'), JSON.stringify(einheiten, null, 1));
console.log(Object.keys(helden).length + ' Helden, ' + Object.keys(einheiten).length + ' Einheiten');
