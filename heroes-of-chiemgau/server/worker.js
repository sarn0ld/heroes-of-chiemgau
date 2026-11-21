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

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    const url = new URL(req.url);
    const parts = url.pathname.split('/').filter(Boolean);
    if (parts[0] === 'vapid') return json({ publicKey: env.VAPID_PUBLIC_KEY || '' });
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

export class GameDO {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; }

  async fetch(req) {
    const url = new URL(req.url);
    const [, id, action] = url.pathname.split('/').filter(Boolean);
    const token = url.searchParams.get('t') || '';
    let game = await this.ctx.storage.get('game');

    // Neues Spiel anlegen
    if (req.method === 'POST' && !action) {
      if (game) return json({ error: 'exists' }, 409);
      const body = await req.json();
      if (!body.state || body.state.length > MAX_STATE) return json({ error: 'state' }, 400);
      const slots = (body.slots || []).map(s => ({ name: String(s.name || '').slice(0, 30), human: !!s.human, token: s.human ? rid(16) : null, subs: [] }));
      game = { id, state: body.state, version: 1, cur: body.cur | 0, over: false, slots, created: Date.now(), updated: Date.now() };
      await this.ctx.storage.put('game', game);
      return json({ id, version: 1, tokens: slots.map(s => s.token) });
    }
    if (!game) return json({ error: 'not found' }, 404);
    const slot = game.slots.findIndex(s => s.token && s.token === token);
    if (slot < 0) return json({ error: 'forbidden' }, 403);
    const info = () => ({ id, version: game.version, cur: game.cur, over: game.over, slot, updated: game.updated, players: game.slots.map(s => ({ name: s.name, human: s.human })) });

    // Stand abrufen (mit ?since=version nur, wenn es etwas Neues gibt)
    if (req.method === 'GET' && !action) {
      const since = +url.searchParams.get('since') || 0;
      if (since && since >= game.version) return json({ ...info(), unchanged: true });
      return json({ ...info(), state: game.state });
    }
    // Zug hochladen – nur wer dran ist, und nur auf den aktuellen Stand
    if (req.method === 'PUT' && !action) {
      if (game.over) return json({ error: 'over' }, 409);
      if (game.cur !== slot) return json({ error: 'not your turn', cur: game.cur }, 409);
      const body = await req.json();
      if (body.base !== game.version) return json({ error: 'stale', version: game.version }, 409);
      if (!body.state || body.state.length > MAX_STATE) return json({ error: 'state' }, 400);
      game.state = body.state; game.version++; game.cur = body.cur | 0; game.over = !!body.over; game.updated = Date.now();
      await this.ctx.storage.put('game', game);
      if (!game.over && game.cur !== slot) { const p = this.notify(game.cur).catch(() => {}); if (this.ctx.waitUntil) this.ctx.waitUntil(p); }
      return json(info());
    }
    // Push-Abo speichern
    if (req.method === 'POST' && action === 'push') {
      const sub = await req.json();
      if (!sub || typeof sub.endpoint !== 'string' || !sub.endpoint.startsWith('https://')) return json({ error: 'sub' }, 400);
      const s = game.slots[slot];
      s.subs = [sub, ...s.subs.filter(x => x.endpoint !== sub.endpoint)].slice(0, 5);
      await this.ctx.storage.put('game', game);
      return json({ ok: true });
    }
    return json({ error: 'not found' }, 404);
  }

  async notify(slotIndex) {
    const s = this.ctx && (await this.ctx.storage.get('game'));
    const target = s && s.slots[slotIndex];
    if (!target || !target.subs.length || !this.env.VAPID_PRIVATE_JWK) return;
    const keep = [];
    for (const sub of target.subs) {
      try {
        const r = await sendPush(sub.endpoint, this.env);
        if (r.status !== 404 && r.status !== 410) keep.push(sub);
      } catch (e) { keep.push(sub); }
    }
    if (keep.length !== target.subs.length) { target.subs = keep; await this.ctx.storage.put('game', s); }
  }
}

// Web Push ohne Inhalt (der Service Worker zeigt „Du bist dran“), nur VAPID-Signatur nötig
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function sendPush(endpoint, env) {
  const aud = new URL(endpoint).origin;
  const header = b64u(new TextEncoder().encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const claims = b64u(new TextEncoder().encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: env.VAPID_SUBJECT || 'https://sarn0ld.github.io/heroes-of-chiemgau/' })));
  const key = await crypto.subtle.importKey('jwk', JSON.parse(env.VAPID_PRIVATE_JWK), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(header + '.' + claims));
  const jwt = header + '.' + claims + '.' + b64u(sig);
  return fetch(endpoint, { method: 'POST', headers: { TTL: '86400', Urgency: 'high', Authorization: `vapid t=${jwt}, k=${env.VAPID_PUBLIC_KEY}`, 'Content-Length': '0' } });
}
