#!/usr/bin/env node
/* Durchsicht der zweiten Kampagne „Die Raben vom Untersberg“:
   nimmt von jedem Dialogschritt jedes Ereignisses einen Screenshot auf, so wie er im Spiel aussieht
   (Handy hochkant, Dialogfenster, dahinter die Karte), und schreibt dazu daten.json für die Seite index.html.

   Aufruf:  node aufnehmen.js            alle Kapitel (je Kapitel ein eigener Prozess, höchstens 4 zugleich)
            node aufnehmen.js 2 5        nur diese Kapitel neu aufnehmen (0 = Prolog … 7 = Finale), danach neu zusammenbauen
            node aufnehmen.js --bauen    nichts aufnehmen, nur aus den vorhandenen Teilen neu zusammenbauen
   Umgebung: AUS=<Ausgabeordner>  (Standard: <Temp>/durchsicht)   ZW=<Ordner für Zwischenstände, Standard: <AUS>-zwischen>
             JOBS=<gleichzeitige Prozesse, Standard 4>

   Ausgabe im Ordner AUS:  index.html (Kopie), daten.json, bilder/<id>.webp
   Zwischenstände in ZW:   roh/<id>.png, teile/kapitel-<m>.json
   Am Spiel selbst wird nichts geändert; die Lage auf der Karte wird nur im Browser nachgestellt. */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const { spawn, spawnSync } = require('child_process');

const HIER = __dirname;
const SPIEL = path.resolve(HIER, '..', '..', '..', 'heroes-of-chiemgau');
const AUS = path.resolve(process.env.AUS || path.join(os.tmpdir(), 'durchsicht'));
const ZW = path.resolve(process.env.ZW || AUS + '-zwischen');   /* Zwischenstände neben der Ausgabe, damit im Ausgabeordner nur liegt, was veröffentlicht wird */
const ROH = path.join(ZW, 'roh'), TEILE = path.join(ZW, 'teile'), BILDER = path.join(AUS, 'bilder');
const C = 'raben';

/* ------------------------------------------------------------------ */
/* Beschreibungen „wann“ in einfachen Worten (von Hand; fehlt ein Eintrag, baut wannAuto() einen Satz) */
const WANN = {
  '0:start': 'Zu Beginn des Kapitels',
  '0:enzian': 'Wenn Paracelsus die Enzianwurzel aufhebt',
  '0:marmor': 'Wenn Paracelsus den Untersberger Marmor aufhebt',
  '0:fenja': 'Wenn Paracelsus neben Fenja steht (vor dem Kampf)',
  '0:sieg': 'Sobald alle drei Zutaten beisammen sind (Sieg)',
  '1:start': 'Zu Beginn des Kapitels',
  '1:stefan': 'Am Morgen von Tag 2',
  '1:zuzanne': 'Wenn Juli neben Zuzanne steht (vor dem Kampf)',
  '1:loni': 'Wenn Juli neben Loni steht (vor dem Kampf)',
  '1:fenja': 'Wenn Juli neben Fenja steht (vor dem Kampf)',
  '1:saege': 'Bei jedem Sägewerk, das Juli zum ersten Mal besetzt (der Wald ringsum fällt)',
  '1:julebaer': 'Beim vierten besetzten Sägewerk',
  '1:sieg': 'Wenn alle sechs Sägewerke zugleich besetzt sind (Sieg)',
  '2:start': 'Zu Beginn des Kapitels',
  '2:raben': 'Wenn sich die Raben vom Untersberg Lina anschließen',
  '2:taub': 'Wenn Lina nah an Juli herankommt (höchstens 4 Felder)',
  '2:taub2': 'Wenn Lina erst nah an Juli herankommt, nachdem das Heer der Gräfin schon in Sicht war',
  '2:kreuz': 'Wenn Lina vor Tag 3 das Gipfelkreuz am Hochthron besucht',
  '2:heer': 'Am Morgen von Tag 3',
  '2:sieg': 'Wenn Lina Juli besiegt (Sieg)',
  '3:start': 'Zu Beginn des Kapitels',
  '3:fenjavorn': 'Wette: sobald Fenja zwei Sägewerke Vorsprung hat (nur wenn Zuzanne nicht schon vorher so vorn lag)',
  '3:zuzannevorn': 'Wette: sobald Zuzanne zwei Sägewerke Vorsprung hat (nur wenn Fenja nicht schon vorher so vorn lag)',
  '3:gleich': 'Wette: beim ersten Gleichstand ab zwei zu zwei',
  '3:heer': 'Beim fünften eroberten Sägewerk',
  '3:zehnF': 'Sobald zehn Sägewerke gehalten werden – Fenja führt, alle drei Elfen stehen auf der Karte',
  '3:zehnZ': 'Sobald zehn Sägewerke gehalten werden – Zuzanne führt, alle drei Elfen stehen auf der Karte',
  '3:zehnG': 'Sobald zehn Sägewerke gehalten werden – Gleichstand, alle drei Elfen stehen auf der Karte',
  '3:zehnNurZ': 'Sobald zehn Sägewerke gehalten werden – Fenja ist gefallen, Zuzanne und Loni stehen noch',
  '3:zehnNurF': 'Sobald zehn Sägewerke gehalten werden – Zuzanne ist gefallen, Fenja und Loni stehen noch',
  '3:zehnNurL': 'Sobald zehn Sägewerke gehalten werden – nur Loni steht noch',
  '3:zehnOhneL': 'Sobald zehn Sägewerke gehalten werden – Loni ist gefallen; es spricht, wer das Sägewerk gerade holt',
  '3:letztes': 'Wette: alle vierzehn Sägewerke geholt, Gleichstand',
  '3:letztesF': 'Wette: alle vierzehn Sägewerke geholt, Fenja liegt vorn',
  '3:letztesZ': 'Wette: alle vierzehn Sägewerke geholt, Zuzanne liegt vorn',
  '3:sieg': 'Wenn Bad Reichenhall erobert ist (Sieg)',
  '4:start': 'Zu Beginn des Kapitels',
  '4:hall': 'Wenn Bad Reichenhall erobert wird',
  '4:loni': 'Wenn ein eigener Held neben Loni am Hochthron steht (vor dem Kampf)',
  '4:sieg': 'Beim Besuch am Hochthron, nachdem Loni besiegt ist (Sieg)',
  '5:start': 'Zu Beginn des Kapitels',
  '5:plan': 'Zu Beginn des Kapitels, gleich danach (Roland ist vor Bad Reichenhall gezogen)',
  '5:sisi': 'Wenn der Kaiser in Sicht kommt und ein eigener Held nah dran ist (höchstens 5 Felder)',
  '5:steht': 'Jedes Mal, wenn der Kaiser geschlagen wird',
  '5:olivier': 'Wenn Berchtesgaden zum ersten Mal sichtbar wird',
  '5:welle1': 'Am Morgen von Tag 4',
  '5:welle2': 'Am Morgen von Tag 8',
  '5:welle3': 'Am Morgen von Tag 12',
  '5:welle4': 'Am Morgen von Tag 18',
  '5:sieg': 'Am Morgen von Tag 22 (Sieg)',
  '6:start': 'Zu Beginn des Kapitels',
  '6:arne': 'Am Morgen von Tag 2 (nur wenn Laura noch nicht gefunden ist)',
  '6:lauraAllein': 'Beim Besuch bei Laura, wenn nur einer der beiden da ist (jedes Mal)',
  '6:laura': 'Beim Besuch bei Laura, wenn David und Julebär beide da sind',
  '6:lauraNochmal': 'Bei jedem weiteren Besuch bei Laura, solange Leo noch nicht gefunden ist',
  '6:zuLeo': 'Gleich nach Lauras Lehre',
  '6:leoWeg': 'Beim Besuch bei Leo, bevor man bei Laura war (jedes Mal)',
  '6:leoAllein': 'Beim Besuch bei Leo (nach Laura), wenn nur einer der beiden da ist (jedes Mal)',
  '6:leo': 'Beim Besuch bei Leo (nach Laura), wenn David und Julebär beide da sind',
  '6:leoNochmal': 'Bei jedem weiteren Besuch bei Leo, solange Tobis Mutter noch nicht gefunden ist',
  '6:zuMutter': 'Gleich nach Leos Lehre',
  '6:mutterWeg': 'Beim Besuch bei Tobis Mutter, bevor man bei Leo war (jedes Mal)',
  '6:mutterAllein': 'Beim Besuch bei Tobis Mutter (nach Leo), wenn nur einer der beiden da ist (jedes Mal)',
  '6:mutter': 'Beim Besuch bei Tobis Mutter (nach Leo), wenn David und Julebär beide da sind',
  '6:pass3': 'Am Morgen von Tag 4, wenn Laura noch nicht gefunden ist',
  '6:pass2': 'Am Morgen von Tag 8, wenn Leo noch nicht gefunden ist',
  '6:pass1': 'Am Morgen von Tag 11, wenn Tobis Mutter noch nicht gefunden ist',
  '6:sieg': 'Nach der Lehre der dritten Lehrmeisterin (Sieg)',
  '7:start': 'Zu Beginn des Kapitels',
  '7:freunde': 'Am Morgen von Tag 2',
  '7:sisi': 'Wenn Sisi zum ersten Mal in Sicht kommt',
  '7:stefanLos': 'Zu Beginn des Zuges von Arne und Stefan, sobald Roland und der Erzbischof beide gefallen sind',
  '7:arneLos': 'Einen Tag nach Stefans Aufbruch, zu Beginn des Zuges von Arne und Stefan',
  '7:arneAllein': 'Zu Beginn des Zuges von Arne, wenn die Paladine gefallen sind und Stefan nicht mehr auf der Karte steht',
  '7:stefanFaellt': 'Wenn Stefan vom Kaiser geschlagen wird',
  '7:arneFaellt': 'Wenn Arne vom Kaiser geschlagen wird',
  '7:letzte': 'Am Morgen ab Tag 3, sobald einer deiner Helden ein großes Heer führt (Stärke ab 50 000)',
  '7:letzteR': 'Wenn du Roland schlägst, bevor der Kaiser dein Heer entdeckt hat',
  '7:letzteT': 'Wenn du den Erzbischof schlägst, bevor der Kaiser dein Heer entdeckt hat',
  '7:vorKaiser': 'Wenn ein eigener Held neben dem Kaiser am Birnbaum steht (vor dem Kampf)',
  '7:wurzeln': 'Im Kampf gegen den Kaiser: der erste Zauber (Wurzelgriff) sitzt',
  '7:raben': 'Im Kampf gegen den Kaiser: der zweite Zauber (Rabenruf) sitzt',
  '7:bergschlaf': 'Im Kampf gegen den Kaiser: der dritte Zauber (Bergschlaf) sitzt',
  '7:verloren': 'Am Morgen, wenn dir keine Stadt mehr gehört (Niederlage)',
  '7:sieg': 'Wenn der Kaiser eingeschläfert und der Kampf gewonnen ist (Sieg, Ende der Kampagne)',
};
/* Nachgestellte Lage, wo sie sich nicht aus dem Ereignis ergibt. tag = angezeigter Spieltag (frei gewählt, plausibel);
   ziele = was in der Zielzeile steht, wenn das Ereignis im Spiel früher kommt als in der Liste;
   stand = Wette in Kapitel III: wer wie viele Sägewerke geholt hat, der Letzte der Liste hat das jüngste geholt */
const LAGE = {
  '0:enzian': { tag: 3 }, '0:marmor': { tag: 5 }, '0:fenja': { tag: 7 }, '0:sieg': { tag: 7, wie: 'take', a: 'gamsbart' },
  '1:zuzanne': { tag: 2 }, '1:loni': { tag: 6 }, '1:fenja': { tag: 8 }, '1:saege': { tag: 2 }, '1:julebaer': { tag: 6 }, '1:sieg': { tag: 10 },
  '2:raben': { tag: 2 }, '2:taub': { tag: 2 }, '2:sieg': { tag: 8 },
  '3:fenjavorn': { tag: 3, stand: [['Zuzanne', 0], ['Fenja', 2]] }, '3:zuzannevorn': { tag: 3, stand: [['Fenja', 0], ['Zuzanne', 2]] },
  '3:gleich': { tag: 4, stand: [['Zuzanne', 2], ['Fenja', 2]] }, '3:heer': { tag: 6, stand: [['Fenja', 2], ['Zuzanne', 3]] },
  '3:zehnF': { tag: 10, stand: [['Zuzanne', 4], ['Fenja', 6]] }, '3:zehnZ': { tag: 10, stand: [['Fenja', 4], ['Zuzanne', 6]] },
  '3:zehnG': { tag: 10, stand: [['Zuzanne', 5], ['Fenja', 5]] }, '3:zehnNurZ': { tag: 10, stand: [['Fenja', 4], ['Zuzanne', 6]] },
  '3:zehnNurF': { tag: 10, stand: [['Zuzanne', 4], ['Fenja', 6]] }, '3:zehnNurL': { tag: 10, stand: [['Zuzanne', 4], ['Fenja', 4], ['Loni', 2]], held: 'Loni' },
  '3:zehnOhneL': { tag: 10, stand: [['Fenja', 5], ['Zuzanne', 5]] },
  '3:letztes': { tag: 14, stand: [['Zuzanne', 7], ['Fenja', 7]] }, '3:letztesF': { tag: 14, stand: [['Zuzanne', 6], ['Fenja', 8]] },
  '3:letztesZ': { tag: 14, stand: [['Fenja', 6], ['Zuzanne', 8]] }, '3:sieg': { tag: 16, stand: [['Fenja', 6], ['Zuzanne', 8]], nurStand: 1 },
  '4:hall': { tag: 4, held: 'Sisi' }, '4:loni': { tag: 8, held: 'Sisi' }, '4:sieg': { tag: 8, held: 'Sisi' },
  '5:sisi': { tag: 3, held: 'Sisi' }, '5:steht': { tag: 5, held: 'Sisi' }, '5:olivier': { tag: 2 },
  '6:lauraAllein': { tag: 3 }, '6:laura': { tag: 3 }, '6:zuLeo': { tag: 3, beide: 1 }, '6:lauraNochmal': { tag: 4 },
  '6:leoWeg': { tag: 2, ziele: ['laura'] }, '6:leoAllein': { tag: 6 }, '6:leo': { tag: 6 }, '6:zuMutter': { tag: 6, beide: 1 }, '6:leoNochmal': { tag: 7 },
  '6:mutterWeg': { tag: 2, ziele: ['laura'] }, '6:mutterAllein': { tag: 9 }, '6:mutter': { tag: 9 }, '6:sieg': { tag: 9, wie: 'visit', obj: 'Tobis Mutter', beide: 1 },
  '7:sisi': { tag: 4 }, '7:stefanLos': { tag: 8 }, '7:arneLos': { tag: 9 }, '7:arneAllein': { tag: 8 }, '7:stefanFaellt': { tag: 9 }, '7:arneFaellt': { tag: 10 },
  '7:vorKaiser': { tag: 10 }, '7:wurzeln': { tag: 10, wie: 'meet', hero: 'Der Kaiser' }, '7:raben': { tag: 10, wie: 'meet', hero: 'Der Kaiser' },
  '7:bergschlaf': { tag: 10, wie: 'meet', hero: 'Der Kaiser' }, '7:verloren': { tag: 12 }, '7:sieg': { tag: 10 },
};

/* ------------------------------------------------------------------ */
const slug = s => String(s).replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/Ä/g, 'Ae').replace(/Ö/g, 'Oe').replace(/Ü/g, 'Ue').replace(/ß/g, 'ss').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '');
const idOf = (m, a, b) => ['k' + m, slug(a), slug(b)].filter(x => x !== '').join('-');
const ohneEmoji = s => String(s || '').replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').trim();
const liste = a => { a = [].concat(a); return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' und ' + a[a.length - 1]; };
const ZAUBER = { wurzel: 'Wurzelgriff', rabenruf: 'Rabenruf', schlaf: 'Bergschlaf' };

/* Ersatz, falls WANN keinen Eintrag hat (neue Ereignisse nach einem Umbau der Kampagne) */
function wannAuto(e, M) {
  const P = p => (M.pl[p] && (M.pl[p].name || M.pl[p].hero)) || 'Partei ' + p;
  let t = {
    start: 'Zu Beginn des Kapitels', day: e.keineStadt ? 'Am Morgen, wenn dir keine Stadt mehr gehört' : 'Am Morgen von Tag ' + (e.day || '?'),
    meet: 'Wenn ein eigener Held neben ' + e.hero + ' steht (vor dem Kampf)', beat: 'Wenn ' + e.hero + (e.von ? ' von ' + e.von : '') + ' geschlagen wird',
    see: e.town ? 'Wenn ' + e.town + ' zum ersten Mal sichtbar wird' : 'Wenn ' + e.hero + ' in Sicht kommt' + (e.r ? ' (höchstens ' + e.r + ' Felder entfernt)' : ''),
    visit: 'Beim Besuch: ' + (e.obj || 'ein Ort'), town: 'Wenn ' + e.town + ' erobert wird', take: 'Wenn der Gegenstand „' + e.a + '“ aufgehoben wird',
    have: 'Sobald alle gesuchten Gegenstände beisammen sind', mine: e.count ? 'Beim ' + e.count + '. besetzten Bergwerk/Sägewerk' : 'Bei jedem neu besetzten Bergwerk/Sägewerk',
    hold: 'Wenn alle Bergwerke/Sägewerke dieser Art zugleich besetzt sind', wette: 'Zwischenstand der Wette', zug: 'Zu Beginn des Zuges von ' + P(e.p),
    kzauber: 'Im Kampf gegen den Kaiser: Zauber Nummer ' + (e.n || 1) + ' sitzt', join: 'Wenn sich Kreaturen anschließen',
  }[e.on] || 'Ereignis „' + e.on + '“';
  if (e.after) t += ', erst nach „' + e.after + '“'; if (e.before) t += ', nur vor „' + e.before + '“';
  if (e.win) t += ' (Sieg)'; if (e.lose) t += ' (Niederlage)';
  return t;
}
const wannVon = (m, e, M) => WANN[m + ':' + e.id] || wannAuto(e, M);
function bedingung(st) {   // nurDa / nurWeg in Worten
  const z = [];
  if (st.nurDa) { const a = [].concat(st.nurDa); z.push('nur wenn ' + liste(a) + ' noch auf der Karte ' + (a.length > 1 ? 'stehen' : 'steht')); }
  if (st.nurWeg) { const a = [].concat(st.nurWeg); z.push('nur wenn ' + (a.length > 1 ? 'weder ' + a.join(' noch ') + ' noch auf der Karte stehen' : a[0] + ' nicht mehr auf der Karte steht')); }
  return z.join(', ');
}

/* ------------------------------------------------------------------ */
/* Mini-Webserver für das Spiel (wie tests/run.js) */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.m4a': 'audio/mp4' };
function serve(root) {
  return new Promise(res => {
    const s = http.createServer((q, r) => {
      let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
      const f = path.join(root, p);
      if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
      r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(r);
    });
    s.listen(0, '127.0.0.1', () => res(s));
  });
}

/* ------------------------------------------------------------------ */
/* Läuft im Browser: Helfer, die die Lage auf der Karte nachstellen. Nichts davon gehört zum Spiel. */
function seitenHelfer() {
  const D = window.__D = { undo: [], tag: 1, stumm: {}, ziele: [], gefaellt: {}, fertig: true };
  const held = n => G.heroes.find(h => baseName(h.name) === n);
  D.bis = async (f, ms) => { const t0 = performance.now(); while (performance.now() - t0 < (ms || 8000)) { if (f()) return true; await sleep(50); } return !!f(); };
  /* Kartenbild fertig: alle Kacheln da, kein Streifenaufbau, kein vorläufiges Bild, Symbole umrandet (wie in tests/run.js) */
  D.karteFertig = async () => { let v = -1, ruhig = 0; for (let i = 0; i < 160 && ruhig < 8; i++) { if (!UI.pendingChunks && !LJ && layer && !layer.fb && !pwPri.length && UI.chv === v && layer.key === layerKey()) ruhig++; else ruhig = 0; v = UI.chv; await sleep(50); } return ruhig >= 8; };
  D.bilderFertig = async () => { const alle = () => [...document.querySelectorAll('#modal img, #toasts img, #mhud img, #mact img')]; await D.bis(() => alle().every(i => i.complete && i.naturalWidth > 0), 10000); return alle().filter(i => !(i.complete && i.naturalWidth > 0)).map(i => i.getAttribute('src')); };
  D.neu = () => { layer = null; UI.fogv = (UI.fogv | 0) + 1; UI.lastSig = null; try { renderSide(); } catch (e) { } try { renderMobile(); } catch (e) { } };
  /* freies begehbares Feld im Abstand rmin..rmax um x,y – möglichst das, das „von“ zu Fuß am schnellsten erreicht */
  D.frei = (x, y, rmin, rmax, von) => {
    let P = null; try { if (von) P = findPaths(von, true); } catch (e) { }
    let best = -1, bd = Infinity;
    for (let yy = y - rmax; yy <= y + rmax; yy++) for (let xx = x - rmax; xx <= x + rmax; xx++) {
      if (!inMap(xx, yy)) continue; const d = Math.max(Math.abs(xx - x), Math.abs(yy - y)); if (d < rmin || d > rmax) continue;
      const i = idx(xx, yy), hh = heroAt(i); if (!TER[G.terr[i]].p || objAt(i) || (hh && hh !== von)) continue;
      const w = (P && isFinite(P.dist[i]) && P.dist[i] < 1e8 ? P.dist[i] : 1e6 + Math.hypot(xx - (von ? von.x : x), yy - (von ? von.y : y)) * 100) + d * 0.01;
      if (w < bd) { bd = w; best = i; }
    }
    return best;
  };
  D.setz = (h, i) => { if (!h || i < 0) return false; const x0 = h.x, y0 = h.y; D.undo.push(() => { h.x = x0; h.y = y0; }); h.x = i % G.W; h.y = (i / G.W) | 0; delete h.ax; delete h.ay; reveal(ME(), h.x, h.y, 5); if (h.owner === ME()) UI.sel = h.id; centerOn(h.x, h.y); return true; };
  D.neben = (h, t, rmin, rmax) => D.setz(h, D.frei(t.x, t.y, rmin || 1, rmax || 1, h) >= 0 ? D.frei(t.x, t.y, rmin || 1, rmax || 1, h) : D.frei(t.x, t.y, 1, 3, h));
  D.wegHeld = h => { if (!h || !G.heroes.includes(h)) return; const k = G.heroes.indexOf(h); D.undo.push(() => { if (!G.heroes.includes(h)) G.heroes.splice(Math.min(k, G.heroes.length), 0, h); }); G.heroes = G.heroes.filter(x => x !== h); };
  D.wegObj = (o, bleibt) => { if (!o || !G.objs.includes(o)) return; if (!bleibt) D.undo.push(() => { if (!G.objs.includes(o)) G.objs.push(o); }); G.objs = G.objs.filter(x => x !== o); };
  D.waechterWeg = (t, bleibt) => { for (const o of G.objs.filter(o => o.type === 'mon' && Math.max(Math.abs(o.x - t.x), Math.abs(o.y - t.y)) <= 2)) D.wegObj(o, bleibt); };
  D.zurueck = () => { while (D.undo.length) { try { D.undo.pop()(); } catch (e) { } } };
  D.minen = kind => { const p = D.p0; return G.objs.filter(o => o.type === 'mine' && (!kind || o.kind === kind)).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)); };
  /* die ersten n Minen gehören dem Spieler; wer[k] = wer die k-te geholt hat */
  D.minenStand = (kind, n, wer) => {
    const os = D.minen(kind), v = G.camp.vars = G.camp.vars || {}, alt = { own: os.map(o => o.owner), capBy: v.capBy, cap: v.cap };
    D.undo.push(() => { os.forEach((o, k) => o.owner = alt.own[k]); v.capBy = alt.capBy; v.cap = alt.cap; });
    v.capBy = {}; v.cap = []; os.forEach((o, k) => { if (k < n) { o.owner = ME(); v.cap.push(o.id); if (wer && wer[k]) v.capBy[o.id] = wer[k]; } });
    const M = campM(); for (const s of M.ev) if (s.on === 'mine' && s.each && s.fell) os.forEach((o, k) => { if (k < n && !D.gefaellt[o.id]) { D.gefaellt[o.id] = 1; campFell(o.x, o.y, s.fell); } });   /* Kapitel I: der Wald um jedes besetzte Sägewerk fällt */
    return os;
  };
  /* Wirkungen eines Ereignisses vor dem Dialog, wie in campEv (ohne Bezahlen, Geschenke, Sieg) */
  D.wirk = async e => {
    const M = campM(), ox = M.rect ? M.rect[0] : 0, oy = M.rect ? M.rect[1] : 0;
    for (const i of e.wake || []) if (G.players[i]) delete G.players[i].hold;
    for (const s of e.set || []) { const o = G.objs.find(x => x.name === s.name); if (o) { Object.assign(o, s); for (const k in s) if (s[k] == null) delete o[k]; } }
    if (e.fell && e.fellAt) campFell(e.fellAt[0] - ox, e.fellAt[1] - oy, e.fell);
    if (e.learn) for (const hh of G.heroes) if (hh.owner === ME()) for (const k of e.learn) if (!hh.spells.includes(k)) hh.spells.push(k);
    if (e.mon) for (const q of e.mon) { const i = campFree(q.at[0] - ox, q.at[1] - oy, 2); if (i >= 0) addObj({ type: 'mon', t: q.t, n: q.n, x: i % G.W, y: (i / G.W) | 0 }); }
    if (e.los) for (const L of [].concat(e.los)) { try { await campLos(L); } catch (x) { } }
  };
  /* Lage vor einem Ereignis nachstellen. o = Vorgaben aus LAGE. Liefert, was der Dialog braucht. */
  D.vor = async (i, o) => {
    o = o || {}; const M = campM(), e = M.ev[i], id = e.id || 'e' + i, g = G.camp, hin = [];
    if (o.tag) D.tag = o.tag; else if (e.on === 'day' && e.day) D.tag = e.day; G.day = D.tag;
    /* stille Tagesereignisse (ohne Dialog) nachholen, die bis zu diesem Tag gewesen wären: gefällter Wald, Ritter an den Pässen */
    for (const [k, s] of M.ev.entries()) { const sid = s.id || 'e' + k; if (s.say || s.goal || s.win || s.lose || s.on !== 'day' || s.day == null || s.day > D.tag || D.stumm[sid] || (s.fell == null && !s.mon)) continue; if (s.before && g.fired.includes(s.before)) continue; D.stumm[sid] = 1; await D.wirk(s); if (!g.fired.includes(sid)) g.fired.push(sid); }
    g.goal = (o.ziele || D.ziele).slice();
    if (e.lose) { const kz = M.ev.filter(x => x.on === 'kzauber').map(x => x.id), alt = g.fired.slice(); g.fired = g.fired.filter(x => !kz.includes(x)); D.undo.push(() => { g.fired = alt; }); }   /* wer verliert, hat den Kaiser nicht eingeschläfert */
    let says = typeof e.say === 'string' ? (M.says || {})[e.say] : e.say; says = says || [];
    /* eigener Held, um den es geht: Vorgabe, sonst der erste eigene Sprecher, sonst der Hauptheld */
    let H = o.held ? held(o.held) : null;
    if (!H) for (const st of says) { const h = st.s && held(st.s); if (h && h.owner === ME()) { H = h; break; } }
    if (!H && e.lebt) H = e.lebt.map(held).find(h => h && h.owner === ME());
    if (!H) H = held(M.pl[0].hero); if (!H || H.owner !== ME()) H = G.heroes.find(h => h.owner === ME());
    for (const n of e.fehlt || []) D.wegHeld(held(n));
    for (const n of e.tot || []) D.wegHeld(held(n));
    if (e.fehlt && e.fehlt.includes(baseName(H.name))) H = G.heroes.find(h => h.owner === ME());
    const wie = o.wie || e.on, X = held(o.hero || e.hero), obj = n => G.objs.find(x => x.name === n);
    if (wie === 'start') { const h0 = held(M.pl[0].hero) || H; centerOn(h0.x, h0.y); }   /* beim echten Start steht die Kamera auf dem Haupthelden */
    else if (wie === 'meet') { if (X) D.neben(H, X); else hin.push('Held nicht auf der Karte'); }
    else if (wie === 'beat') {
      if (!X) hin.push('Held nicht auf der Karte');
      else if (e.von) { const Y = held(e.von); if (Y) { reveal(ME(), Y.x, Y.y, 3); centerOn(Y.x, Y.y); } D.wegHeld(X); }
      else { D.neben(H, X); D.wegHeld(X); }
    }
    else if (wie === 'see' && e.town) { const t = campTown(e.town); if (t) reveal(ME(), t.x, t.y, 3); }
    else if (wie === 'see') { if (X) { D.neben(H, X, 2, Math.max(2, (e.r || 4) - 1)); reveal(ME(), X.x, X.y, 2); } }
    else if (wie === 'visit') {
      const t = obj(o.obj || e.obj); if (t) { D.neben(H, t); if (e.beide || o.beide) for (const n of M.must || []) { const h2 = held(n); if (h2 && h2 !== H) D.neben(h2, t, 1, 2); } centerOn(H.x, H.y); }
      if (e.noHero) D.wegHeld(held(e.noHero));
    }
    else if (wie === 'town') { const t = campTown(e.town); if (t) { for (const f of G.heroes.filter(f => !ally(f.owner, ME()) && Math.max(Math.abs(f.x - t.x), Math.abs(f.y - t.y)) <= 2)) D.wegHeld(f);   /* die Verteidiger sind geschlagen */
      const alt = t.owner; D.undo.push(() => { t.owner = alt; }); t.owner = ME(); D.setz(H, idx(t.x, t.y)); } }
    else if (wie === 'take') { const t = G.objs.find(x => x.type === 'art' && x.a === (o.a || e.a)); if (t) { D.waechterWeg(t, true); D.setz(H, idx(t.x, t.y)); D.wegObj(t, true); if (!H.arts.includes(t.a)) H.arts.push(t.a); D.fund = t.a; } }
    else if (wie === 'join') { const ms = G.objs.filter(x => x.type === 'mon' && (!e.t || x.t === e.t)).sort((a, b) => Math.hypot(a.x - H.x, a.y - H.y) - Math.hypot(b.x - H.x, b.y - H.y)); if (ms[0]) { D.neben(H, ms[0]); D.wegObj(ms[0], true); } }
    if (wie === 'mine' || wie === 'hold' || wie === 'wette' || o.stand) {
      const kind = e.kind || (M.wette && M.wette.kind) || 'wood'; let n, wer = null;
      if (o.stand) { wer = o.stand.flatMap(([nm, k]) => Array(k).fill(nm)); n = wer.length; const letzter = held(wer[wer.length - 1]); if (!o.held && letzter && letzter.owner === ME()) H = letzter; }
      else n = wie === 'hold' ? 99 : e.count || 1;
      const os = D.minenStand(kind, n, wer), t = os[Math.min(n, os.length) - 1];
      if (t && !o.nurStand) { D.waechterWeg(t, false); D.neben(H, t); }
    }
    if (!g.fired.includes(id)) g.fired.push(id);
    await D.wirk(e);
    says = says.map(x => { const y = Object.assign({}, x); if (M.wette && y.t) y.t = campWetteText(y.t); if (y.t) y.t = y.t.replace(/\{Held\}/g, baseName(H.name)); if (y.s) y.s = y.s.replace('{Held}', baseName(H.name)); return y; });
    D.neu();
    const fund = D.fund; D.fund = null; return { says, held: baseName(H.name), hin, tag: G.day, fund: fund ? { a: fund, n: ART[fund].n, d: artDesc(fund) } : null };
  };
  /* nach dem Dialog: Befehle, erledigte und neue Ziele wie in campEv; liefert den Zieldialog, falls einer kommt */
  D.nach = async i => {
    const M = campM(), e = M.ev[i];
    if (e.losDanach) for (const L of [].concat(e.losDanach)) { try { await campLos(L); } catch (x) { } }
    if (e.done) D.ziele = D.ziele.filter(k => !e.done.includes(k));
    let z = null;
    if (e.goal) { for (const k of e.goal) { if (!D.ziele.includes(k)) D.ziele.push(k); campRevealGoal(M, k); } G.camp.goal = D.ziele.slice(); const a = (M.goalAt || {})[e.goal[0]]; z = { goal: 1, as: e.goal.length > 1 ? 'Neue Ziele' : 'Neues Ziel', t: e.goal.map(k => campGoalFill(M.goals[k])).join('\n\n'), cam: a ? [].concat(a)[0] : null }; }
    G.camp.goal = D.ziele.slice(); D.neu(); return z;
  };
  D.sag = steps => { D.fertig = false; D.fehler = null; document.querySelectorAll('.toast').forEach(t => t.remove()); campSay(steps).then(() => { D.fertig = true; }, x => { D.fehler = String(x); D.fertig = true; }); };
  D.lies = () => { const m = document.getElementById('modal'), p = m.querySelector('.saypanel'); if (!p) return null; const ps = [...p.querySelectorAll('.saytxt p')].map(x => x.innerText.trim()), w = p.querySelector('.saywho'); return { wer: w ? w.innerText.trim() : '', text: ps.join('\n\n'), kopf: (p.querySelector('.saykopf') || {}).innerText || '', dunkel: m.classList.contains('saydunkel'), oben: m.classList.contains('saytop'), bild: !!p.querySelector('.saypic img, .saybig img'), toast: [...document.querySelectorAll('.toast')].map(t => t.innerText.trim()), hoch: p.scrollHeight > p.clientHeight + 2 }; };
}

/* ------------------------------------------------------------------ */
async function kapitel(m) {
  const { chromium } = require('playwright');
  const srv = await serve(SPIEL), url = `http://127.0.0.1:${srv.address().port}/index.html`;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 760 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
  const pg = await ctx.newPage();
  const fehler = [], probleme = [];
  pg.on('pageerror', e => fehler.push('Seitenfehler: ' + e.message));
  pg.on('response', r => { if (r.status() >= 400) fehler.push('HTTP ' + r.status() + ': ' + r.url().replace(/^https?:\/\/[^/]+/, '')); });
  await pg.goto(url); await pg.waitForFunction(() => typeof CAMP !== 'undefined' && CAMP.raben && typeof campPage === 'function');
  const M = JSON.parse(await pg.evaluate(m => JSON.stringify(CAMP.raben.ms[m]), m));
  const C0 = JSON.parse(await pg.evaluate(() => JSON.stringify(Object.assign({}, CAMP.raben, { ms: null }))));
  const nr = C0.rom[m], kap = await pg.evaluate(m => campKap('raben', m), m);
  M.ev.forEach((e, i) => { if (!e.id) e.id = 'e' + i; });
  const eintraege = [];
  const shot = async id => { await pg.screenshot({ path: path.join(ROH, id + '.png') }); return 'bilder/' + id + '.webp'; };
  const modalBereit = async () => { await pg.waitForSelector('#modal .panel'); await pg.waitForFunction(() => [...document.querySelectorAll('#modal img')].every(i => i.complete && i.naturalWidth > 0), null, { timeout: 15000 }).catch(() => probleme.push('Bilder im Fenster nicht geladen')); await pg.waitForTimeout(700); };
  /* Text eines Fensters ohne Zurück-Knopf und Leerzeilen; Knöpfe am Ende in einer Zeile */
  const modalText = () => pg.evaluate(() => { const p = document.querySelector('#modal .panel'), kn = [...p.querySelectorAll('.endbtns button, .mlist > button:not(.cmis)')].map(b => b.innerText.replace(/\s+/g, ' ').trim()); const k = p.cloneNode(true); k.querySelectorAll('.endbtns, .mlist > button:not(.cmis), .mhead, .mback').forEach(x => x.remove()); document.body.append(k); k.style.cssText = 'position:fixed;left:-9999px;top:0;width:360px'; const t = k.innerText; k.remove(); return t.split('\n').map(z => z.replace(/\s+/g, ' ').trim()).filter(z => z && !/^‹/.test(z)).join('\n') + (kn.length ? '\n' + (kn.length > 1 ? 'Knöpfe: ' : 'Knopf: ') + kn.join(' · ') : ''); });

  /* --- Kampagnen- und Kapitelseite (vor dem Start, wie aus dem Hauptmenü) --- */
  if (m === 0) {
    await pg.evaluate(() => campPage('raben')); await modalBereit();
    eintraege.push({ id: 'k0-seite-kampagne', art: 'seite', ereignis: '', wann: 'Im Hauptmenü unter „Kampagne“', wer: 'Kampagnenseite', text: ohneEmoji(await modalText()), bild: await shot('k0-seite-kampagne'), hinweis: 'Ohne Fortschritt aufgenommen; auf der Vorschau sind alle Kapitel offen.' });
  }
  await pg.evaluate(m => campMissionPage('raben', m), m); await modalBereit();
  eintraege.push({ id: `k${m}-seite-mission`, art: 'seite', ereignis: '', wann: 'Vor dem Start des Kapitels', wer: 'Kapitelseite', text: ohneEmoji(await modalText()), bild: await shot(`k${m}-seite-mission`) });

  /* --- Kapitel starten wie im Spiel (Startdialoge übersprungen), dann jeden Dialog einzeln zeigen --- */
  await pg.evaluate(async m => { UI.autoplay = true; campStart('raben', m); for (let k = 0; k < 300 && !(G && G.camp && G.camp.fired.includes('start') && !UI.busy); k++) await sleep(50); await sleep(500); UI.autoplay = false; closeModal(); }, m);
  await pg.evaluate(seitenHelfer);
  await pg.evaluate(() => { const D = __D, h = G.heroes.find(h => h.owner === ME() && baseName(h.name) === campM().pl[0].hero) || G.heroes.find(h => h.owner === ME()); D.p0 = { x: h.x, y: h.y }; G.camp.fired = ['start']; D.ziele = []; G.camp.goal = []; D.neu(); });

  /* ein Dialog (Liste von Schritten) wie im Spiel: campSay läuft ganz durch, vor jedem „Weiter“ ein Bild */
  const zeige = async (steps, machEintrag) => {
    if (!steps.length) return;
    await pg.evaluate(s => __D.sag(s), steps);
    for (let k = 0; k < steps.length; k++) {
      await pg.waitForSelector('#modal .saypanel:not([data-alt])', { timeout: 15000 });
      const dunkel = await pg.evaluate(() => document.getElementById('modal').classList.contains('saydunkel'));
      const kaputt = await pg.evaluate(() => __D.bilderFertig());
      if (!dunkel && !(await pg.evaluate(() => __D.karteFertig()))) probleme.push('Karte nicht fertig gezeichnet: Schritt ' + k);
      await pg.waitForTimeout(600);
      const dom = await pg.evaluate(() => __D.lies());
      const ein = machEintrag(steps[k], k, dom);
      if (kaputt.length) probleme.push(ein.id + ': Bild nicht geladen ' + kaputt.join(', '));
      if ((steps[k].s || steps[k].u || steps[k].img || steps[k].goal) && !dom.bild) probleme.push(ein.id + ': kein Bild im Dialog (Emoji-Ersatz?)');
      if (dom.hoch) probleme.push(ein.id + ': Dialog braucht Scrollen');
      if (ohneEmoji(dom.text).replace(/\s+/g, ' ') !== ohneEmoji(ein.text).replace(/\s+/g, ' ')) probleme.push(ein.id + ': angezeigter Text weicht ab: ' + dom.text.slice(0, 80));
      ein.bild = await shot(ein.id);
      if (dom.toast.length) ein.hinweis = [ein.hinweis, 'Meldung oben im Bild: „' + dom.toast.map(ohneEmoji).join('“, „') + '“'].filter(Boolean).join(' ');
      eintraege.push(ein);
      await pg.evaluate(() => { document.querySelector('#modal .saypanel').dataset.alt = '1'; document.querySelectorAll('.toast').forEach(t => t.remove()); document.getElementById('sayGo').click(); });
    }
    await pg.waitForFunction(() => __D.fertig, null, { timeout: 15000 });
  };
  const artVon = st => st.goal ? 'ziel' : st.brief ? 'brief' : st.img && !st.s ? 'bild' : 'dialog';
  const werVon = st => st.as || st.s || (st.u ? 'Einheit' : 'Erzähltext (ohne Namen)');

  /* gemeinsame Dialoge (says) nur einmal: beim ersten Ereignis ohne „als“; die anderen stehen dort im Hinweis */
  const kanon = {};
  for (const e of M.ev) if (typeof e.say === 'string') { const a = kanon[e.say] = kanon[e.say] || { haupt: null, alle: [] }; a.alle.push(e); if (!a.haupt && !e.als) a.haupt = e; }
  for (const k in kanon) if (!kanon[k].haupt) kanon[k].haupt = kanon[k].alle[0];
  /* Reihenfolge der Ereignisliste; nur die drei Zauber im Kaiserkampf nach ihrer Nummer (im Spiel kommen sie so) */
  const reihe = M.ev.map((e, i) => i), kz = reihe.filter(i => M.ev[i].on === 'kzauber'), kzS = kz.slice().sort((a, b) => (M.ev[a].n || 1) - (M.ev[b].n || 1));
  kz.forEach((i, k) => { reihe[i] = kzS[k]; });
  /* ein Ereignis, das nur ein neues Ziel bringt und „nach X“ kommt, folgt im Spiel sofort auf X (Kapitel VI: nach Lauras Lehre das Ziel „Suche Leo“) */
  for (const i of M.ev.map((e, i) => i).filter(i => !M.ev[i].say && M.ev[i].goal && M.ev[i].after)) { const von = reihe.indexOf(i); reihe.splice(von, 1); const nach = reihe.findIndex(j => M.ev[j].id === M.ev[i].after); reihe.splice(nach < 0 ? von : nach + 1, 0, i); }
  let quellSchritte = 0;
  for (const i of reihe) {
    const e = M.ev[i], key = m + ':' + e.id, K = typeof e.say === 'string' ? kanon[e.say] : null;
    if (K && K.haupt !== e) continue;                     /* gleicher Dialog, steht beim Hauptereignis */
    if (!e.say && !e.goal) continue;                      /* stille Ereignisse: nur Wirkung, kein Fenster (Meldungen stehen unten als Text) */
    const wann = wannVon(m, e, M);
    let auch = '';
    if (K && K.alle.length > 1) auch = 'Derselbe Dialog kommt auch: ' + K.alle.filter(x => x !== e).map(x => wannVon(m, x, M)).join('; ') + '.';
    const v = await pg.evaluate(([i, o]) => __D.vor(i, o), [i, LAGE[key] || null]);
    for (const h of v.hin) probleme.push(key + ': ' + h);
    if (v.fund) {   /* wie im Spiel: erst das Fundfenster mit Namen und Beschreibung des Gegenstands */
      await pg.evaluate(a => { document.querySelectorAll('.toast').forEach(t => t.remove()); ask(ART[a].n, artDesc(a), ['Super'], artIcon(a, 150)); }, v.fund.a);
      await modalBereit(); await pg.evaluate(() => __D.karteFertig());
      eintraege.push({ id: idOf(m, 'fund', v.fund.a), art: 'meldung', ereignis: e.id, wann: 'Wenn der Gegenstand aufgehoben wird (Fundfenster, vor dem Dialog)', wer: v.fund.n, text: ohneEmoji(v.fund.d), bild: await shot(idOf(m, 'fund', v.fund.a)) });
      await pg.evaluate(() => { const b = document.querySelector('#modal button'); if (b) b.click(); }); await pg.waitForTimeout(250); await pg.evaluate(() => closeModal());
    }
    const imKampf = e.on === 'kzauber';
    quellSchritte += v.says.length;
    await zeige(v.says, (st, k) => ({
      id: idOf(m, e.id, String(k)), art: artVon(st), ereignis: e.id, wann: [wann, bedingung(st)].filter(Boolean).join(' – '), wer: werVon(st), text: st.t, bild: null,
      hinweis: [auch, imKampf ? 'Im Spiel während des Kampfes gegen den Kaiser; der Erzähler mit Bild steht dort ebenfalls vor Schwarz.' : '', e.id === 'zehnOhneL' && st.s ? 'Hier spricht der Held, der das zehnte Sägewerk holt (im Bild: ' + v.held + ').' : '', /\{(Vorn|hinten)\}/.test(((typeof e.say === 'string' ? M.says[e.say] : e.say)[k] || {}).t || '') ? 'Die Zahlen sind der Zwischenstand der Wette und ändern sich im Spiel.' : ''].filter(Boolean).join(' ') || undefined,
    }));
    const z = await pg.evaluate(i => __D.nach(i), i);
    if (z && !(e.als)) await zeige([z], st => ({ id: idOf(m, e.id, 'ziel'), art: 'ziel', ereignis: e.id, wann: wann + ' – nach dem Dialog', wer: st.as, text: st.t, bild: null, hinweis: /\d/.test(st.t) && /\{/.test(e.goal.map(k => M.goals[k]).join('')) ? 'Zahlen im Zieltext ändern sich im Spiel.' : undefined }));
    await pg.evaluate(() => { __D.zurueck(); __D.neu(); });
  }

  /* --- weitere Dialoge der Mission, die nicht in der Ereignisliste stehen --- */
  const extra = async (name, wann, vorbereiten) => {
    const steps = M[name]; if (!steps || !steps.length) return;
    quellSchritte += steps.length;
    await pg.evaluate(vorbereiten); await pg.evaluate(() => __D.neu());
    await zeige(steps, (st, k) => ({ id: idOf(m, name, String(k)), art: artVon(st), ereignis: name, wann: [wann, bedingung(st)].filter(Boolean).join(' – '), wer: werVon(st), text: st.t, bild: null }));
    await pg.evaluate(() => { __D.zurueck(); __D.neu(); });
  };
  await extra('zuSay', 'Beim ersten Versuch, eine verschlossene Stadt zu betreten (' + Object.keys(M.towns || {}).filter(k => M.towns[k].zu).join(', ') + ')', () => { const D = __D, t = G.objs.find(o => o.type === 'town' && o.zu), h = G.heroes.find(h => h.owner === ME()); if (t && h) D.neben(h, t); });
  await extra('lateSay', 'Wenn die Frist abgelaufen ist (Morgen von Tag ' + ((M.days || 0) + 1) + ') – Niederlage', () => { G.day = campM().days + 1; });
  await extra('haltenSay', 'Wenn ' + ((M.halten || {}).stadt || 'die Stadt') + ' fällt – Niederlage', () => { const t = campTown(campM().halten.stadt), alt = t.owner; __D.undo.push(() => { t.owner = alt; }); t.owner = 1; });
  await extra('mustSay', 'Wenn ' + liste(M.must || []).replace(' und ', ' oder ') + ' fällt – Niederlage', () => { const n = campM().must[1], h = G.heroes.find(h => baseName(h.name) === n); __D.wegHeld(h); });
  for (const n of ['winSay', 'loseSay']) await extra(n, n === 'winSay' ? 'Nach dem Sieg' : 'Nach der Niederlage', () => { });

  /* --- Endbildschirme: erst Niederlage, dann Sieg (campFinish schreibt den Fortschritt wie im Spiel) --- */
  const ende = async (win, id, wann) => {
    await pg.evaluate(win => { G.over = true; if (win) campFinish(true); campEndScreen(win); }, win);
    await pg.waitForSelector('#modal .endbtns button'); await modalBereit();
    eintraege.push({ id, art: 'ende', ereignis: '', wann, wer: win ? 'Siegbildschirm' : 'Niederlagebildschirm', text: ohneEmoji(await modalText()), bild: await shot(id), hinweis: undefined });
    if (win && /nimm/.test(eintraege[eintraege.length - 1].text)) eintraege[eintraege.length - 1].hinweis = 'Stufen und Werte der Helden sind die vom Kapitelstart, im Spiel stehen dort die erspielten.';
  };
  await pg.evaluate(() => { try { histRec(); } catch (e) { } document.querySelectorAll('.toast').forEach(t => t.remove()); });
  await ende(false, `k${m}-ende-niederlage`, 'Nach einer Niederlage');
  await ende(true, `k${m}-ende-sieg`, 'Nach dem Sieg');

  /* --- Meldungen und Hinweise nur als Text --- */
  const T = (schl, wann, text, hinweis) => eintraege.push({ id: idOf(m, 'meldung', schl), art: 'meldung', ereignis: '', wann, wer: 'Meldung', text, bild: null, hinweis });
  const zuStaedte = Object.keys(M.towns || {}).filter(k => M.towns[k].zu);
  for (const k of zuStaedte) T('zu-' + k, 'Wenn man die verschlossene Stadt ' + k + ' betreten will' + (M.zuSay ? ' (ab dem zweiten Mal; beim ersten Mal kommt der Dialog)' : ''), k + ': ' + (M.towns[k].zuText || M.zuText || 'die Tore bleiben verschlossen'));
  M.ev.forEach(e => {
    for (const f of ['toast', 'miss', 'missHero', 'missAfter', 'missWho']) if (e[f]) T(e.id + '-' + f, f === 'toast' ? wannVon(m, e, M) : 'Beim Besuch (' + (e.obj || e.town || '') + '), solange die Bedingung fehlt' + (e.noHero ? ' – ' + e.noHero + ' steht noch davor' : ''), ohneEmoji(e[f]));
  });
  if (M.warnung) T('warnung', 'Auf der Kapitelseite', M.warnung, 'Steht auch im Bild der Kapitelseite.');
  if (M.ohneAnwerben) T('ohneAnwerben', 'Wenn man in einer Stadt anwerben oder bauen will', M.ohneAnwerben === 1 ? 'Hier wird nichts angeworben und nichts gebaut.' : M.ohneAnwerben);
  for (const n in M.pals || {}) T('pals-' + n, 'Wenn ' + n + ' auf diese Kreaturen trifft (Frage, ob sie sich anschließen)', 'Die Kreaturen wollen sich dir anschließen – ' + M.pals[n].why + '!');
  for (const a of M.add || []) if (a.sub) T('ort-' + a.name, 'Beschriftung, wenn man den Ort antippt', a.name + ' – ' + a.sub);
  M.pl.forEach((p, k) => { if (p.name) T('partei-' + k, 'Name einer Partei in diesem Kapitel (Held: ' + p.hero + ')', p.name); });
  if (M.zurueck) T('torwache', 'Frage vor dem Angriff auf ' + M.zurueck.stadt + ', solange ' + M.zurueck.hero + ' am Tor steht', M.zurueck.hero + ' vor ' + M.zurueck.stadt + ': ' + M.zurueck.hero + ' bewacht das Tor – an ihm muss vorbei, wer die Stadt angreift.', 'Angriffsfrage des Spiels, hier nur als Text.');
  if (M.kaiser) {
    const seq = M.kaiser.seq.map(k => ZAUBER[k] || k);
    T('kampf-mana', 'Kampfprotokoll gegen den Kaiser, zu Beginn jeder Runde', 'Der Birnbaum füllt dein Mana auf.');
    T('kampf-auf', 'Kampfprotokoll gegen den Kaiser, zu Beginn jeder Runde', 'Ein gefallener Trupp des Kaisers steht wieder auf. / 2 gefallene Trupps des Kaisers stehen wieder auf.');
    T('kampf-selbst', 'Kampfprotokoll, wenn Wurzelgriff oder Bergschlaf nicht auf den Kaiser selbst gewirkt wird', seq[0] + ' muss den Kaiser selbst treffen.');
    T('kampf-sitzt', 'Kampfprotokoll nach jedem richtigen Zauber', seq[0] + ' sitzt (1 von ' + seq.length + ').');
    T('kampf-falsch', 'Kampfprotokoll bei falscher Reihenfolge', 'Falsche Reihenfolge – erst ' + seq.join(', dann ') + '.');
    T('kampf-schlaf', 'Kampfprotokoll nach dem dritten Zauber', 'Der Kaiser schläft ein.');
  }
  if (m === 2) (C0.tavRechts || []).forEach((t, k) => T('taverne-' + k, 'In der Taverne der Bergelfen, rechte Liste (in allen Kapiteln, in denen man Elfen führt)', t));
  /* Zieltexte, die in keinem Zieldialog vorkamen */
  for (const k in M.goals || {}) if (!M.ev.some(e => (e.goal || []).includes(k))) eintraege.push({ id: idOf(m, 'ziel', k), art: 'ziel', ereignis: '', wann: 'Zielzeile oben im Bild', wer: 'Ziel', text: M.goals[k], bild: null });

  await browser.close(); srv.close();
  /* Zählung: Schritte im Quelltext (Ereignisse, gemeinsame Dialoge je einmal, Zusatzlisten) gegen aufgenommene */
  let soll = 0; const gez = new Set();
  for (const e of M.ev) { if (typeof e.say === 'string') { if (!gez.has(e.say)) { gez.add(e.say); soll += (M.says[e.say] || []).length; } } else soll += (e.say || []).length; }
  for (const n of ['zuSay', 'lateSay', 'haltenSay', 'mustSay', 'winSay', 'loseSay']) soll += (M[n] || []).length;
  const ist = eintraege.filter(x => ['dialog', 'bild', 'brief'].includes(x.art) && x.bild).length;
  const teil = { m, nr, titel: M.n, kap, eintraege, pruefung: { schritteQuelltext: soll, schritteAufgenommen: ist, zieldialoge: eintraege.filter(x => x.art === 'ziel' && x.bild).length, fehler, probleme } };
  fs.writeFileSync(path.join(TEILE, `kapitel-${m}.json`), JSON.stringify(teil, null, 1));
  console.log(`${kap}: ${eintraege.length} Einträge, ${ist}/${soll} Dialogschritte, ${fehler.length} Seitenfehler, ${probleme.length} Auffälligkeiten`);
  for (const f of fehler.concat(probleme)) console.log('   ! ' + f);
}

/* ------------------------------------------------------------------ */
/* PNG → WebP (Pillow), daten.json und index.html in den Ausgabeordner */
function bauen() {
  const teile = fs.readdirSync(TEILE).filter(f => /^kapitel-\d+\.json$/.test(f)).map(f => JSON.parse(fs.readFileSync(path.join(TEILE, f), 'utf8'))).sort((a, b) => a.m - b.m);
  const soll = new Set(teile.flatMap(t => t.eintraege.filter(e => e.bild).map(e => e.bild.replace(/^bilder\/|\.webp$/g, ''))));
  fs.mkdirSync(BILDER, { recursive: true });
  for (const f of fs.readdirSync(BILDER)) if (!soll.has(f.replace(/\.webp$/, ''))) fs.unlinkSync(path.join(BILDER, f));     /* verwaiste Bilder */
  const py = `
import sys, os
from multiprocessing import Pool
from PIL import Image
roh, ziel = sys.argv[1], sys.argv[2]
def eins(n):
    q, z = os.path.join(roh, n + '.png'), os.path.join(ziel, n + '.webp')
    if not os.path.exists(q): return n
    if os.path.exists(z) and os.path.getmtime(z) >= os.path.getmtime(q): return None
    Image.open(q).convert('RGB').save(z, 'WEBP', quality=72, method=6)
    return None
if __name__ == '__main__':
    namen = sys.stdin.read().split()
    with Pool(4) as p: fehlt = [x for x in p.map(eins, namen) if x]
    print('fehlende Rohbilder:', fehlt)
`;
  const r = spawnSync('python3', ['-c', py, ROH, BILDER], { input: [...soll].join('\n'), encoding: 'utf8' });
  process.stdout.write(r.stdout || ''); if (r.status) { process.stderr.write(r.stderr || ''); process.exit(1); }
  /* Bildmaße für width/height in der Seite */
  const daten = teile.map(t => ({ m: t.m, nr: t.nr, titel: t.titel, eintraege: t.eintraege.map(e => { const o = { id: e.id, art: e.art, ereignis: e.ereignis, wann: e.wann, wer: e.wer, text: e.text, bild: e.bild }; if (e.hinweis) o.hinweis = e.hinweis; return o; }) }));
  fs.writeFileSync(path.join(AUS, 'daten.json'), JSON.stringify(daten));
  fs.copyFileSync(path.join(HIER, 'index.html'), path.join(AUS, 'index.html'));
  /* Nachzählen */
  let n = 0, gross = 0; const arten = {};
  for (const t of daten) { const z = {}; for (const e of t.eintraege) { z[e.art] = (z[e.art] || 0) + 1; arten[e.art] = (arten[e.art] || 0) + 1; n++; } console.log(`${t.nr.padEnd(7)} ${String(t.eintraege.length).padStart(3)} Einträge  ` + Object.entries(z).map(([k, v]) => k + ' ' + v).join(', ')); }
  const da = new Set(fs.readdirSync(BILDER).map(f => f.replace(/\.webp$/, '')));
  for (const f of da) gross += fs.statSync(path.join(BILDER, f + '.webp')).size;
  const ids = daten.flatMap(t => t.eintraege.map(e => e.id)), doppelt = ids.filter((x, i) => ids.indexOf(x) !== i), schlecht = ids.filter(x => !/^[A-Za-z0-9-]+$/.test(x));
  console.log(`gesamt ${n} Einträge (${Object.entries(arten).map(([k, v]) => k + ' ' + v).join(', ')}), ${da.size} Bilder, ${(gross / 1048576).toFixed(1)} MB`);
  console.log(`fehlende Bilder: ${[...soll].filter(x => !da.has(x)).length}, verwaiste: ${[...da].filter(x => !soll.has(x)).length}, doppelte ids: ${doppelt.length}, ids mit Sonderzeichen: ${schlecht.length}`);
  console.log('Dialogschritte Quelltext/aufgenommen: ' + teile.map(t => t.pruefung.schritteQuelltext + '/' + t.pruefung.schritteAufgenommen).join(' ') + ' – Summe ' + teile.reduce((a, t) => a + t.pruefung.schritteQuelltext, 0) + '/' + teile.reduce((a, t) => a + t.pruefung.schritteAufgenommen, 0));
  const fe = teile.flatMap(t => t.pruefung.fehler.concat(t.pruefung.probleme).map(x => t.nr + ': ' + x)); console.log(fe.length ? 'Auffälligkeiten:\n  ' + fe.join('\n  ') : 'keine Seitenfehler, keine Auffälligkeiten');
}

/* ------------------------------------------------------------------ */
(async () => {
  for (const d of [AUS, ZW, ROH, TEILE, BILDER]) fs.mkdirSync(d, { recursive: true });
  const a = process.argv.slice(2);
  if (a[0] === '--kapitel') { await kapitel(+a[1]); return; }
  if (a[0] !== '--bauen') {
    const ms = a.length ? a.map(Number) : [0, 1, 2, 3, 4, 5, 6, 7], jobs = Math.max(1, Math.min(4, +process.env.JOBS || 4));
    let rot = 0;
    const lauf = () => { const m = ms.shift(); if (m == null) return Promise.resolve(); return new Promise(res => { const p = spawn(process.execPath, [__filename, '--kapitel', String(m)], { stdio: 'inherit', env: Object.assign({}, process.env, { AUS, ZW }) }); p.on('exit', c => { if (c) { rot++; console.log(`Kapitel ${m}: abgebrochen (Code ${c})`); } res(lauf()); }); }); };
    await Promise.all(Array.from({ length: jobs }, lauf));
    if (rot) { console.log(rot + ' Kapitel abgebrochen – nicht zusammengebaut.'); process.exit(1); }
  }
  bauen();
})().catch(e => { console.error(e); process.exit(1); });
