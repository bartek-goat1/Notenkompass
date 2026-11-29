/**
 * Notenkompass – Push-Server (Cloudflare Worker)
 *
 * - POST /subscribe    { subscription }  -> Gerät für die tägliche Erinnerung anmelden
 * - POST /unsubscribe  { endpoint }      -> Gerät abmelden
 * - POST /test         { endpoint }      -> sofort einen Test-Weckruf an dieses Gerät senden
 * - POST /sync/get     { id }            -> verschlüsselten Datenstand holen
 * - POST /sync/put     { id, baseVersion, blob } -> verschlüsselten Datenstand speichern (409 bei Konflikt)
 * - POST /ping         { id, v, p, m }   -> anonyme Nutzungszählung (Analytics Engine "notenkompass_usage")
 * - Cron (5 und 6 Uhr UTC)               -> um 7 Uhr deutscher Zeit alle Geräte wecken
 *
 * Gesendet wird nur ein verschlüsselter Weckruf {"type":"daily"}. Den Text (To-dos, Klausuren)
 * baut die App auf dem Gerät selbst – der Server kennt nur die Geräte-Adressen, keine Noten oder To-dos.
 *
 * Bindings (im Cloudflare-Dashboard):
 *   SUBS               KV-Namespace
 *   VAPID_PUBLIC_KEY   Variable (öffentlicher Schlüssel)
 *   VAPID_PRIVATE_KEY  Secret   (privater Schlüssel)
 *   USAGE              Analytics Engine Dataset "notenkompass_usage" (optional)
 */

const SUBJECT = 'https://bartek-goat1.github.io/Notenkompass/';
const ALLOWED_ORIGINS = ['https://bartek-goat1.github.io', 'http://localhost:8123'];
const ALLOWED_PUSH_HOSTS = /(^|\.)(push\.apple\.com|fcm\.googleapis\.com|googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const cors = {
      'Access-Control-Allow-Origin': ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Vary': 'Origin'
    };
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const url = new URL(request.url);
    const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

    if (request.method === 'GET' && url.pathname === '/') return json({ ok: true, app: 'notenkompass-push' });
    if (request.method !== 'POST') return json({ error: 'not found' }, 404);

    let body;
    try { body = await request.json(); } catch { return json({ error: 'invalid json' }, 400); }

    if (url.pathname === '/subscribe') {
      const sub = body && body.subscription;
      if (!validSubscription(sub)) return json({ error: 'invalid subscription' }, 400);
      const k = await keyFor(sub.endpoint);
      const old = await env.SUBS.get(k);
      const same = old && (() => { const o = JSON.parse(old); return o.keys.p256dh === sub.keys.p256dh && o.keys.auth === sub.keys.auth; })();
      if (!same) await env.SUBS.put(k, JSON.stringify({ endpoint: sub.endpoint, keys: sub.keys, updated: Date.now() }));
      return json({ ok: true });
    }

    // ---------- Synchronisation (Daten sind auf dem Gerät verschlüsselt) ----------
    if (url.pathname === '/sync/get') {
      if (!validSyncId(body.id)) return json({ error: 'invalid id' }, 400);
      const stored = await env.SUBS.get('sync:' + body.id);
      return json(stored ? JSON.parse(stored) : { version: 0, blob: null });
    }

    if (url.pathname === '/sync/put') {
      if (!validSyncId(body.id)) return json({ error: 'invalid id' }, 400);
      if (typeof body.blob !== 'string' || body.blob.length > MAX_SYNC_BYTES) return json({ error: 'invalid blob' }, 400);
      const stored = await env.SUBS.get('sync:' + body.id);
      const current = stored ? JSON.parse(stored) : { version: 0, blob: null };
      if ((body.baseVersion || 0) !== current.version) return json({ error: 'conflict', ...current }, 409);
      const next = { version: current.version + 1, blob: body.blob, updated: Date.now() };
      await env.SUBS.put('sync:' + body.id, JSON.stringify(next));
      return json({ ok: true, version: next.version });
    }

    // ---------- Anonyme Nutzungszählung (Analytics Engine, keine KV-Schreibvorgänge) ----------
    if (url.pathname === '/ping') {
      const id = typeof body.id === 'string' && /^[A-Za-z0-9-]{8,64}$/.test(body.id) ? body.id : null;
      if (!id) return json({ error: 'invalid id' }, 400);
      const p = ['ios', 'android', 'desktop'].includes(body.p) ? body.p : 'other';
      const m = body.m === 'app' ? 'app' : 'web';
      const v = String(body.v || '').slice(0, 16);
      if (env.USAGE) env.USAGE.writeDataPoint({ blobs: [id, p, m, v], doubles: [1], indexes: [id] });
      return json({ ok: true });
    }

    if (url.pathname === '/unsubscribe') {
      if (!body || typeof body.endpoint !== 'string') return json({ error: 'endpoint missing' }, 400);
      await env.SUBS.delete(await keyFor(body.endpoint));
      return json({ ok: true });
    }

    if (url.pathname === '/test') {
      if (!body || typeof body.endpoint !== 'string') return json({ error: 'endpoint missing' }, 400);
      const stored = await env.SUBS.get(await keyFor(body.endpoint));
      if (!stored) return json({ error: 'not subscribed' }, 404);
      const status = await sendPush(JSON.parse(stored), env);
      return json({ ok: status >= 200 && status < 300, status });
    }

    return json({ error: 'not found' }, 404);
  },

  async scheduled(event, env, ctx) {
    const hour = Number(new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', hour: 'numeric', hourCycle: 'h23' })
      .formatToParts(new Date()).find(p => p.type === 'hour').value);
    if (hour !== 7) return; // zweiter Cron-Lauf (Sommer-/Winterzeit) – nichts tun
    ctx.waitUntil(sendToAll(env));
  }
};

async function sendToAll(env) {
  let cursor, sent = 0, removed = 0;
  do {
    const page = await env.SUBS.list({ prefix: 'sub:', cursor });
    for (const { name } of page.keys) {
      const raw = await env.SUBS.get(name);
      if (!raw) continue;
      const status = await sendPush(JSON.parse(raw), env);
      if (status === 404 || status === 410) { await env.SUBS.delete(name); removed++; }
      else if (status >= 200 && status < 300) sent++;
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  console.log(`Erinnerung: ${sent} gesendet, ${removed} abgelaufene Geräte entfernt`);
}

const MAX_SYNC_BYTES = 2 * 1024 * 1024;
const validSyncId = id => typeof id === 'string' && /^[A-Za-z0-9_-]{43}$/.test(id);

function validSubscription(s) {
  if (!s || typeof s.endpoint !== 'string' || s.endpoint.length > 2000) return false;
  if (!s.keys || typeof s.keys.p256dh !== 'string' || typeof s.keys.auth !== 'string') return false;
  let u;
  try { u = new URL(s.endpoint); } catch { return false; }
  return u.protocol === 'https:' && ALLOWED_PUSH_HOSTS.test(u.hostname);
}

async function keyFor(endpoint) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint));
  return 'sub:' + b64u(new Uint8Array(hash));
}

// ---------- Web-Push (VAPID RFC 8292 + Verschlüsselung aes128gcm RFC 8291) ----------

async function sendPush(sub, env) {
  try {
    const jwt = await vapidJwt(new URL(sub.endpoint).origin, env);
    const body = await encryptPayload(sub, new TextEncoder().encode(JSON.stringify({ type: 'daily' })));
    const res = await fetch(sub.endpoint, {
      method: 'POST',
      headers: {
        'TTL': String(3 * 3600),
        'Urgency': 'high',
        'Content-Encoding': 'aes128gcm',
        'Content-Type': 'application/octet-stream',
        'Authorization': `vapid t=${jwt}, k=${env.VAPID_PUBLIC_KEY}`
      },
      body
    });
    if (res.status >= 300) console.log('Push-Status', res.status, await res.text());
    return res.status;
  } catch (e) {
    console.log('Push-Fehler', e && e.message);
    return 0;
  }
}

async function hmac(key, data) {
  const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, data));
}
const concat = (...arrs) => {
  const out = new Uint8Array(arrs.reduce((n, a) => n + a.length, 0));
  let o = 0;
  for (const a of arrs) { out.set(a, o); o += a.length; }
  return out;
};
const utf8 = s => new TextEncoder().encode(s);

/** RFC 8291: Nachricht für das Gerät verschlüsseln. */
async function encryptPayload(sub, plaintext, fixed = {}) {
  const uaPublic = fromB64u(sub.keys.p256dh);
  const authSecret = fromB64u(sub.keys.auth);

  const asKeys = fixed.asKeys || await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPublic = new Uint8Array(await crypto.subtle.exportKey('raw', asKeys.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, asKeys.privateKey, 256));

  const prkKey = await hmac(authSecret, shared);
  const ikm = (await hmac(prkKey, concat(utf8('WebPush: info\0'), uaPublic, asPublic, new Uint8Array([1])))).slice(0, 32);
  const salt = fixed.salt || crypto.getRandomValues(new Uint8Array(16));
  const prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, concat(utf8('Content-Encoding: aes128gcm\0'), new Uint8Array([1])))).slice(0, 16);
  const nonce = (await hmac(prk, concat(utf8('Content-Encoding: nonce\0'), new Uint8Array([1])))).slice(0, 12);

  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, concat(plaintext, new Uint8Array([2]))));

  const header = new Uint8Array(16 + 4 + 1 + asPublic.length);
  header.set(salt, 0);
  new DataView(header.buffer).setUint32(16, 4096);
  header[20] = asPublic.length;
  header.set(asPublic, 21);
  return concat(header, cipher);
}

let signingKey;
async function vapidJwt(audience, env) {
  if (!signingKey) {
    const pub = fromB64u(env.VAPID_PUBLIC_KEY); // 0x04 || x || y
    signingKey = await crypto.subtle.importKey('jwk', {
      kty: 'EC', crv: 'P-256',
      x: b64u(pub.slice(1, 33)), y: b64u(pub.slice(33, 65)),
      d: env.VAPID_PRIVATE_KEY, ext: true
    }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  }
  const enc = o => b64u(new TextEncoder().encode(JSON.stringify(o)));
  const unsigned = `${enc({ typ: 'JWT', alg: 'ES256' })}.${enc({ aud: audience, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: SUBJECT })}`;
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, signingKey, new TextEncoder().encode(unsigned));
  return `${unsigned}.${b64u(new Uint8Array(sig))}`;
}

function b64u(bytes) {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromB64u(s) {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - s.length % 4) % 4));
  return Uint8Array.from(b, c => c.charCodeAt(0));
}

// Nur für Tests
export const _test = { encryptPayload, vapidJwt, b64u, fromB64u };
