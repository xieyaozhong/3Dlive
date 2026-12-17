// 森庭 MORINIWA game server on Cloudflare Workers (free plan).
// One Durable Object ("world") holds every player in SQLite and runs actions one at a time,
// which gives the same all-or-nothing behaviour the Firestore transactions had.
import { DurableObject } from 'cloudflare:workers';
import { handle, GameError, playerView } from './game.js';
import { handleAdmin, isAdmin } from './admin.js';
import { grantPending } from './mail.js';
import { verifyIdToken } from './auth.js';

const rnd = {
  int(min, max) {
    const range = max - min, limit = Math.floor(0x100000000 / range) * range, buf = new Uint32Array(1);
    do crypto.getRandomValues(buf); while (buf[0] >= limit);
    return min + (buf[0] % range);
  },
  hex(n) { return [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join(''); },
};

export class World extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS players (uid TEXT PRIMARY KEY, data TEXT NOT NULL)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS codes (code TEXT PRIMARY KEY, uid TEXT NOT NULL)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, data TEXT NOT NULL)');
    const one = (q, ...a) => this.sql.exec(q, ...a).toArray()[0];
    this.db = {
      get: uid => { const r = one('SELECT data FROM players WHERE uid = ?', uid); return r ? JSON.parse(r.data) : null; },
      put: p => { this.sql.exec('INSERT INTO players (uid, data) VALUES (?, ?) ON CONFLICT(uid) DO UPDATE SET data = excluded.data', p.uid, JSON.stringify(p)); },
      getCode: code => one('SELECT uid FROM codes WHERE code = ?', code)?.uid || null,
      putCode: (code, uid) => { this.sql.exec('INSERT INTO codes (code, uid) VALUES (?, ?)', code, uid); },
      getMeta: key => { const r = one('SELECT data FROM meta WHERE key = ?', key); return r ? JSON.parse(r.data) : null; },
      uids: () => this.sql.exec('SELECT uid FROM players').toArray().map(r => r.uid),
      // Letters to everyone with attachments: add them to every player who had an account at time t, inside SQLite.
      grantAll: (g, t) => this.sql.exec(`UPDATE players SET data = json_set(data,
        '$.faith', MIN(1000000, COALESCE(json_extract(data, '$.faith'), 0) + ?), '$.tickets', COALESCE(json_extract(data, '$.tickets'), 0) + ?,
        '$.silver', COALESCE(json_extract(data, '$.silver'), 0) + ?, '$.gold', COALESCE(json_extract(data, '$.gold'), 0) + ?)
        WHERE COALESCE(json_extract(data, '$.joined'), 0) <= ?`, g.faith || 0, g.tickets || 0, g.silver || 0, g.gold || 0, t).rowsWritten,
      putMeta: (key, v) => { this.sql.exec('INSERT INTO meta (key, data) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET data = excluded.data', key, JSON.stringify(v)); },
      // Admin player list: reads a few fields straight out of the stored JSON instead of loading whole islands.
      roster: (q, limit) => {
        const like = '%' + String(q).replace(/[\\%_]/g, c => '\\' + c) + '%';
        const where = "WHERE json_extract(data, '$.name') LIKE ? ESCAPE '\\' OR json_extract(data, '$.code') LIKE ? ESCAPE '\\'";
        const rows = this.sql.exec(`SELECT uid, json_extract(data, '$.name') AS name, json_extract(data, '$.code') AS code, json_extract(data, '$.faith') AS faith,
          json_extract(data, '$.tickets') AS tickets, json_extract(data, '$.silver') AS silver, json_extract(data, '$.gold') AS gold,
          json_extract(data, '$.lastAction') AS last, json_extract(data, '$.client') AS client, json_type(data, '$.island') = 'object' AS generated FROM players ${where} ORDER BY last DESC LIMIT ?`, like, like, limit).toArray();
        const total = one(`SELECT COUNT(*) AS n FROM players ${where}`, like, like).n;
        return { rows: rows.map(r => ({ ...r, generated: !!r.generated, silver: r.silver || 0, gold: r.gold || 0, last: r.last || 0 })), total };
      },
    };
  }
  run(auth, data, now, extra = {}) {
    if (data?._testClock > 0) now = data._testClock;
    if (!this.granted) { // one-time backfill in its own transaction, so a failing action can't roll it back
      try { const g = this.ctx.storage.transactionSync(() => grantPending(this.db)); if (g) console.log('credited waiting mail attachments', JSON.stringify(g)); this.granted = true; }
      catch (e) { console.error('mail backfill failed', e && e.stack); }
    }
    try {
      return { ok: true, data: this.ctx.storage.transactionSync(() => {
        const admin = String(data?.action || '').startsWith('admin');
        const out = admin ? { ...handleAdmin(this.db, auth, data, now, rnd, extra), player: playerView(this.db, auth.uid, now) } : handle(this.db, auth, data, now, rnd);
        if (out.player && out.player.uid === auth.uid && isAdmin(this.db, auth.uid)) out.player.admin = true;
        return out;
      }) };
    } catch (e) {
      if (e instanceof GameError || e?.code === 'failed-precondition') return { ok: false, code: e.code, message: e.message };
      console.error('game action failed', data?.action, e && e.stack);
      return { ok: false, code: 'internal', message: '伺服器暫時無法處理，請稍後重試' };
    }
  }
}

const STATUS = { 'failed-precondition': 400, 'invalid-argument': 400, unauthenticated: 401, internal: 500 };

export default {
  async fetch(request, env) {
    const url = new URL(request.url), origin = request.headers.get('origin') || '';
    const allowed = String(env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
    const emulator = env.AUTH_EMULATOR === '1';
    const cors = {
      'Access-Control-Allow-Origin': allowed.includes(origin) ? origin : (allowed[0] || ''),
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'authorization, content-type' + (emulator ? ', x-test-now, x-test-omen, x-test-gift, x-test-wander, x-test-yokai, x-test-kguest, x-test-parley, x-test-sky, x-test-seabed, x-test-hidden, x-test-family, x-test-isle2, x-test-incident, x-test-life, x-test-outcome, x-test-comm' : ''),
      'Access-Control-Max-Age': '86400',
      Vary: 'Origin',
    };
    const reply = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'content-type': 'application/json; charset=utf-8' } });

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (url.pathname === '/' && request.method === 'GET') return reply({ ok: true, service: 'moriniwa', rules: 239, configured: !!env.FIREBASE_PROJECT_ID });
    if (url.pathname !== '/game' || request.method !== 'POST') return reply({ error: '找不到' }, 404);
    if (!allowed.includes(origin)) return reply({ error: '不允許的來源' }, 403);

    const text = await request.text();
    if (text.length > 8192) return reply({ error: '請求過大' }, 413);
    let data;
    try { data = JSON.parse(text || '{}'); } catch (e) { return reply({ error: '格式錯誤' }, 400); }

    if (data && typeof data === 'object') { for (const k of Object.keys(data)) if (k.startsWith('_test')) delete data[k]; } // never trust these from a player
    if (emulator && request.headers.get('x-test-gift')) data._testGift = true;
    if (emulator && request.headers.get('x-test-wander')) data._testWanderChance = Number(request.headers.get('x-test-wander'));
    if (emulator && request.headers.get('x-test-yokai')) data._testYokaiChance = Number(request.headers.get('x-test-yokai'));
    if (emulator && request.headers.get('x-test-kguest')) data._testKGuest = String(request.headers.get('x-test-kguest')).slice(0, 24);
    if (emulator && request.headers.get('x-test-parley')) data._testParley = String(request.headers.get('x-test-parley')).slice(0, 12);
    if (emulator && request.headers.get('x-test-sky')) data._testSky = true;
    if (emulator && request.headers.get('x-test-seabed')) data._testSeabed = true;
    if (emulator && request.headers.get('x-test-hidden')) data._testHidden = String(request.headers.get('x-test-hidden')).slice(0, 48);
    if (emulator && request.headers.get('x-test-family')) data._testFamily = String(request.headers.get('x-test-family')).slice(0, 12);
    if (emulator && request.headers.get('x-test-isle2')) data._testIsle2 = Number(request.headers.get('x-test-isle2'));
    if (emulator && request.headers.get('x-test-incident')) data._testIncident = String(request.headers.get('x-test-incident')).slice(0, 12);
    if (emulator && request.headers.get('x-test-life')) data._testLife = String(request.headers.get('x-test-life')).slice(0, 12);
    if (emulator && request.headers.get('x-test-outcome')) data._testOutcome = String(request.headers.get('x-test-outcome')).slice(0, 12);
    if (emulator && request.headers.get('x-test-omen')) data._testOmenChance = Number(request.headers.get('x-test-omen'));
    if (emulator && request.headers.get('x-test-comm')) data._testComm = String(request.headers.get('x-test-comm')).slice(0, 80);
    if (emulator && request.headers.get('x-test-clock')) data._testClock = Number(request.headers.get('x-test-clock')); // game time only; sign-in keeps real time
    const testNow = emulator ? Number(request.headers.get('x-test-now')) : NaN;
    const now = Number.isFinite(testNow) && testNow > 0 ? testNow : Date.now();
    const bearer = /^Bearer (.+)$/.exec(request.headers.get('authorization') || '')?.[1];
    let auth;
    try { auth = bearer ? await verifyIdToken(bearer, env, now) : null; }
    catch (e) { console.error(e.message); return reply({ error: '登入服務暫時無法連線，請稍後重試' }, 503); }
    if (!auth) return reply({ error: '請使用 Google 帳號登入' }, 401);

    const world = env.WORLD.get(env.WORLD.idFromName('world'), { locationHint: 'apac' });
    // The one-time admin claim code is checked here (async hashing); only its SHA-256 is in wrangler.toml.
    let extra = {};
    if (data?.action === 'adminClaim') {
      const code = String(data.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code)))].map(b => b.toString(16).padStart(2, '0')).join('');
      extra = { claimOk: !!env.ADMIN_CLAIM_SHA256 && code.length >= 16 && hash === env.ADMIN_CLAIM_SHA256 };
      delete data.code;
    }
    const out = await world.run(auth, data, now, extra);
    return out.ok ? reply(out.data) : reply({ error: out.message, code: out.code }, STATUS[out.code] || 500);
  },
};
