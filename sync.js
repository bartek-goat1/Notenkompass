/* Notenkompass – Synchronisation zwischen Geräten (Ende-zu-Ende-verschlüsselt)
 *
 * - Ein zufälliger Sync-Code (100 Bit) verbindet die Geräte.
 * - Aus dem Code werden lokal abgeleitet: eine Speicher-ID für den Server und ein AES-Schlüssel.
 *   Der Server sieht nur die ID und verschlüsselte Daten – nie den Code, nie Noten oder To-dos.
 * - Zusammenführen pro Datensatz: die neueste Änderung (_mod) gewinnt, Löschungen über Tombstones.
 */
(function (root) {
  'use strict';

  const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // Crockford Base32 (ohne I, L, O, U)
  const SYNCED = ['semesters', 'subjects', 'todos'];
  const SYNC_SETTINGS = ['avgMode', 'ectsGoal', 'profile', 'onboarded'];
  const TOMBSTONE_MAX_AGE = 365 * 86400000;
  const utf8 = s => new TextEncoder().encode(s);

  // ---------- Sync-Code ----------
  function newCode() {
    const bytes = crypto.getRandomValues(new Uint8Array(20));
    const chars = Array.from(bytes, b => ALPHABET[b & 31]).join('');
    return chars.match(/.{4}/g).join('-');
  }

  /** Eingabe säubern (Kleinbuchstaben, Leerzeichen, O/0, I/1 …); null = ungültig. */
  function normalizeCode(input) {
    const s = String(input || '').toUpperCase().replace(/[^0-9A-Z]/g, '')
      .replace(/O/g, '0').replace(/[IL]/g, '1');
    if (s.length !== 20 || [...s].some(c => !ALPHABET.includes(c))) return null;
    return s.match(/.{4}/g).join('-');
  }

  // ---------- Schlüssel & Verschlüsselung ----------
  function b64u(bytes) {
    let s = '';
    for (const b of bytes) s += String.fromCharCode(b);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function fromB64u(s) {
    const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - s.length % 4) % 4));
    return Uint8Array.from(b, c => c.charCodeAt(0));
  }

  const derived = new Map();
  async function derive(code) {
    if (derived.has(code)) return derived.get(code);
    const ikm = await crypto.subtle.importKey('raw', utf8(code.replace(/-/g, '')), 'HKDF', false, ['deriveBits', 'deriveKey']);
    const salt = utf8('notenkompass-sync-v1');
    const idBits = await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info: utf8('id') }, ikm, 256);
    const key = await crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt, info: utf8('key') }, ikm,
      { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    const out = { id: b64u(new Uint8Array(idBits)), key };
    derived.set(code, out);
    return out;
  }

  async function encrypt(key, obj) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, utf8(JSON.stringify(obj))));
    const out = new Uint8Array(12 + ct.length);
    out.set(iv); out.set(ct, 12);
    return b64u(out);
  }

  async function decrypt(key, blob) {
    const raw = fromB64u(blob);
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw.slice(0, 12) }, key, raw.slice(12));
    return JSON.parse(new TextDecoder().decode(pt));
  }

  // ---------- Zusammenführen ----------
  const emptyDataset = () => ({ v: 1, stores: { semesters: [], subjects: [], todos: [] }, tombstones: {}, settings: { values: {}, _mod: 0 } });

  /** Führt zwei Datenstände zusammen: neueste Änderung pro Datensatz gewinnt. */
  function merge(a, b, now = Date.now()) {
    a = a || emptyDataset(); b = b || emptyDataset();
    const tombstones = {};
    for (const src of [a.tombstones || {}, b.tombstones || {}]) {
      for (const [k, t] of Object.entries(src)) {
        if (now - t < TOMBSTONE_MAX_AGE) tombstones[k] = Math.max(tombstones[k] || 0, t);
      }
    }
    const stores = {};
    for (const s of SYNCED) {
      const map = new Map();
      for (const rec of [...((a.stores || {})[s] || []), ...((b.stores || {})[s] || [])]) {
        const cur = map.get(rec.id);
        if (!cur || (rec._mod || 0) > (cur._mod || 0)) map.set(rec.id, rec);
      }
      stores[s] = [...map.values()].filter(r => !(tombstones[`${s}:${r.id}`] >= (r._mod || 0)));
    }
    const sa = a.settings || { values: {}, _mod: 0 }, sb = b.settings || { values: {}, _mod: 0 };
    const settings = (sb._mod || 0) > (sa._mod || 0) ? sb : sa;
    return { v: 1, stores, tombstones, settings };
  }

  /** Kurzer Fingerabdruck – jede Änderung erhöht _mod, daher reicht ID + _mod. */
  function fingerprint(ds) {
    const parts = [];
    for (const s of SYNCED) {
      parts.push(s + '=' + ((ds.stores || {})[s] || []).map(r => `${r.id}@${r._mod || 0}`).sort().join(','));
    }
    parts.push('t=' + Object.keys(ds.tombstones || {}).sort().join(','));
    parts.push('s=' + ((ds.settings || {})._mod || 0));
    return parts.join('|');
  }

  // ---------- Lokale Daten ----------
  async function localDataset() {
    const d = await DB.loadAll();
    const values = {};
    for (const { key, value } of d.settings) if (SYNC_SETTINGS.includes(key)) values[key] = value;
    return {
      v: 1,
      stores: { semesters: d.semesters, subjects: d.subjects, todos: d.todos },
      tombstones: await DB.getMeta('tombstones', {}),
      settings: { values, _mod: await DB.getMeta('settingsMod', 0) }
    };
  }

  async function applyDataset(ds) {
    const d = await DB.loadAll();
    const settings = d.settings.filter(s => !SYNC_SETTINGS.includes(s.key))
      .concat(Object.entries((ds.settings || {}).values || {}).map(([key, value]) => ({ key, value })));
    await DB.writeAll({ ...ds.stores, settings }, ds.tombstones || {});
    await DB.setMeta('settingsMod', (ds.settings || {})._mod || 0);
  }

  // ---------- Server ----------
  let server = '';
  async function post(path, body) {
    const res = await fetch(server.replace(/\/$/, '') + path, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 409) return { conflict: true, ...data };
    if (!res.ok) throw new Error(data.error || 'Server-Fehler ' + res.status);
    return data;
  }

  // ---------- Abgleich ----------
  let running = null;

  /** Ein Abgleich: holen, zusammenführen, lokal übernehmen, hochladen. */
  function syncNow() {
    if (!running) running = doSync().finally(() => { running = null; });
    return running;
  }

  async function doSync() {
    const cfg = await DB.getMeta('sync');
    if (!cfg || !server) return { status: 'off' };
    const { id, key } = await derive(cfg.code);
    for (let attempt = 0; attempt < 4; attempt++) {
      const remote = await post('/sync/get', { id });
      const remoteDs = remote.blob ? await decrypt(key, remote.blob) : null;
      const local = await localDataset();
      const merged = merge(local, remoteDs);
      let applied = false;
      if (fingerprint(merged) !== fingerprint(local)) { await applyDataset(merged); applied = true; }
      if (!remoteDs || fingerprint(merged) !== fingerprint(remoteDs)) {
        const r = await post('/sync/put', { id, baseVersion: remote.version || 0, blob: await encrypt(key, merged) });
        if (r.conflict) continue; // anderes Gerät war schneller -> nochmal zusammenführen
      }
      await DB.setMeta('syncLast', Date.now());
      return { status: 'ok', applied };
    }
    throw new Error('Zu viele gleichzeitige Änderungen – bitte später erneut versuchen');
  }

  /** Neues Sync-Konto: Code erzeugen, aktuelle Daten hochladen. */
  async function setup() {
    const code = newCode();
    await DB.setMeta('sync', { code, since: Date.now() });
    await syncNow();
    return code;
  }

  /** Prüft einen Code und lädt die zugehörigen Daten (ohne sie zu übernehmen). */
  async function peek(code) {
    const { id, key } = await derive(code);
    const remote = await post('/sync/get', { id });
    if (!remote.blob) return null;
    return decrypt(key, remote.blob);
  }

  /** Mit bestehendem Code verbinden: lokale Daten werden durch die Sync-Daten ersetzt. */
  async function join(code, remoteDs) {
    await applyDataset(remoteDs);
    await DB.setMeta('sync', { code, since: Date.now() });
    await DB.setMeta('syncLast', Date.now());
  }

  async function leave() {
    await DB.setMeta('sync', null);
    await DB.setMeta('syncLast', null);
  }

  root.Sync = {
    SYNC_SETTINGS,
    setServer: url => { server = url; },
    newCode, normalizeCode, derive, encrypt, decrypt, merge, fingerprint,
    syncNow, setup, peek, join, leave,
    config: () => DB.getMeta('sync'),
    lastSync: () => DB.getMeta('syncLast')
  };
})(window);
