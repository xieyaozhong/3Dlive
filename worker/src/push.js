// v241 推播通知: Web Push (RFC 8030), encrypted with aes128gcm (RFC 8291) and signed with VAPID (RFC 8292).
// The worker makes its own VAPID key pair the first time it is needed and keeps it in its own storage (meta "vapid"):
// the private key never leaves the Durable Object, and nothing secret is in the repo.
import * as C from './core.js';

export const SUBJECT = 'https://xieyaozhong.github.io/3Dlive/';
export const PREFS = { visits: true, gifts: true, events: true, sign: true };
export const PREF_NAMES = { visits: '好友來拜訪', gifts: '禮物與信件', events: '節慶活動開始', sign: '晚上的簽到提醒' };
const HOSTS = ['fcm.googleapis.com', 'push.services.mozilla.com', 'push.apple.com', 'notify.windows.com'];
export const MAX_DEVICES = 4, BATCH = 25;
const enc = new TextEncoder();

export const b64u = buf => { let s = ''; for (const b of new Uint8Array(buf)) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
export const unb64u = str => { let s = String(str).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
const concat = (...parts) => { const out = new Uint8Array(parts.reduce((n, x) => n + x.length, 0)); let o = 0; for (const x of parts) { out.set(x, o); o += x.length; } return out; };
async function hmac(key, data) { const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return new Uint8Array(await crypto.subtle.sign('HMAC', k, data)); }

export function validEndpoint(url, local = false) {
  try {
    const u = new URL(url);
    if (local && u.protocol === 'http:' && u.hostname === '127.0.0.1') return true; // emulator tests only
    return u.protocol === 'https:' && HOSTS.some(h => u.hostname === h || u.hostname.endsWith('.' + h));
  } catch (e) { return false; }
}
const cleanPrefs = x => Object.fromEntries(Object.keys(PREFS).filter(k => typeof x?.[k] === 'boolean').map(k => [k, x[k]]));
export function subscribe(p, sub, prefs, now, local = false) {
  C.ensure(sub && typeof sub.endpoint === 'string' && sub.endpoint.length < 1200 && validEndpoint(sub.endpoint, local), '這個瀏覽器的通知服務不支援');
  const p256dh = String(sub.keys?.p256dh || ''), auth = String(sub.keys?.auth || '');
  C.ensure(/^[A-Za-z0-9_-]{86,88}$/.test(p256dh) && /^[A-Za-z0-9_-]{21,24}$/.test(auth), '通知金鑰格式不符');
  p.push = [{ endpoint: sub.endpoint, p256dh, auth, at: now }, ...(p.push || []).filter(s => s.endpoint !== sub.endpoint)].slice(0, MAX_DEVICES);
  p.pushPrefs = { ...PREFS, ...(p.pushPrefs || {}), ...cleanPrefs(prefs) };
  return view(p);
}
export function unsubscribe(p, endpoint) { p.push = (p.push || []).filter(s => s.endpoint !== endpoint); return view(p); }
export function setPrefs(p, prefs) { p.pushPrefs = { ...PREFS, ...(p.pushPrefs || {}), ...cleanPrefs(prefs) }; return view(p); }
export function view(p) { return { devices: (p.push || []).length, prefs: { ...PREFS, ...(p.pushPrefs || {}) } }; }
export const wants = (p, kind) => !!p?.push?.length && (p.pushPrefs?.[kind] ?? PREFS[kind]) !== false;

// Keys and encryption
export async function makeVapid() {
  const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  return { jwk: await crypto.subtle.exportKey('jwk', kp.privateKey), pub: b64u(await crypto.subtle.exportKey('raw', kp.publicKey)), at: Date.now() };
}
export async function vapidHeader(vapid, endpoint, nowSec = Math.floor(Date.now() / 1000)) {
  const head = b64u(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))), claims = b64u(enc.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: nowSec + 12 * 3600, sub: SUBJECT })));
  const key = await crypto.subtle.importKey('jwk', vapid.jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(head + '.' + claims));
  return 'vapid t=' + head + '.' + claims + '.' + b64u(sig) + ', k=' + vapid.pub;
}
export async function encrypt(sub, text) {
  const ua = unb64u(sub.p256dh), auth = unb64u(sub.auth);
  const local = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPub = new Uint8Array(await crypto.subtle.exportKey('raw', local.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const secret = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, local.privateKey, 256));
  const ikm = await hmac(await hmac(auth, secret), concat(enc.encode('WebPush: info\0'), ua, asPub, new Uint8Array([1])));
  const salt = crypto.getRandomValues(new Uint8Array(16)), prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, concat(enc.encode('Content-Encoding: aes128gcm\0'), new Uint8Array([1])))).slice(0, 16);
  const nonce = (await hmac(prk, concat(enc.encode('Content-Encoding: nonce\0'), new Uint8Array([1])))).slice(0, 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, concat(enc.encode(text), new Uint8Array([2]))));
  const head = new Uint8Array(21); head.set(salt, 0); new DataView(head.buffer).setUint32(16, 4096); head[20] = 65;
  return concat(head, asPub, ct);
}
// One message to one device. Returns the push service's HTTP status (404/410: the device is gone).
export async function send(vapid, sub, msg, fetcher = fetch) {
  const body = await encrypt(sub, JSON.stringify(msg));
  const res = await fetcher(sub.endpoint, { method: 'POST', body, headers: { TTL: '86400', Urgency: 'normal', 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', Authorization: await vapidHeader(vapid, sub.endpoint) } });
  return res.status;
}

// Scheduled messages: the festival days, and an evening reminder for players who have not signed in yet.
const TW = (y, m, d, h, mi = 0) => Date.UTC(y, m - 1, d, h - 8, mi);
export const EVENT_PUSH = [
  { key: 'xmas-eve-2026', at: TW(2026, 12, 24, 18), title: '聖誕夜', body: '今晚聖誕老人的雪橇會飛過森庭上空，點它收下禮物。' },
  { key: 'hatsumode-2027', at: TW(2026, 12, 31, 18), title: '跨年夜', body: '初詣開始了：參拜信仰值加倍，午夜還有煙火。' },
  { key: 'newyear-2027', at: TW(2027, 1, 1, 9), title: '新春祭', body: '新年快樂！新春限定抽取和福袋上架了。' },
  { key: 'seijin-2027', at: TW(2027, 1, 11, 9), title: '成人之日', body: '穿著振袖和羽織的年輕人來神社參拜，去跟他們說聲恭喜。' },
  { key: 'songshen-2027', at: TW(2027, 1, 31, 9), title: '送神', body: '主神今天騎著雲馬上天，去報告這一年的事。來送祂一程吧。' },
  { key: 'setsubun-2027', at: TW(2027, 2, 3, 9), title: '節分', body: '島上來了鬼！點牠撒豆，把鬼趕出去、把福氣請進來。' },
  { key: 'lunar-fair-2027', at: TW(2027, 2, 4, 9), title: '春節廟會', body: '春節廟會開張了：大紅燈籠、春聯和醒獅上架。' },
  { key: 'chuxi-2027', at: TW(2027, 2, 5, 18), title: '除夕', body: '除夕快樂！今天的紅包已經準備好了，也可以發紅包給朋友。' },
  { key: 'chuyi-2027', at: TW(2027, 2, 6, 9), title: '新年快樂', body: '羊年行大運！舞獅隊來島上拜年，參拜信仰值多一半。' },
  { key: 'jieshen-2027', at: TW(2027, 2, 9, 9), title: '接神', body: '主神從天上回來了，還帶了一封信給你。' },
  { key: 'valentine-2027', at: TW(2027, 2, 14, 9), title: '情人節與天公生', body: '島上飄著心形的繪馬，主神社旁也擺好了拜天公的燈座。' },
  { key: 'yuanxiao-2027', at: TW(2027, 2, 20, 18), title: '元宵節', body: '放一盞天燈，猜幾道燈謎。朋友的天燈也會飄過你的天空。' },
  { key: 'hina-2027', at: TW(2027, 3, 3, 9), title: '雛祭', body: '雛人形擺出來了，神社裡也有一座。' },
  { key: 'hanami-2027', at: TW(2027, 3, 20, 10), title: '櫻花開了', body: '花瓣飄滿整座島，島民在樹下鋪好了席子。' },
  { key: 'songkran-2027', at: TW(2027, 4, 13, 9), title: '潑水節', body: 'สวัสดีปีใหม่！小象帶著水來了，快去潑潑水。' },
];
export const SIGN_HOUR = 20, SIGN_MIN = 30, EVENT_WINDOW = 6 * 3600000;
const signAt = day => { const [y, m, d] = day.split('-').map(Number); return TW(y, m, d, SIGN_HOUR, SIGN_MIN); };
export function dueJobs(now, sent) {
  const out = EVENT_PUSH.filter(e => now >= e.at && now < e.at + EVENT_WINDOW && !sent.includes(e.key)).map(e => ({ key: e.key, kind: 'events', title: e.title, body: e.body, tag: e.key }));
  const day = C.day(now), at = signAt(day);
  if (now >= at && now < at + 3 * 3600000 && !sent.includes('sign-' + day)) out.push({ key: 'sign-' + day, kind: 'sign', day, title: '今天的島', body: '有空就回來走走：簽到會點亮一盞燈籠，累計每 7 天有一張生成券。', tag: 'sign' });
  return out;
}
export function nextJobAt(now, sent) {
  const times = EVENT_PUSH.filter(e => e.at > now && !sent.includes(e.key)).map(e => e.at);
  const day = C.day(now), today = signAt(day), tomorrow = signAt(C.day(now + 86400000));
  times.push(now < today ? today : tomorrow);
  return Math.min(...times);
}
// Who gets a scheduled message: subscribers who want this kind; the reminder only goes to players seen in the last two weeks
// who have not signed in today.
export function audience(p, job, now) {
  if (!wants(p, job.kind)) return false;
  if (job.kind === 'sign') return p.island && p.signDay !== job.day && now - (p.lastAction || 0) < 14 * 86400000;
  return true;
}
