// Verifies Firebase Authentication ID tokens (RS256) with Web Crypto. No Firebase Admin SDK needed.
const GOOGLE_JWKS = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
let jwksCache = { url: '', keys: null, until: 0 };

const bytes = s => {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4);
  return Uint8Array.from(atob(b64), c => c.charCodeAt(0));
};
const json = s => JSON.parse(new TextDecoder().decode(bytes(s)));

async function signingKeys(url, now, force) {
  if (!force && jwksCache.url === url && jwksCache.keys && now < jwksCache.until) return jwksCache.keys;
  let r;
  try { r = await fetch(url); } catch (e) { throw Object.assign(new Error('JWKS fetch failed: ' + e.message), { jwks: true }); }
  if (!r.ok) throw Object.assign(new Error('JWKS fetch failed: ' + r.status), { jwks: true });
  const body = await r.json();
  const maxAge = /max-age=(\d+)/.exec(r.headers.get('cache-control') || '');
  jwksCache = { url, keys: body.keys || [], until: now + (maxAge ? Number(maxAge[1]) * 1000 : 3600000) };
  return jwksCache.keys;
}

// Throws only when Google's signing keys can't be fetched.
// Returns { uid, name, provider } or null when the token is missing, forged, expired or for another project.
// env.AUTH_EMULATOR === '1' accepts unsigned Firebase Auth Emulator tokens (local development only).
export async function verifyIdToken(token, env, now = Date.now()) {
  try {
    const parts = String(token || '').split('.');
    if (parts.length !== 3) return null;
    const header = json(parts[0]), claims = json(parts[1]);
    if (env.AUTH_EMULATOR !== '1') {
      if (header.alg !== 'RS256' || !header.kid) return null;
      const url = env.JWKS_URL || GOOGLE_JWKS;
      let jwk = (await signingKeys(url, now, false)).find(k => k.kid === header.kid);
      if (!jwk) jwk = (await signingKeys(url, now, true)).find(k => k.kid === header.kid);
      if (!jwk) return null;
      const key = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: 'RS256', ext: true },
        { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
      const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, bytes(parts[2]), new TextEncoder().encode(parts[0] + '.' + parts[1]));
      if (!ok) return null;
    }
    const project = env.FIREBASE_PROJECT_ID, t = Math.floor(now / 1000);
    if (!project || claims.aud !== project || claims.iss !== 'https://securetoken.google.com/' + project) return null;
    if (typeof claims.sub !== 'string' || !claims.sub || claims.sub.length > 128) return null;
    if (!(claims.exp > t) || claims.iat > t + 300 || (claims.auth_time && claims.auth_time > t + 300)) return null;
    return { uid: claims.sub, name: typeof claims.name === 'string' ? claims.name : '', provider: claims.firebase?.sign_in_provider || '' };
  } catch (e) {
    if (e && e.jwks) throw e;
    console.error('token verification error', e && e.message);
    return null;
  }
}
