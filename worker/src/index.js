// 森庭 MORINIWA game server on Cloudflare Workers (free plan).
// One Durable Object ("world") holds every player in SQLite and runs actions one at a time,
// which gives the same all-or-nothing behaviour the Firestore transactions had.
import { DurableObject } from 'cloudflare:workers';
import { handle, GameError, playerView } from './game.js';
import { handleAdmin, isAdmin, admins } from './admin.js';
import * as P from './push.js';
import * as PF from './perf.js';
import * as A from './achieve.js';
import * as C from './core.js';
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

const LIMIT = { req: 100000, rd: 5000000, wr: 100000 }; // Workers Free, per day

export class World extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    // Every query goes through here so the rows it touched can be counted (see use()).
    const raw = ctx.storage.sql; this.cursors = [];
    this.sql = { exec: (q, ...a) => { const c = raw.exec(q, ...a); this.cursors.push(c); return c; } };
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
      pushers: () => this.sql.exec("SELECT uid FROM players WHERE COALESCE(json_array_length(data, '$.push'), 0) > 0").toArray().map(r => r.uid),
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
      // v241 admin dashboard: counts read straight out of the stored JSON.
      stats: (dayStart, weekAgo, eventId, week) => ({
        base: one(`SELECT COUNT(*) AS players, COALESCE(SUM(json_type(data, '$.island') = 'object'), 0) AS generated,
          COALESCE(SUM(COALESCE(json_extract(data, '$.lastAction'), 0) >= ?), 0) AS activeToday, COALESCE(SUM(COALESCE(json_extract(data, '$.lastAction'), 0) >= ?), 0) AS activeWeek,
          COALESCE(SUM(COALESCE(json_extract(data, '$.joined'), 0) >= ?), 0) AS joinedWeek, COALESCE(SUM(COALESCE(json_array_length(data, '$.push'), 0) > 0), 0) AS push,
          COALESCE(SUM(COALESCE(json_array_length(data, '$.friendIds'), 0)), 0) AS friendLinks FROM players`, dayStart, weekAgo, weekAgo),
        blocks: this.sql.exec(`SELECT json_extract(t.value, '$.o') AS o, COUNT(*) AS n FROM players, json_each(players.data, '$.island.tiles') AS t
          WHERE json_extract(t.value, '$.o') IS NOT NULL AND json_extract(t.value, '$.o') != '' GROUP BY o ORDER BY n DESC LIMIT 40`).toArray(),
        clients: this.sql.exec(`SELECT json_extract(data, '$.client') AS v, COUNT(*) AS n FROM players WHERE COALESCE(json_extract(data, '$.lastAction'), 0) >= ? GROUP BY v ORDER BY n DESC LIMIT 6`, weekAgo).toArray(),
        joined: one(`SELECT COALESCE(SUM(json_extract(data, '$.eventGift') = ?), 0) AS event, COALESCE(SUM(json_extract(data, '$.santaDay') IS NOT NULL), 0) AS santa,
          COALESCE(SUM(json_extract(data, '$.nyFortuneDay') IS NOT NULL), 0) AS hatsumode, COALESCE(SUM(COALESCE(json_extract(data, '$.comm.total'), 0) > 0), 0) AS comm,
          COALESCE(SUM(COALESCE(json_array_length(data, '$.emas'), 0) > 0), 0) AS ema, COALESCE(SUM(json_extract(data, '$.weekWork.week') = ?), 0) AS stage,
          COALESCE(SUM(COALESCE(json_extract(data, '$.signTotal'), 0) >= 7), 0) AS streak7, COALESCE(SUM(json_extract(data, '$.oni.n') IS NOT NULL), 0) AS oni,
          COALESCE(SUM(json_extract(data, '$.redDay') IS NOT NULL), 0) AS red, COALESCE(SUM(json_extract(data, '$.lionDay') IS NOT NULL), 0) AS lion,
          COALESCE(SUM(COALESCE(json_array_length(data, '$.skyLanterns'), 0) > 0), 0) AS lantern FROM players`, eventId || '', week),
      }),
    };
  }
  // v303 用量: a rough count of today's requests and rows against the free plan's daily limits, which start again at 00:00 UTC
  // (08:00 in Taiwan). Kept in memory and written down now and then, so counting costs next to nothing.
  use(requests = 0) {
    const t = Date.now(), d = new Date(t).toISOString().slice(0, 10);
    if (!this.used || this.used.d !== d) { if (this.used) this.saveUse(); const kept = (this.db.getMeta('usage') || {})[d]; this.used = { d, req: 0, rd: 0, wr: 0, ...kept, fresh: 0, at: 0 }; }
    const u = this.used; u.req += requests; u.fresh += requests;
    for (const c of this.cursors.splice(0)) { u.rd += c.rowsRead || 0; u.wr += c.rowsWritten || 0; }
    if (u.fresh >= 25 || u.fresh && t - u.at > 20000) this.saveUse();
    return Math.max(u.req / LIMIT.req, u.wr / LIMIT.wr, u.rd / LIMIT.rd);
  }
  saveUse() {
    const u = this.used, all = this.db.getMeta('usage') || {}; all[u.d] = { req: u.req, rd: u.rd, wr: u.wr };
    const days = Object.keys(all).sort(); while (days.length > 15) delete all[days.shift()];
    this.db.putMeta('usage', all); u.fresh = 0; u.at = Date.now();
  }
  usage() {
    this.use(); const u = this.used, all = { ...(this.db.getMeta('usage') || {}), [u.d]: { req: u.req, rd: u.rd, wr: u.wr } };
    return { limit: LIMIT, days: Object.keys(all).sort().map(d => ({ d, ...all[d] })) };
  }
  // v241 push: the VAPID key pair is made once and kept in this object's storage.
  async vapid() {
    if (this._vapid) return this._vapid;
    let v = this.db.getMeta('vapid');
    if (!v) { const made = await P.makeVapid(); v = this.db.getMeta('vapid') || made; if (v === made) this.db.putMeta('vapid', v); }
    return (this._vapid = v);
  }
  later(promise) { const q = promise.catch(e => console.warn('push', e && e.message)); try { this.ctx.waitUntil?.(q); } catch (e) {} return q; }
  dropGone(gone) {
    if (!gone.length) return;
    this.ctx.storage.transactionSync(() => { for (const [uid, ep] of gone) { const p = this.db.get(uid); if (p) { p.push = (p.push || []).filter(s => s.endpoint !== ep); this.db.put(p); } } });
  }
  async sendTo(vapid, uid, msg, gone, budget = 99) {
    const p = this.db.get(uid); let n = 0;
    for (const s of p?.push || []) {
      if (n >= budget) break; n++;
      try { const st = await P.send(vapid, s, msg); if (st === 404 || st === 410) gone.push([uid, s.endpoint]); else if (st >= 400) console.warn('push refused', st, new URL(s.endpoint).host); }
      catch (e) { console.warn('push failed', e && e.message); }
    }
    return n;
  }
  async deliver(list) {
    const vapid = await this.vapid(), gone = [];
    for (const m of list.slice(0, 20)) await this.sendTo(vapid, m.uid, { title: m.title, body: m.body, tag: m.tag, url: './island.html' }, gone);
    this.dropGone(gone);
  }
  async ensureAlarm() { if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(P.nextJobAt(Date.now(), this.db.getMeta('pushSent') || [])); }
  async alarm() { await this.pushTick(Date.now()); }
  // Festival messages and the evening reminder, twenty-five sends at a time (well inside the free plan's limit on outgoing requests).
  async pushTick(now, real = true) {
    const sent = this.db.getMeta('pushSent') || [], queue = this.db.getMeta('pushQueue') || [], due = P.dueJobs(now, sent);
    if (due.length) {
      const subs = this.sql.exec("SELECT uid FROM players WHERE COALESCE(json_array_length(data, '$.push'), 0) > 0").toArray().map(r => r.uid);
      for (const j of due) { sent.push(j.key); const uids = subs.filter(u => P.audience(this.db.get(u), j, now)); if (uids.length) queue.push({ ...j, uids }); }
    }
    let budget = P.BATCH; const gone = [], vapid = queue.length ? await this.vapid() : null;
    while (queue.length && budget > 0) {
      const j = queue[0], uid = j.uids.shift();
      if (!uid) { queue.shift(); continue; }
      budget -= await this.sendTo(vapid, uid, { title: j.title, body: j.body, tag: j.tag, url: './island.html' }, gone, budget);
    }
    while (queue.length && !queue[0].uids.length) queue.shift();
    this.db.putMeta('pushSent', sent.slice(-80)); this.db.putMeta('pushQueue', queue); this.dropGone(gone);
    if (real) await this.ctx.storage.setAlarm(queue.length ? Date.now() + 3000 : P.nextJobAt(Date.now(), sent));
    return { sent: P.BATCH - budget, waiting: queue.reduce((n, j) => n + j.uids.length, 0) };
  }
  // v246: what an invite link's preview card says about the person who sent it. Read-only; nothing private.
  invite(code) {
    const uid = this.db.getCode(code), p = uid && this.db.get(uid);
    if (!p) return null;
    const anchors = p.island ? C.shrineAnchors(p.island) : [], main = anchors.length ? p.island.tiles[anchors[0]] : null;
    return { name: String(p.name || '').slice(0, 24), title: A.titleOf(p), shrine: String(main?.lore?.name || '').slice(0, 30), shrines: anchors.length, friends: (p.friendIds || []).length };
  }
  async run(auth, data, now, extra = {}) {
    if (data?._testClock > 0) now = data._testClock;
    if (data?.action === 'pushKey') return { ok: true, data: { pushKey: (await this.vapid()).pub } };
    if (data?._testAdmin && auth?.uid && !admins(this.db).includes(auth.uid)) this.db.putMeta('admins', [...admins(this.db), auth.uid]); // emulator tests only
    if (!this.alarmChecked) { this.alarmChecked = true; this.later(this.ensureAlarm()); }
    const out = this.runSync(auth, data, now, extra);
    const part = data?._testUse > 0 ? data._testUse : this.use(1);
    if (out.ok && part > .7) out.data.busy = part > .9 ? 2 : 1; // the page asks less often until the count starts again
    if (out.ok && out.data?.admin?.stats) out.data.admin.stats.usage = this.usage();
    if (out.ok && out.data?._push) { const list = out.data._push; delete out.data._push; this.later(this.deliver(list)); }
    if (out.ok && out.data?._pushQueued) { delete out.data._pushQueued; this.later(this.ctx.storage.setAlarm(Date.now() + 1000)); }
    if (out.ok && data?._testPushTick) { if (data._testPushTick === 'reset') this.db.putMeta('pushSent', []); out.data.pushTick = await this.pushTick(now, false); } // emulator tests only
    return out;
  }
  runSync(auth, data, now, extra = {}) {
    if (!this.granted) { // one-time backfill in its own transaction, so a failing action can't roll it back
      try { const g = this.ctx.storage.transactionSync(() => grantPending(this.db)); if (g) console.log('credited waiting mail attachments', JSON.stringify(g)); this.granted = true; }
      catch (e) { console.error('mail backfill failed', e && e.stack); }
    }
    try {
      return { ok: true, data: this.ctx.storage.transactionSync(() => {
        const admin = String(data?.action || '').startsWith('admin');
        const perf = data?.perf; if (data && typeof data === 'object') delete data.perf;
        const out = admin ? { ...handleAdmin(this.db, auth, data, now, rnd, extra), player: playerView(this.db, auth.uid, now) } : handle(this.db, auth, data, now, rnd);
        if (perf && !admin) try { PF.note(this.db, perf, data.client, now, this.perfSeen ||= new Map(), auth.uid); } catch (e) { console.warn('perf', e && e.message); } // v313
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

// v246 邀請預覽卡: LINE and other apps read these tags to draw the card; people are sent straight on to the game's
// invite page, in the phone's own browser when the link is opened inside LINE.
const SITE = 'https://xieyaozhong.github.io/3Dlive/';
const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function invitePage(code, who) {
  const name = who?.name || '好友', go = SITE + 'invite.html?c=' + code + (who?.name ? '&n=' + encodeURIComponent(who.name) : '') + '&openExternalBrowser=1';
  const title = name + (who?.title ? '「' + who.title + '」' : '') + ' 邀請你來森庭當神社好友';
  const desc = (who?.shrine ? '來「' + who.shrine + '」參拜吧！' : '') + '用 Google 登入就會自動送出好友申請，彼此可以傳送到對方的神社參拜、送紅包、一起逛廟口。';
  const html = '<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
    + '<title>' + esc(title) + '</title><meta name="description" content="' + esc(desc) + '">'
    + '<meta property="og:type" content="website"><meta property="og:site_name" content="森庭 MORINIWA">'
    + '<meta property="og:title" content="' + esc(title) + '"><meta property="og:description" content="' + esc(desc) + '">'
    + '<meta property="og:image" content="' + SITE + 'icons/og-invite.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">'
    + '<meta name="twitter:card" content="summary_large_image"><meta http-equiv="refresh" content="0;url=' + esc(go) + '">'
    + '<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#162a29;color:#eee9d9;font-family:system-ui}a{color:#dec79c}</style></head>'
    + '<body><a href="' + esc(go) + '">前往森庭 MORINIWA</a><script>location.replace(' + JSON.stringify(go) + ')</script></body></html>';
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300' } });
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
      'Access-Control-Allow-Headers': 'authorization, content-type' + (emulator ? ', x-test-now, x-test-omen, x-test-gift, x-test-invite, x-test-wander, x-test-yokai, x-test-kguest, x-test-parley, x-test-sky, x-test-seabed, x-test-hidden, x-test-family, x-test-isle2, x-test-incident, x-test-life, x-test-outcome, x-test-comm, x-test-admin, x-test-pushtick, x-test-use' : ''),
      'Access-Control-Max-Age': '86400',
      Vary: 'Origin',
    };
    const reply = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'content-type': 'application/json; charset=utf-8' } });

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (url.pathname === '/' && request.method === 'GET') return reply({ ok: true, service: 'moriniwa', rules: 369, configured: !!env.FIREBASE_PROJECT_ID });
    const inv = /^\/i\/([A-Fa-f0-9]{12})\/?$/.exec(url.pathname);
    if (inv && (request.method === 'GET' || request.method === 'HEAD')) return invitePage(inv[1].toUpperCase(), await env.WORLD.get(env.WORLD.idFromName('world'), { locationHint: 'apac' }).invite(inv[1].toUpperCase()));
    if (url.pathname !== '/game' || request.method !== 'POST') return reply({ error: '找不到' }, 404);
    if (!allowed.includes(origin)) return reply({ error: '不允許的來源' }, 403);

    const text = await request.text();
    if (text.length > 8192) return reply({ error: '請求過大' }, 413);
    let data;
    try { data = JSON.parse(text || '{}'); } catch (e) { return reply({ error: '格式錯誤' }, 400); }

    if (data && typeof data === 'object') { for (const k of Object.keys(data)) if (k.startsWith('_test')) delete data[k]; } // never trust these from a player
    if (emulator && request.headers.get('x-test-gift')) data._testGift = true;
    if (emulator && request.headers.get('x-test-invite')) data._testInvite = String(request.headers.get('x-test-invite')).slice(0, 4);
    if (emulator && request.headers.get('x-test-wander')) data._testWanderChance = Number(request.headers.get('x-test-wander'));
    if (emulator && request.headers.get('x-test-yokai')) data._testYokaiChance = Number(request.headers.get('x-test-yokai'));
    if (emulator && request.headers.get('x-test-kguest')) data._testKGuest = String(request.headers.get('x-test-kguest')).slice(0, 24);
    if (emulator && request.headers.get('x-test-parley')) data._testParley = String(request.headers.get('x-test-parley')).slice(0, 12);
    if (emulator && request.headers.get('x-test-sky')) data._testSky = true;
    if (emulator && request.headers.get('x-test-seabed')) data._testSeabed = true;
    if (emulator && request.headers.get('x-test-hidden')) data._testHidden = String(request.headers.get('x-test-hidden')).slice(0, 48);
    if (emulator && request.headers.get('x-test-family')) data._testFamily = String(request.headers.get('x-test-family')).slice(0, 12);
    if (emulator && request.headers.get('x-test-love')) data._testLove = String(request.headers.get('x-test-love')).slice(0, 60);
    if (emulator && request.headers.get('x-test-rites')) data._testRites = String(request.headers.get('x-test-rites')).slice(0, 200);
    if (emulator && request.headers.get('x-test-joint')) data._testJoint = String(request.headers.get('x-test-joint')).slice(0, 40);
    if (emulator && request.headers.get('x-test-fish')) data._testFish = String(request.headers.get('x-test-fish')).slice(0, 16);
    if (emulator && request.headers.get('x-test-isle2')) data._testIsle2 = Number(request.headers.get('x-test-isle2'));
    if (emulator && request.headers.get('x-test-incident')) data._testIncident = String(request.headers.get('x-test-incident')).slice(0, 12);
    if (emulator && request.headers.get('x-test-life')) data._testLife = String(request.headers.get('x-test-life')).slice(0, 40);
    if (emulator && request.headers.get('x-test-outcome')) data._testOutcome = String(request.headers.get('x-test-outcome')).slice(0, 12);
    if (emulator && request.headers.get('x-test-omen')) data._testOmenChance = Number(request.headers.get('x-test-omen'));
    if (emulator) data._testLocalPush = true; // lets tests subscribe a local endpoint
    if (emulator && request.headers.get('x-test-admin')) data._testAdmin = true;
    if (emulator && request.headers.get('x-test-pushtick')) data._testPushTick = String(request.headers.get('x-test-pushtick')).slice(0, 8);
    if (emulator && request.headers.get('x-test-use')) data._testUse = Number(request.headers.get('x-test-use'));
    if (emulator && request.headers.get('x-test-comm')) data._testComm = String(request.headers.get('x-test-comm')).slice(0, 80);
    if (emulator && request.headers.get('x-test-clock')) data._testClock = Number(request.headers.get('x-test-clock')); // game time only; sign-in keeps real time
    const testNow = emulator ? Number(request.headers.get('x-test-now')) : NaN;
    const now = Number.isFinite(testNow) && testNow > 0 ? testNow : Date.now();
    // v313: the first request of a visit carries its token in the body, which spares the browser the extra permission request.
    const inBody = typeof data?.idToken === 'string' ? data.idToken : ''; if (data && typeof data === 'object') delete data.idToken;
    const bearer = /^Bearer (.+)$/.exec(request.headers.get('authorization') || '')?.[1] || inBody;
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
