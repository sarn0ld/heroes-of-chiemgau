// Heroes of Chiemgau – Online-Server (Cloudflare Worker + Durable Object)
// Speichert pro Partie den Spielstand, prüft wer am Zug ist und verschickt Push-Nachrichten.

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', ...CORS } });
const rid = (bytes = 16) => [...crypto.getRandomValues(new Uint8Array(bytes))].map(b => b.toString(16).padStart(2, '0')).join('');
const MAX_STATE = 2_000_000;
const REP_MAX = 100000;/* so viele Berichte behält die Liste */
const LOST_SCAN = 5000, LOST_MAX = 10;/* „Verlorene Spiele“: so viele Berichte durchsuchen, so viele Partien zeigen */
const REP_PAGE = 20000;/* höchstens so viele Einträge je Abruf (ältere mit &until=<t>) */
// Gepackter Spielstand (Berichte seit 12/2026): Base64 eines gzip-Stroms. Entpacken mit Obergrenze (gegen „Zip-Bomben“).
async function gunzipB64(b64, max) {
  const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  const rd = new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
  const parts = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; n += value.length; if (n > max) { try { await rd.cancel(); } catch (e) {} throw new Error('too big'); } parts.push(value); }
  const all = new Uint8Array(n); let o = 0; for (const x of parts) { all.set(x, o); o += x.length; }
  return new TextDecoder().decode(all);
}
// Stand einer Partie als Text (Berichtskopien liegen gepackt)
const stateOf = async game => game.state != null ? game.state : (game.statez ? await gunzipB64(game.statez, MAX_STATE) : '');
// Gepackter Stand gültig? (Base64, entpackt nicht leer und nicht über MAX_STATE)
async function zOk(z) {
  if (typeof z !== 'string' || !z || z.length > MAX_STATE || !/^[A-Za-z0-9+/]+=*$/.test(z)) return false;
  try { return !!(await gunzipB64(z, MAX_STATE)); } catch (e) { return false; }
}
// Stand für die Antwort: Clients, die ?z=1 schicken, bekommen ihn gepackt (wenn er gepackt liegt), alle anderen entpackt wie bisher
const stateOut = async (game, url) => url.searchParams.get('z') === '1' && game.state == null && game.statez ? { statez: game.statez } : { state: await stateOf(game) };
const repKey = e => 'r:' + String(Math.floor(+e.t || 0)).padStart(14, '0') + ':' + e.id + ':' + rid(2);

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    const url = new URL(req.url);
    const parts = url.pathname.split('/').filter(Boolean);
    if (parts[0] === 'vapid') return json({ publicKey: env.VAPID_PUBLIC_KEY || '' });
    // Spielberichte (Offline-Partien, automatisch am Spielende): Liste in einem eigenen Durable Object
    if (parts[0] === 'reports') {
      const stub = env.GAME.get(env.GAME.idFromName('__reports__'));
      const fwd = new URL(req.url); fwd.pathname = parts[1] === 'lost' ? '/r/lost' : '/r';
      return stub.fetch(new Request(fwd, req));
    }
    if (parts[0] !== 'games') return json({ error: 'not found' }, 404);
    let id = parts[1];
    if (!id) {
      if (req.method !== 'POST') return json({ error: 'method' }, 405);
      id = rid(8);
    }
    if (!/^[0-9a-f]{16}$/.test(id)) return json({ error: 'bad id' }, 400);
    const stub = env.GAME.get(env.GAME.idFromName(id));
    const fwd = new URL(req.url);
    fwd.pathname = '/' + ['g', id, ...parts.slice(2)].join('/');
    return stub.fetch(new Request(fwd, req));
  },
};

// Geräteangaben eines Clients (devInfo()): höchstens 8 kurze Schlüssel, nur Text/Wahrheitswerte, Text entschärft
function cleanDev(dev) {
  if (!dev || typeof dev !== 'object') return null;
  const d = {}; for (const [kk, v] of Object.entries(dev).slice(0, 8)) if (/^[a-z]{1,4}$/.test(kk) && ['string', 'boolean'].includes(typeof v)) d[kk] = typeof v === 'string' ? v.replace(/[<>"'`&]/g, '').slice(0, 40) : v;
  return d;
}
// Fraktion, Team und Stufe je Platz für die Berichtsliste (nur harmlose Werte)
function cleanPl(p) {
  if (!p || typeof p !== 'object') return {};
  const o = {}; if (typeof p.f === 'string' && /^[a-z]{1,12}$/.test(p.f)) o.f = p.f; if (Number.isInteger(p.team) && p.team >= 0 && p.team < 10) o.team = p.team; if (typeof p.diff === 'string' && /^[a-z]{1,8}$/.test(p.diff)) o.diff = p.diff;
  return o;
}

export class GameDO {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; }

  async fetch(req) {
    try { const pn = new URL(req.url).pathname; if (pn === '/r') return await this.reports(req); if (pn === '/r/online') return await this.registerOnline(req); if (pn === '/r/lost') return await this.lost(req); return await this.handle(req); }
    catch (e) { return json({ error: 'server' }, 500); }
  }

  // Spielberichte: POST {id, token, meta} merkt sich eine per POST /games angelegte Partie (die letzten REP_MAX).
  // Jeder Eintrag liegt unter einem eigenen Schlüssel „r:<zeit>:<id>:<zufall>“ (sortiert nach Zeit) – eine einzige Liste
  // stieß an die Größengrenze eines Werts (früher höchstens 300 Einträge unter „list“, wird beim ersten Zugriff übernommen).
  // GET ?k=SCHLÜSSEL liefert die neuesten n Einträge (Standard 1000, höchstens REP_MAX), ?since=<t> nur neuere als t –
  // nur mit dem geheimen REPORT_KEY (wrangler secret).
  async reports(req) {
    const url = new URL(req.url);
    if (req.method === 'GET') {
      if (!this.env.REPORT_KEY || url.searchParams.get('k') !== this.env.REPORT_KEY) return json({ error: 'forbidden' }, 403);
      await this.repMigrate();
      const n = Math.max(1, Math.min(REP_PAGE, +url.searchParams.get('n') || 1000)), since = +url.searchParams.get('since') || 0, until = +url.searchParams.get('until') || 0;
      const opt = { prefix: 'r:', reverse: true, limit: n };/* neueste zuerst, danach umdrehen */
      if (since) opt.start = 'r:' + String(since + 1).padStart(14, '0');/* nur Einträge nach since */
      if (until) opt.end = 'r:' + String(until).padStart(14, '0');/* nur Einträge vor until (zum Blättern nach hinten) */
      const m = await this.ctx.storage.list(opt);
      const reports = [...m.values()].reverse();
      return json({ reports, total: (await this.ctx.storage.get('rn')) || 0 });
    }
    if (req.method !== 'POST') return json({ error: 'method' }, 405);
    let b; try { b = await this.body(req); } catch (e) { return json({ error: 'body' }, 400); }
    if (!b || !/^[0-9a-f]{16}$/.test(b.id || '') || !/^[0-9a-f]{32}$/.test(b.token || '')) return json({ error: 'id' }, 400);
    const meta = JSON.stringify(b.meta || {});
    if (meta.length > 3000) return json({ error: 'meta' }, 400);
    await this.repAdd({ id: b.id, token: b.token, meta: JSON.parse(meta), t: Date.now() });
    return json({ ok: true });
  }

  // „Verlorene Spiele“ (Wunsch des Spielers, 01/2027): GET /reports/lost?uid=<Gerätekennung> liefert die zuletzt ersetzten Offline-Partien
  // genau dieses Geräts (Berichte mit kind 'abort'), neueste zuerst: je Partie nur den letzten Stand, keine beendeten, höchstens LOST_MAX.
  // Die Kennung ist zufällig und kennt nur das Gerät; andere Berichte oder Geräte sind hier nicht erreichbar.
  async lost(req) {
    if (req.method !== 'GET') return json({ error: 'method' }, 405);
    const uid = new URL(req.url).searchParams.get('uid') || '';
    if (!/^[0-9a-z]{6,20}$/.test(uid)) return json({ error: 'uid' }, 400);
    await this.repMigrate();
    const m = await this.ctx.storage.list({ prefix: 'r:', reverse: true, limit: LOST_SCAN }), da = new Set(), lost = [];
    for (const e of m.values()) {
      const x = e.meta || {}; if (x.uid !== uid || x.online || !e.token) continue;
      if (x.gid && da.has(x.gid)) continue;
      if (x.gid && (x.kind === 'ende' || x.kind === 'abort')) da.add(x.gid);
      if (x.kind !== 'abort') continue;
      lost.push({ id: e.id, token: e.token, t: e.t, meta: { camp: x.camp, map: x.map, day: x.day, gid: x.gid, pl: x.pl, prog: x.prog, nur: x.nur } });
      if (lost.length >= LOST_MAX) break;
    }
    return json({ lost });
  }

  // Eintrag speichern und die ältesten über REP_MAX entfernen
  async repAdd(e) {
    await this.repMigrate();
    const st = this.ctx.storage;
    await st.put(repKey(e), e);
    let n = ((await st.get('rn')) || 0) + 1;
    if (n > REP_MAX) { const old = await st.list({ prefix: 'r:', limit: n - REP_MAX }); await st.delete([...old.keys()]); n -= old.size; }
    await st.put('rn', n);
  }

  // alte Einzelliste („list“, bis 12/2026) in Einzelschlüssel übernehmen
  async repMigrate() {
    const st = this.ctx.storage, list = await st.get('list');
    if (!list) return;
    const add = {}; for (const e of list) add[repKey(e)] = e;
    const keys = Object.keys(add); for (let i = 0; i < keys.length; i += 100) { const part = {}; for (const k of keys.slice(i, i + 100)) part[k] = add[k]; await st.put(part); }
    await st.put('rn', ((await st.get('rn')) || 0) + keys.length);
    await st.delete('list');
  }

  // Online-Partie in die Berichtsliste eintragen (nur intern vom GameDO beim Anlegen erreichbar, nicht von außen):
  // ohne Spieler-Schlüssel – gelesen wird mit GET /games/:id?k=REPORT_KEY
  async registerOnline(req) {
    let b; try { b = await req.json(); } catch (e) { return json({ error: 'body' }, 400); }
    if (!b || !/^[0-9a-f]{16}$/.test(b.id || '')) return json({ error: 'id' }, 400);
    const str = (v, re) => typeof v === 'string' && re.test(v) ? v : null;
    await this.repAdd({ id: b.id, token: null, meta: { kind: 'online', online: b.id, ...(cleanDev(b.dev) || {}), map: str(b.map, /^[a-z0-9_]{1,20}$/), ver: str(b.ver, /^[\w.-]{1,40}$/), pl: (b.pl || []).slice(0, 6) }, t: Date.now() });
    return json({ ok: true });
  }

  // Körper zuerst lesen (mit Größenlimit), danach Spielstand lesen, prüfen und schreiben –
  // ohne await dazwischen, damit sich zwei Anfragen nicht gegenseitig überschreiben.
  async body(req) {
    const len = +req.headers.get('Content-Length') || 0;
    if (len > MAX_STATE + 10000) throw new Error('too big');
    const txt = await req.text();
    if (txt.length > MAX_STATE + 10000) throw new Error('too big');
    return JSON.parse(txt || '{}');
  }

  async handle(req) {
    const url = new URL(req.url);
    const [, id, action] = url.pathname.split('/').filter(Boolean);
    const token = url.searchParams.get('t') || '';
    let body = null;
    if (req.method === 'POST' || req.method === 'PUT') {
      try { body = await this.body(req); } catch (e) { return json({ error: 'body' }, 400); }
    }
    let game = await this.ctx.storage.get('game');

    // Neues Spiel anlegen
    if (req.method === 'POST' && !action) {
      if (game) return json({ error: 'exists' }, 409);
      const raw = Array.isArray(body.slots) ? body.slots.slice(0, 10) : [];/* bis zu 10 Plätze (Zufallskarte „Gigantisch“, 12/2026; vorher 6) */
      if (raw.length < 2) return json({ error: 'slots' }, 400);
      /* Berichtskopien dürfen den Stand gepackt schicken (statez); er wird geprüft und gepackt gespeichert. Alte Clients schicken weiter state. */
      /* Seit 12/2026 auch echte Online-Partien: Stand gepackt (statez) statt state – geprüft und gepackt gespeichert */
      let statez = null;
      if (typeof body.statez === 'string' && body.state == null) {
        if (!(await zOk(body.statez))) return json({ error: 'state' }, 400);
        statez = body.statez;
        game = await this.ctx.storage.get('game'); if (game) return json({ error: 'exists' }, 409);/* nach dem await erneut prüfen */
      } else if (typeof body.state !== 'string' || !body.state || body.state.length > MAX_STATE) return json({ error: 'state' }, 400);
      const slots = raw.map(s => ({ name: String((s && s.name) || '').replace(/[<>"'`&]/g, '').slice(0, 30), human: !!(s && s.human), token: s && s.human ? rid(16) : null, subs: [] }));
      const cur = body.cur | 0;
      if (!slots[cur] || !slots[cur].human) return json({ error: 'cur' }, 400);
      game = { id, ...(statez ? { statez } : { state: body.state }), version: 1, cur, over: false, slots, created: Date.now(), updated: Date.now() };
      /* Gerät des Anlegenden (immer Platz 0) gleich mitmerken, nicht erst beim ersten Zug */
      const dev0 = cleanDev(body.dev); if (dev0) game.devs = { 0: { ...dev0, t: Date.now() } };
      await this.ctx.storage.put('game', game);
      /* echte Online-Partien (nicht die Kopien für Berichte) in die Berichtsliste eintragen */
      if (!slots.every(s => s.name === 'bericht') && this.env.GAME) {
        const rep = this.env.GAME.get(this.env.GAME.idFromName('__reports__'));
        const p = rep.fetch(new Request('https://intern/r/online', { method: 'POST', body: JSON.stringify({ id, pl: slots.map((s, i) => ({ n: s.name, human: s.human, ...cleanPl(body.info && Array.isArray(body.info.pl) ? body.info.pl[i] : null) })), dev: dev0, map: body.info && body.info.map, ver: body.info && body.info.ver }) })).catch(() => {});
        if (this.ctx.waitUntil) this.ctx.waitUntil(p);
      }
      return json({ id, version: 1, tokens: slots.map(s => s.token), z: 1 });
    }
    if (!game) return json({ error: 'not found' }, 404);
    /* Auswertung: mit dem geheimen REPORT_KEY lesen (nur lesen, ohne Spieler-Schlüssel) */
    const k = url.searchParams.get('k');
    if (req.method === 'GET' && !action && k) {
      if (!this.env.REPORT_KEY || k !== this.env.REPORT_KEY) return json({ error: 'forbidden' }, 403);
      return json({ id, version: game.version, cur: game.cur, over: game.over, created: game.created, updated: game.updated, players: game.slots.map(s => ({ name: s.name, human: s.human })), devs: game.devs || {}, state: await stateOf(game) });
    }
    const slot = game.slots.findIndex(s => s.token && s.token === token);
    if (slot < 0) return json({ error: 'forbidden' }, 403);
    const info = () => ({ id, version: game.version, cur: game.cur, over: game.over, slot, updated: game.updated, players: game.slots.map(s => ({ name: s.name, human: s.human })), z: 1 /* Server nimmt gepackte Stände (statez) an */ });

    // Stand abrufen (mit ?since=version nur, wenn es etwas Neues gibt)
    if (req.method === 'GET' && !action) {
      const since = +url.searchParams.get('since') || 0;
      if (since && since >= game.version) return json({ ...info(), unchanged: true });
      return json({ ...info(), ...(await stateOut(game, url)) });
    }
    // Zug hochladen – nur wer dran ist, und nur auf den aktuellen Stand
    if (req.method === 'PUT' && !action) {
      if (game.over) return json({ error: 'over' }, 409);
      if (game.cur !== slot) return json({ error: 'not your turn', cur: game.cur }, 409);
      if (body.base !== game.version) return json({ error: 'stale', version: game.version }, 409);
      const packed = typeof body.statez === 'string' && body.state == null;
      if (packed ? !(await zOk(body.statez)) : (typeof body.state !== 'string' || !body.state || body.state.length > MAX_STATE)) return json({ error: 'state' }, 400);
      if (packed) { game = await this.ctx.storage.get('game'); if (game.cur !== slot || body.base !== game.version || game.over) return json({ error: 'stale', version: game.version }, 409); }/* nach dem await erneut prüfen */
      const over = !!body.over, cur = body.cur | 0;
      if (!over && (!game.slots[cur] || !game.slots[cur].human)) return json({ error: 'cur' }, 400);
      this.live = null;
      /* Gerät des Spielers (nur wenn er Berichte erlaubt): Modell, Browser, System, Bildschirm */
      const d = cleanDev(body.dev); if (d) { game.devs = game.devs || {}; game.devs[slot] = { ...d, t: Date.now() }; }
      if (packed) { game.statez = body.statez; delete game.state; } else { game.state = body.state; delete game.statez; } game.version++; game.cur = game.slots[cur] ? cur : game.cur; game.over = over; game.updated = Date.now();
      await this.ctx.storage.put('game', game);
      if (!game.over && game.cur !== slot) { const p = this.notify(game.cur).catch(() => {}); if (this.ctx.waitUntil) this.ctx.waitUntil(p); }
      /* Partie gerade zu Ende: alle anderen Menschen benachrichtigen, auch Ausgeschiedene (mit Text, nur an Abos mit Schlüsseln) */
      if (game.over) { const p = Promise.all(game.slots.map((x, i) => x.human && i !== slot ? this.notify(i, { t: 'end' }).catch(() => {}) : null)); if (this.ctx.waitUntil) this.ctx.waitUntil(p); }
      return json(info());
    }
    // Push-Abo speichern (nur die nötigen Felder, mit Längenlimit)
    if (req.method === 'POST' && action === 'push') {
      const sub = body;
      if (!sub || typeof sub.endpoint !== 'string' || !sub.endpoint.startsWith('https://') || sub.endpoint.length > 1000) return json({ error: 'sub' }, 400);
      const clean = { endpoint: sub.endpoint };
      /* Schlüssel fürs Verschlüsseln von Nachrichten mit Text (RFC 8291); ohne sie geht nur „Du bist dran“ */
      const k = sub.keys, b64ok = (v, a, b) => typeof v === 'string' && v.length >= a && v.length <= b && /^[A-Za-z0-9_-]+=*$/.test(v);
      if (k && b64ok(k.p256dh, 80, 100) && b64ok(k.auth, 16, 30)) clean.keys = { p256dh: k.p256dh, auth: k.auth };
      const s = game.slots[slot];
      s.subs = [clean, ...s.subs.filter(x => x.endpoint !== clean.endpoint)].slice(0, 5);
      await this.ctx.storage.put('game', game);
      return json({ ok: true });
    }
    // Live-Zuschauen: der Spieler am Zug schickt nur seine neuen Schritte (kleine Zahlenlisten), die anderen holen sie ab.
    // Nur im Arbeitsspeicher, nichts wird gespeichert; mit dem nächsten Zug (neue Version) verfällt alles.
    if (action === 'live') {
      const v = +(req.method === 'GET' ? url.searchParams.get('v') : body && body.v) || 0;
      if (v !== game.version || game.over) return json({ stale: true, version: game.version, cur: game.cur });
      if (!this.live || this.live.v !== game.version) this.live = { v: game.version, ev: [] };
      const L = this.live;
      if (req.method === 'GET') {
        const since = Math.max(0, +url.searchParams.get('since') || 0);
        return json({ n: L.ev.length, ev: L.ev.slice(since, since + 2000) });
      }
      if (req.method === 'POST') {
        if (game.cur !== slot) return json({ error: 'not your turn' }, 409);
        const at = +body.at || 0, ev = body.ev;
        const okEv = e => Array.isArray(e) && e.length >= 2 && e.length <= 8 && e.every(x => Number.isInteger(x) && Math.abs(x) < 1e7);
        if (!Array.isArray(ev) || ev.length > 2000 || !ev.every(okEv)) return json({ error: 'ev' }, 400);
        if (at > L.ev.length) return json({ n: L.ev.length });/* Server hat vergessen (neu gestartet): ab hier neu schicken */
        if (at + ev.length > 20000) return json({ error: 'full' }, 413);
        L.ev = L.ev.slice(0, at).concat(ev);
        return json({ n: L.ev.length });
      }
    }
    return json({ error: 'not found' }, 404);
  }

  // Push verschicken; danach nur die abgelaufenen Abos entfernen – frisch gelesen,
  // damit ein inzwischen hochgeladener Zug nicht überschrieben wird.
  async notify(slotIndex, msg) {
    const s = await this.ctx.storage.get('game');
    const target = s && s.slots[slotIndex];
    if (!target || !target.subs.length || !this.env.VAPID_PRIVATE_JWK) return;
    const dead = [];
    for (const sub of target.subs) {
      if (msg && !sub.keys) continue;/* altes Abo ohne Schlüssel: Text nicht möglich, lieber gar nichts als „Du bist dran“ */
      try {
        const r = await sendPush(sub, this.env, msg);
        if (r.status === 404 || r.status === 410) dead.push(sub.endpoint);
      } catch (e) {}
    }
    if (!dead.length) return;
    const now = await this.ctx.storage.get('game');
    if (!now || !now.slots[slotIndex]) return;
    now.slots[slotIndex].subs = now.slots[slotIndex].subs.filter(x => !dead.includes(x.endpoint));
    await this.ctx.storage.put('game', now);
  }
}

// Web Push ohne Inhalt (der Service Worker zeigt „Du bist dran“), nur VAPID-Signatur nötig
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64d = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, '') + '==='.slice((s.replace(/=+$/, '').length + 3) % 4)), c => c.charCodeAt(0));
const cat = (...a) => { const r = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let o = 0; for (const x of a) { r.set(x, o); o += x.length; } return r; };
async function hkdf(salt, ikm, info, len) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, len * 8));
}
// Nachricht verschlüsseln nach RFC 8291 (aes128gcm): nur das Handy mit dem Abo kann sie lesen
async function encryptPush(text, keys) {
  const ua = b64d(keys.p256dh), auth = b64d(keys.auth), te = new TextEncoder();
  const eph = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const as = new Uint8Array(await crypto.subtle.exportKey('raw', eph.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, eph.privateKey, 256));
  const ikm = await hkdf(auth, shared, cat(te.encode('WebPush: info\0'), ua, as), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, cat(te.encode(text), new Uint8Array([2]))));
  return cat(salt, new Uint8Array([0, 0, 16, 0, as.length]), as, ct);/* Kopf: Salz, Satzgröße 4096, Schlüssel-Id = eigener öffentlicher Schlüssel */
}
async function sendPush(sub, env, msg) {
  const endpoint = sub.endpoint;
  const aud = new URL(endpoint).origin;
  const header = b64u(new TextEncoder().encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const claims = b64u(new TextEncoder().encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: env.VAPID_SUBJECT || 'https://heroes-of-chiemgau.pages.dev/' })));
  const key = await crypto.subtle.importKey('jwk', JSON.parse(env.VAPID_PRIVATE_JWK), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(header + '.' + claims));
  const jwt = header + '.' + claims + '.' + b64u(sig);
  const headers = { TTL: '86400', Urgency: 'high', Authorization: `vapid t=${jwt}, k=${env.VAPID_PUBLIC_KEY}` };
  if (!msg) return fetch(endpoint, { method: 'POST', headers: { ...headers, 'Content-Length': '0' } });
  const body = await encryptPush(JSON.stringify(msg), sub.keys);
  return fetch(endpoint, { method: 'POST', headers: { ...headers, 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream' }, body });
}

export { encryptPush };/* für den Test */
