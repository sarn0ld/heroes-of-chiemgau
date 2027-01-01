// Tests für den Online-Server (server/worker.js) – reines Node, ohne Browser und ohne Cloudflare.
// Der Speicher der Durable Objects wird nachgebildet (get/put/delete/list wie bei Cloudflare, Werte als Kopie).
//   node tests/server.js            alle Tests (~1 s)
//   node tests/server.js bericht    nur Tests, deren Name einen der Begriffe enthält
const path = require('path'), { pathToFileURL } = require('url'), assert = require('assert');

function makeStorage() {
  const m = new Map(), copy = v => v === undefined ? v : structuredClone(v);
  return {
    _m: m,
    async get(k) { if (Array.isArray(k)) { const r = new Map(); for (const x of k) if (m.has(x)) r.set(x, copy(m.get(x))); return r; } return copy(m.get(k)); },
    async put(k, v) { if (typeof k === 'object') { const e = Object.entries(k); if (e.length > 128) throw new Error('put: höchstens 128 Schlüssel'); for (const [a, b] of e) m.set(a, copy(b)); } else m.set(k, copy(v)); },
    async delete(k) { if (Array.isArray(k)) { if (k.length > 128) throw new Error('delete: höchstens 128 Schlüssel'); let n = 0; for (const x of k) n += m.delete(x) ? 1 : 0; return n; } return m.delete(k); },
    async list(o = {}) {
      let keys = [...m.keys()].sort();
      if (o.prefix) keys = keys.filter(k => k.startsWith(o.prefix));
      if (o.start) keys = keys.filter(k => k >= o.start);
      if (o.end) keys = keys.filter(k => k < o.end);
      if (o.reverse) keys.reverse();
      if (o.limit) keys = keys.slice(0, o.limit);
      return new Map(keys.map(k => [k, copy(m.get(k))]));
    },
  };
}

async function setup() {
  const mod = await import(pathToFileURL(path.join(__dirname, '..', 'server', 'worker.js')).href);
  const W = mod.default, dos = {}, pend = [], env = { REPORT_KEY: 'geheim' };
  env.GAME = { idFromName: n => n, get: n => dos[n] || (dos[n] = new mod.GameDO({ storage: makeStorage(), waitUntil: p => pend.push(p) }, env)) };
  const call = async (method, p, body) => {
    const r = await W.fetch(new Request('https://srv' + p, { method, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }), env);
    await Promise.all(pend.splice(0));
    return { status: r.status, j: await r.json().catch(() => null) };
  };
  const repStore = () => env.GAME.get('__reports__').ctx.storage;
  const newGame = (extra = {}) => call('POST', '/games', { state: '{"a":1}', cur: 0, slots: [{ name: 'Arne', human: true }, { name: 'Stefan', human: true }, { name: 'KI', human: false }], ...extra });
  return { call, env, dos, repStore, newGame };
}

const tests = [];
const T = (name, fn) => tests.push({ name, fn });

T('anlegen: Plätze, Schlüssel nur für Menschen, Namen entschärft', async ({ call }) => {
  const r = await call('POST', '/games', { state: '{}', cur: 0, slots: [{ name: '<b>Arne"', human: true }, { name: 'KI', human: false }] });
  assert.equal(r.status, 200); assert.match(r.j.id, /^[0-9a-f]{16}$/); assert.equal(r.j.version, 1);
  assert.match(r.j.tokens[0], /^[0-9a-f]{32}$/); assert.equal(r.j.tokens[1], null);
  const g = await call('GET', `/games/${r.j.id}?t=${r.j.tokens[0]}`);
  assert.equal(g.j.players[0].name, 'bArne'); assert.equal(g.j.slot, 0); assert.equal(g.j.state, '{}');
});

T('anlegen: bis zu 10 Plätze (5 gegen 5), mehr werden abgeschnitten', async ({ call }) => {
  const zehn = Array.from({ length: 10 }, (_, i) => ({ name: 'S' + i, human: true }));
  const r = await call('POST', '/games', { state: '{}', cur: 0, slots: zehn });
  assert.equal(r.status, 200); assert.equal(r.j.tokens.length, 10); assert.ok(r.j.tokens.every(t => /^[0-9a-f]{32}$/.test(t)));
  const g = await call('GET', `/games/${r.j.id}?t=${r.j.tokens[9]}`); assert.equal(g.j.slot, 9); assert.equal(g.j.players.length, 10);
  const r2 = await call('POST', '/games', { state: '{}', cur: 0, slots: [...zehn, { name: 'elf', human: true }] });
  assert.equal(r2.status, 200); assert.equal(r2.j.tokens.length, 10);
});

T('verlorene Spiele: nur das eigene Gerät, je Partie der letzte Stand, keine beendeten, Online- oder andere Berichte', async ({ call }) => {
  let n = 0; const A = m => call('POST', '/reports', { id: (++n).toString(16).padStart(16, '0'), token: 'b'.repeat(32), meta: { kind: 'abort', uid: 'geraet1', ...m } }), w = () => new Promise(r => setTimeout(r, 2));
  for (const m of [{ gid: 'a', day: 3 }, { gid: 'b', day: 5 }, { gid: 'b', kind: 'ende', day: 9 }, { gid: 'c', day: 4, uid: 'geraet2' }, { gid: 'd', kind: 'save' }, { gid: 'e', online: 'x' }, { gid: null, nur: 1, camp: 'maibaum:0' }, { gid: 'a', day: 7, scr: 'geheim' }]) { assert.equal((await A(m)).status, 200); await w(); }
  const r = await call('GET', '/reports/lost?uid=geraet1'); assert.equal(r.status, 200);
  assert.deepEqual(r.j.lost.map(x => [x.meta.gid, x.meta.day]), [['a', 7], [null, undefined]]); assert.equal(r.j.lost[0].meta.scr, undefined); assert.match(r.j.lost[0].token, /^b{32}$/);
  assert.equal((await call('GET', '/reports/lost?uid=geraet3')).j.lost.length, 0);
  for (const u of ['', '?uid=', '?uid=x', '?uid=GERAET1!']) assert.equal((await call('GET', '/reports/lost' + u)).status, 400);
  assert.equal((await call('POST', '/reports/lost?uid=geraet1', {})).status, 405); assert.equal((await call('GET', '/reports')).status, 403);
  for (let i = 0; i < 15; i++) await A({ gid: 'z' + i }); assert.equal((await call('GET', '/reports/lost?uid=geraet1')).j.lost.length, 10);
});

T('anlegen: ungültige Anfragen werden abgelehnt', async ({ call }) => {
  assert.equal((await call('POST', '/games', { state: '{}', cur: 0, slots: [{ name: 'a', human: true }] })).status, 400, 'ein Platz');
  assert.equal((await call('POST', '/games', { state: '', cur: 0, slots: [{ human: true }, { human: true }] })).status, 400, 'leerer Stand');
  assert.equal((await call('POST', '/games', { state: '{}', cur: 1, slots: [{ human: true }, { human: false }] })).status, 400, 'Computer am Zug');
  assert.equal((await call('GET', '/games')).status, 405);
  assert.equal((await call('GET', '/games/xyz')).status, 400);
  assert.equal((await call('GET', '/games/0000000000000000?t=x')).status, 404);
  assert.equal((await call('GET', '/sonstwas')).status, 404);
});

T('zug: nur wer dran ist, nur auf den aktuellen Stand; Version zählt hoch', async ({ call, newGame }) => {
  const { j: { id, tokens } } = await newGame();
  const put = (t, b) => call('PUT', `/games/${id}?t=${t}`, b);
  assert.equal((await put('falsch', { base: 1, state: 'x', cur: 1 })).status, 403, 'fremder Schlüssel');
  assert.equal((await put(tokens[1], { base: 1, state: 'x', cur: 1 })).status, 409, 'nicht dran');
  assert.equal((await put(tokens[0], { base: 0, state: 'x', cur: 1 })).status, 409, 'veralteter Stand');
  assert.equal((await put(tokens[0], { base: 1, state: 'x', cur: 2 })).status, 400, 'Computer als Nächster');
  const ok = await put(tokens[0], { base: 1, state: '{"b":2}', cur: 1 });
  assert.equal(ok.status, 200); assert.equal(ok.j.version, 2); assert.equal(ok.j.cur, 1);
  const g = await call('GET', `/games/${id}?t=${tokens[1]}&since=2`); assert.equal(g.j.unchanged, true);
  const g2 = await call('GET', `/games/${id}?t=${tokens[1]}&since=1`); assert.equal(g2.j.state, '{"b":2}');
  const end = await put(tokens[1], { base: 2, state: 'e', cur: 0, over: true }); assert.equal(end.j.over, true);
  assert.equal((await put(tokens[0], { base: 3, state: 'x', cur: 1 })).status, 409, 'nach Spielende');
});

T('geräte: beim Anlegen und mit jedem Zug, entschärft und begrenzt', async ({ call, newGame }) => {
  const dev = { app: true, dev: 'ios', m: '<script>x', uid: 'abc123', langerschluessel: 'nein', n: 5, v: 'x'.repeat(80) };
  const { j: { id, tokens } } = await newGame({ dev });
  let g = await call('GET', `/games/${id}?k=geheim`);
  assert.deepEqual(Object.keys(g.j.devs), ['0']);
  const d = g.j.devs[0]; assert.equal(d.m, 'scriptx'); assert.equal(d.uid, 'abc123'); assert.equal(d.v.length, 40);
  assert.ok(!('langerschluessel' in d) && !('n' in d), 'ungültige Felder: ' + JSON.stringify(d));
  await call('PUT', `/games/${id}?t=${tokens[0]}`, { base: 1, state: 's', cur: 1, dev: { dev: 'android', uid: 'zz9' } });
  g = await call('GET', `/games/${id}?k=geheim`); assert.equal(g.j.devs[0].uid, 'zz9');
  assert.equal((await call('GET', `/games/${id}?k=falsch`)).status, 403);
});

T('bericht: Online-Partie wird mit Gerät, Karte und Fraktionen eingetragen, Berichtskopien nicht', async ({ call, newGame }) => {
  const { j: { id } } = await newGame({ dev: { dev: 'ios', uid: 'u1' }, info: { map: 'chiemgau', ver: 'abc1234', pl: [{ f: 'kingdom', team: 0 }, { f: 'covenant', team: 1, diff: 'schwer' }, { f: '<x>', team: 99 }] } });
  await call('POST', '/games', { state: '{}', cur: 0, slots: [{ name: 'bericht', human: true }, { name: 'bericht', human: true }] });
  const r = await call('GET', '/reports?k=geheim');
  assert.equal(r.j.reports.length, 1); const m = r.j.reports[0].meta;
  assert.equal(m.kind, 'online'); assert.equal(m.online, id); assert.equal(m.uid, 'u1'); assert.equal(m.map, 'chiemgau'); assert.equal(m.ver, 'abc1234');
  assert.deepEqual(m.pl, [{ n: 'Arne', human: true, f: 'kingdom', team: 0 }, { n: 'Stefan', human: true, f: 'covenant', team: 1, diff: 'schwer' }, { n: 'KI', human: false }]);
  /* alter Client ohne Gerät und Angaben */
  await new Promise(r => setTimeout(r, 3));/* sonst dieselbe Millisekunde: Reihenfolge zufällig */ await newGame(); const r2 = await call('GET', '/reports?k=geheim'); assert.equal(r2.j.reports.length, 2); assert.equal(r2.j.reports[1].meta.map, null);
});

T('bericht: nur mit Schlüssel lesbar, Eingaben geprüft', async ({ call }) => {
  assert.equal((await call('GET', '/reports')).status, 403); assert.equal((await call('GET', '/reports?k=x')).status, 403);
  const id = 'a'.repeat(16), token = 'b'.repeat(32);
  assert.equal((await call('POST', '/reports', { id: 'kurz', token, meta: {} })).status, 400);
  assert.equal((await call('POST', '/reports', { id, token: 'x', meta: {} })).status, 400);
  assert.equal((await call('POST', '/reports', { id, token, meta: { s: 'x'.repeat(3000) } })).status, 400);
  assert.equal((await call('POST', '/reports', { id, token, meta: { kind: 'start', uid: 'u' } })).status, 200);
  const r = await call('GET', '/reports?k=geheim'); assert.equal(r.j.reports[0].meta.uid, 'u'); assert.equal(r.j.total, 1);
});

T('bericht: alte Liste wird übernommen, Reihenfolge nach Zeit, n und since', async ({ call, repStore }) => {
  const st = repStore(); const t0 = 1_790_000_000_000;
  await st.put('list', Array.from({ length: 300 }, (_, i) => ({ id: 'c'.repeat(16), token: 'd'.repeat(32), meta: { i }, t: t0 + i * 1000 })));
  await call('POST', '/reports', { id: 'a'.repeat(16), token: 'b'.repeat(32), meta: { i: 'neu' } });
  assert.equal(await st.get('list'), undefined, 'alte Liste gelöscht');
  let r = await call('GET', '/reports?k=geheim');
  assert.equal(r.j.total, 301); assert.equal(r.j.reports.length, 301);
  assert.equal(r.j.reports[0].meta.i, 0); assert.equal(r.j.reports[300].meta.i, 'neu');
  r = await call('GET', '/reports?k=geheim&n=5'); assert.deepEqual(r.j.reports.map(e => e.meta.i), [296, 297, 298, 299, 'neu']);
  r = await call('GET', `/reports?k=geheim&since=${t0 + 297000}`); assert.deepEqual(r.j.reports.map(e => e.meta.i), [298, 299, 'neu']);
});

T('bericht: behält die neuesten 100000, die ältesten fallen weg; je Abruf höchstens 20000, ältere mit until', async ({ call, repStore }) => {
  const st = repStore(); const t0 = 1_790_000_000_000;
  await st.put('list', Array.from({ length: 99999 }, (_, i) => ({ id: 'c'.repeat(16), token: 'd'.repeat(32), meta: { i }, t: t0 + i })));
  for (let k = 0; k < 3; k++) await call('POST', '/reports', { id: 'a'.repeat(16), token: 'b'.repeat(32), meta: { i: 'neu' + k } });
  const r = await call('GET', '/reports?k=geheim&n=100000');
  assert.equal(r.j.total, 100000); assert.equal(r.j.reports.length, 20000, 'höchstens 20000 je Abruf');
  /* in derselben Millisekunde ist die Reihenfolge zufällig (Zufallskennung im Schlüssel) */assert.deepEqual(r.j.reports.slice(19997).map(x => x.meta.i).sort(), ['neu0', 'neu1', 'neu2']);
  const old = await call('GET', `/reports?k=geheim&n=20000&until=${t0 + 10}`); assert.deepEqual(old.j.reports.map(x => x.meta.i), [2, 3, 4, 5, 6, 7, 8, 9], 'älteste zwei entfernt, until blättert zurück');
  assert.equal((await call('GET', '/reports?k=geheim')).j.reports.length, 1000, 'Standard 1000');
});

T('bericht: Berichtskopie mit gepacktem Stand (statez) – wird geprüft, gepackt gespeichert und entpackt ausgeliefert; alter Weg geht weiter', async ({ call, dos }) => {
  const zlib = require('zlib'), big = JSON.stringify({ day: 9, x: 'y'.repeat(50000) }), z = zlib.gzipSync(big).toString('base64');
  const slots = [{ name: 'bericht', human: true }, { name: 'bericht', human: true }];
  const r = await call('POST', '/games', { statez: z, cur: 0, slots }); assert.equal(r.status, 200);
  const g = dos[r.j.id].ctx.storage._m.get('game'); assert.equal(g.state, undefined, 'gepackt gespeichert'); assert.equal(g.statez, z);
  assert.equal((await call('GET', `/games/${r.j.id}?t=${r.j.tokens[0]}`)).j.state, big, 'mit Spieler-Schlüssel entpackt');
  assert.equal((await call('GET', `/games/${r.j.id}?k=geheim`)).j.state, big, 'mit Berichtsschlüssel entpackt');
  assert.equal((await call('POST', '/games', { state: '{"alt":1}', cur: 0, slots })).status, 200, 'ungepackt geht weiter');
  assert.equal((await call('POST', '/games', { statez: 'kaputt!!', cur: 0, slots })).status, 400, 'kein Base64');
  assert.equal((await call('POST', '/games', { statez: Buffer.from('kein gzip').toString('base64'), cur: 0, slots })).status, 400, 'kein gzip');
  const bomb = zlib.gzipSync(Buffer.alloc(2_100_000, 32)).toString('base64');
  assert.equal((await call('POST', '/games', { statez: bomb, cur: 0, slots })).status, 400, 'entpackt zu groß');
  assert.equal((await call('POST', '/games', { statez: z, cur: 0, slots: [{ name: 'Arne', human: true }, { name: 'KI', human: false }] })).status, 200, 'seit 12/2026 auch echte Online-Partien');
});

T('gepackt: Online-Partie anlegen, Züge gepackt hochladen und abholen; ?z=1 liefert gepackt, alte Clients bekommen entpackt; gemischt mit ungepackten Zügen', async ({ call, dos }) => {
  const zlib = require('zlib'), zz = o => zlib.gzipSync(JSON.stringify(o)).toString('base64');
  const r = await call('POST', '/games', { statez: zz({ day: 1 }), cur: 0, slots: [{ name: 'Arne', human: true }, { name: 'Stefan', human: true }] });
  assert.equal(r.status, 200); const { id, tokens } = r.j, G = (t, q = '') => call('GET', `/games/${id}?t=${t}${q}`), put = (t, b) => call('PUT', `/games/${id}?t=${t}`, b);
  const g1 = await G(tokens[1]); assert.equal(g1.j.state, JSON.stringify({ day: 1 }), 'alter Client: entpackt'); assert.equal(g1.j.z, 1, 'Server meldet: kann gepackt'); assert.equal(g1.j.statez, undefined);
  const g2 = await G(tokens[1], '&z=1'); assert.equal(g2.j.state, undefined); assert.equal(zlib.gunzipSync(Buffer.from(g2.j.statez, 'base64')).toString(), JSON.stringify({ day: 1 }), 'neuer Client: gepackt');
  assert.equal((await put(tokens[0], { base: 1, statez: 'kaputt!!', cur: 1 })).status, 400, 'kein Base64');
  assert.equal((await put(tokens[0], { base: 1, statez: zlib.gzipSync(Buffer.alloc(2_100_000, 32)).toString('base64'), cur: 1 })).status, 400, 'entpackt zu groß');
  assert.equal((await put(tokens[1], { base: 1, statez: zz({ day: 2 }), cur: 0 })).status, 409, 'nicht dran');
  assert.equal((await put(tokens[0], { base: 0, statez: zz({ day: 2 }), cur: 1 })).status, 409, 'veralteter Stand');
  const p1 = await put(tokens[0], { base: 1, statez: zz({ day: 2 }), cur: 1 }); assert.equal(p1.status, 200); assert.equal(p1.j.version, 2); assert.equal(p1.j.z, 1);
  let st = dos[id].ctx.storage._m.get('game'); assert.equal(st.state, undefined, 'gepackt gespeichert'); assert.ok(st.statez);
  assert.equal((await G(tokens[0])).j.state, JSON.stringify({ day: 2 }));
  /* alter Client lädt ungepackt hoch: danach liegt der Stand ungepackt, ?z=1 liefert ihn ungepackt */
  assert.equal((await put(tokens[1], { base: 2, state: '{"day":3}', cur: 0 })).status, 200);
  st = dos[id].ctx.storage._m.get('game'); assert.equal(st.statez, undefined, 'alter gepackter Stand entfernt'); assert.equal(st.state, '{"day":3}');
  const g3 = await G(tokens[0], '&z=1'); assert.equal(g3.j.state, '{"day":3}'); assert.equal(g3.j.statez, undefined);
  assert.equal((await G(tokens[0], '&since=3')).j.unchanged, true, 'since geht weiter');
  assert.equal((await call('GET', `/games/${id}?k=geheim`)).j.state, '{"day":3}', 'Berichtsschlüssel: entpackt');
  await put(tokens[0], { base: 3, statez: zz({ day: 4, over: 1 }), cur: 0, over: true });
  assert.equal((await call('GET', `/games/${id}?k=geheim`)).j.state, JSON.stringify({ day: 4, over: 1 }), 'Berichtsschlüssel entpackt auch gepackte Züge');
});

/* Freischaltung nach der zweiten Kampagne (12/2026): Der Server prüft weder Volk noch Karte noch Einheiten oder Zauber – der Stand ist für ihn Text.
   Dieser Test hält fest, dass das so bleibt: eine Partie mit Bergelfen auf „Berchtesgadener Land“ wird unverändert angenommen, gespeichert und ausgeliefert
   (ungepackt wie gepackt), und die Berichtsliste zeigt Volk und Karte. Wer hier eine Positivliste für Völker oder Karten einführt, muss elves und bgl aufnehmen. */
T('freischaltung: Online-Partie mit Bergelfen auf „Berchtesgadener Land“ – Stand, Volk und Karte kommen unverändert an (ungepackt und gepackt), Berichtsliste zeigt elves und bgl', async ({ call }) => {
  const zlib = require('zlib'), zz = s => zlib.gzipSync(s).toString('base64');
  const stand = JSON.stringify({ map: 'bgl', W: 50, H: 77, day: 1, players: [{ f: 'elves', name: 'Lina' }, { f: 'kingdom', name: 'Arne' }, { f: 'elves', ai: true, name: 'Computer (Grün)' }],
    heroes: [{ id: 1, name: 'Lina', f: 'elves', owner: 0, spells: ['nebel'], army: [{ t: 'zirbe', n: 22 }, { t: 'wetter', n: 9 }, { t: 'klinge', n: 3 }] }, { id: 2, name: 'Tobis Mutter', f: 'elves', owner: 2, spells: ['wurzel', 'rabenruf', 'schlaf'], army: [{ t: 'geist2', n: 1 }, { t: 'raben', n: 4 }] }],
    objs: [{ id: 3, type: 'town', name: 'Schöne Au', f: 'elves', owner: 2, b: { mage3: 1 }, gs: ['lawine', 'versteinern', 'gluehen'], gar: [{ t: 'stern2', n: 2 }] }], names: [['Lina – die herzliche Magierin im roten Kapuzengewand, neugierig auf alles Fremde']] });
  const slots = [{ name: 'Lina', human: true }, { name: 'Arne', human: true }, { name: 'Leo', human: false }], info = { map: 'bgl', ver: 'abc1234', pl: [{ f: 'elves', team: 0 }, { f: 'kingdom', team: 1 }, { f: 'elves', team: 1, diff: 'hard' }] };
  for (const gepackt of [false, true]) {
    const r = await call('POST', '/games', { ...(gepackt ? { statez: zz(stand) } : { state: stand }), cur: 0, slots, info });
    assert.equal(r.status, 200, 'anlegen ' + (gepackt ? 'gepackt' : 'ungepackt')); const { id, tokens } = r.j;
    /* der Mitspieler (Platz 2, kennt die Elfen, hat sie selbst nicht freigeschaltet) bekommt genau denselben Stand – der Server fragt nicht nach einer Freischaltung */
    assert.equal((await call('GET', `/games/${id}?t=${tokens[1]}`)).j.state, stand, 'alter Abruf: unverändert');
    const g = await call('GET', `/games/${id}?t=${tokens[1]}&z=1`); assert.equal(gepackt ? zlib.gunzipSync(Buffer.from(g.j.statez, 'base64')).toString() : g.j.state, stand, 'Abruf mit z=1: unverändert');
    /* Zug des Elfen-Spielers, dann des Mitspielers: beide Stände kommen unverändert zurück */
    const s2 = stand.replace('"day":1', '"day":2'), s3 = stand.replace('"day":1', '"day":3');
    assert.equal((await call('PUT', `/games/${id}?t=${tokens[0]}`, { base: 1, ...(gepackt ? { statez: zz(s2) } : { state: s2 }), cur: 1 })).status, 200);
    assert.equal((await call('GET', `/games/${id}?t=${tokens[1]}`)).j.state, s2);
    assert.equal((await call('PUT', `/games/${id}?t=${tokens[1]}`, { base: 2, ...(gepackt ? { statez: zz(s3) } : { state: s3 }), cur: 0 })).status, 200);
    assert.equal((await call('GET', `/games/${id}?t=${tokens[0]}`)).j.state, s3);
    assert.equal((await call('GET', `/games/${id}?k=geheim`)).j.state, s3, 'Auswertung liest denselben Stand');
  }
  const rep = (await call('GET', '/reports?k=geheim')).j.reports; assert.equal(rep.length, 2);
  for (const e of rep) { assert.equal(e.meta.map, 'bgl'); assert.deepEqual(e.meta.pl, [{ n: 'Lina', human: true, f: 'elves', team: 0 }, { n: 'Arne', human: true, f: 'kingdom', team: 1 }, { n: 'Leo', human: false, f: 'elves', team: 1, diff: 'hard' }]); }
});

T('live: der Spieler am Zug schickt Schritte, die anderen holen sie ab', async ({ call, newGame }) => {
  const { j: { id, tokens } } = await newGame();
  const L = (t, q = '') => `/games/${id}/live?t=${t}${q}`;
  assert.equal((await call('POST', L(tokens[1]), { v: 1, at: 0, ev: [[1, 2]] })).status, 409, 'nicht dran');
  assert.equal((await call('POST', L(tokens[0]), { v: 1, at: 0, ev: [[1.5, 2]] })).status, 400, 'keine ganzen Zahlen');
  assert.equal((await call('POST', L(tokens[0]), { v: 1, at: 0, ev: [[1, 2], [3, 4, 5]] })).j.n, 2);
  const g = await call('GET', L(tokens[1], '&v=1&since=1')); assert.deepEqual(g.j.ev, [[3, 4, 5]]);
  assert.equal((await call('GET', L(tokens[1], '&v=0'))).j.stale, true);
});

T('push: Abo wird geprüft und begrenzt', async ({ call, newGame, env }) => {
  const { j: { id, tokens } } = await newGame();
  const P = b => call('POST', `/games/${id}/push?t=${tokens[0]}`, b);
  assert.equal((await P({ endpoint: 'http://unsicher' })).status, 400);
  for (let i = 0; i < 7; i++) assert.equal((await P({ endpoint: 'https://push.example/' + i })).status, 200);
  await P({ endpoint: 'https://push.example/3' });/* doppelt: nach vorn, nicht zweimal */
  const game = await env.GAME.get(id).ctx.storage.get('game'); const subs = game.slots[0].subs.map(x => x.endpoint);
  assert.deepEqual(subs, ['https://push.example/3', 'https://push.example/6', 'https://push.example/5', 'https://push.example/4', 'https://push.example/2']);
});

(async () => {
  const want = process.argv.slice(2);
  const sel = tests.filter(t => !want.length || want.some(w => t.name.includes(w)));
  let ok = 0; const t0 = Date.now();
  for (const t of sel) {
    try { await t.fn(await setup()); ok++; console.log('✓ server: ' + t.name); }
    catch (e) { console.log('✗ server: ' + t.name + '\n    ' + (e && e.message || e)); }
  }
  console.log(`\nServer: ${ok}/${sel.length} bestanden in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  process.exit(ok === sel.length ? 0 : 1);
})();
