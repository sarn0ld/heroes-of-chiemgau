// Prüft nach `wrangler pages deploy`, ob die neue Version ausgeliefert wird (genutzt vom GitHub-Workflow spiel-veroeffentlichen.yml).
//   node tools/live-pruefen.js <wrangler-ausgabe> <version> [feste adresse]
// Die eindeutige Adresse der Veröffentlichung (https://<id>.heroes-of-chiemgau.pages.dev) muss die Version liefern,
// sonst Fehler. Die Hauptadresse wird nur kurz geprüft und meldet höchstens eine Warnung (Cloudflare zieht dort verzögert nach).
const fs = require('fs');
const [log, ver, haupt = 'https://heroes-of-chiemgau.pages.dev'] = process.argv.slice(2);/* dritter Wert: feste Adresse (Vorschau: development.…) */
const soll = `const APP_VER='${ver}'`;
const m = /https:\/\/[a-z0-9-]+\.heroes-of-chiemgau\.pages\.dev/.exec(fs.readFileSync(log, 'utf8'));
const warte = ms => new Promise(r => setTimeout(r, ms));
const liefert = async url => { try { const r = await fetch(url + '/?v=' + Date.now(), { headers: { 'cache-control': 'no-cache' } }); return r.ok && (await r.text()).includes(soll); } catch { return false; } };
(async () => {
  if (!m) { console.error('Adresse der Veröffentlichung nicht in der wrangler-Ausgabe gefunden'); process.exit(1); }
  let ok = false;
  for (let i = 0; i < 6 && !ok; i++) { ok = await liefert(m[0]); if (!ok) await warte(5000); }
  if (!ok) { console.error(`${m[0]} liefert nicht ${soll}`); process.exit(1); }
  console.log(`Veröffentlicht: ${m[0]} liefert APP_VER=${ver}`);
  for (let i = 0; i < 4; i++) { if (await liefert(haupt)) { console.log(haupt + ' liefert die neue Version auch schon.'); return; } await warte(5000); }
  console.log('Hinweis: Die Hauptadresse zeigt die neue Version noch nicht an, Cloudflare zieht in 1–2 Minuten nach.');
})();
