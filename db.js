/* Notenkompass – IndexedDB-Speicher
 *
 * Für die Synchronisation merkt sich jeder Datensatz seine letzte Änderung (_mod, ms)
 * und jede Löschung eine Lösch-Markierung (Tombstone) im Store "meta".
 */
(function (root) {
  'use strict';

  const NAME = 'notenkompass';
  const VERSION = 2;
  const STORES = ['semesters', 'subjects', 'todos', 'settings'];
  const SYNCED = ['semesters', 'subjects', 'todos'];
  let dbPromise = null;
  let lastStamp = 0;

  /** Streng steigender Zeitstempel (auch bei mehreren Änderungen in derselben ms). */
  function stamp() {
    lastStamp = Math.max(Date.now(), lastStamp + 1);
    return lastStamp;
  }

  function open() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(NAME, VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        for (const s of SYNCED) {
          if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('settings')) db.createObjectStore('settings', { keyPath: 'key' });
        if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'key' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  }

  function finish(tx) {
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  }

  function reqP(req) {
    return new Promise((resolve, reject) => {
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function getAll(store) {
    const db = await open();
    return (await reqP(db.transaction(store).objectStore(store).getAll())) || [];
  }

  // ---------- Meta (Tombstones, Sync-Zustand) ----------
  async function getMeta(key, fallback = null) {
    const db = await open();
    const r = await reqP(db.transaction('meta').objectStore('meta').get(key));
    return r ? r.value : fallback;
  }
  async function setMeta(key, value) {
    const db = await open();
    const tx = db.transaction('meta', 'readwrite');
    tx.objectStore('meta').put({ key, value });
    return finish(tx);
  }

  let changeTimer = null;
  function changed() {
    if (typeof api.onChange === 'function') {
      clearTimeout(changeTimer);
      changeTimer = setTimeout(() => api.onChange(), 0);
    }
  }

  // ---------- Schreiben ----------
  async function put(store, obj) {
    if (SYNCED.includes(store)) obj._mod = stamp();
    const db = await open();
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).put(JSON.parse(JSON.stringify(obj)));
    await finish(tx);
    if (SYNCED.includes(store)) changed();
  }

  async function remove(store, ids) {
    ids = [].concat(ids);
    if (!ids.length) return;
    const db = await open();
    const stores = SYNCED.includes(store) ? [store, 'meta'] : [store];
    const tx = db.transaction(stores, 'readwrite');
    for (const id of ids) tx.objectStore(store).delete(id);
    if (SYNCED.includes(store)) {
      const meta = tx.objectStore('meta');
      const req = meta.get('tombstones');
      req.onsuccess = () => {
        const t = (req.result && req.result.value) || {};
        const now = stamp();
        for (const id of ids) t[`${store}:${id}`] = now;
        meta.put({ key: 'tombstones', value: t });
      };
    }
    await finish(tx);
    if (SYNCED.includes(store)) changed();
  }

  /**
   * Ersetzt den kompletten Datenbestand (Import, Vorlage laden, alles löschen).
   * Verschwundene Datensätze bekommen Tombstones, neue/übernommene einen Änderungsstempel.
   */
  async function replaceAll(data) {
    const before = {};
    for (const s of SYNCED) before[s] = (await getAll(s)).map(o => o.id);
    const tomb = await getMeta('tombstones', {});
    const now = stamp();
    for (const s of SYNCED) {
      const keep = new Set((data[s] || []).map(o => o.id));
      for (const id of before[s]) if (!keep.has(id)) tomb[`${s}:${id}`] = now;
      for (const o of data[s] || []) o._mod = stamp();
    }
    await writeAll(data, tomb);
    if (data.settings) await setMeta('settingsMod', stamp()); // Einstellungen gelten als geändert
    changed();
  }

  /** Schreibt einen Datenbestand 1:1 (für den Sync – ohne neue Stempel/Tombstones). */
  async function writeAll(data, tombstones) {
    const db = await open();
    const tx = db.transaction([...STORES, 'meta'], 'readwrite');
    for (const s of STORES) {
      if (!data[s]) continue;
      const os = tx.objectStore(s);
      os.clear();
      for (const o of data[s]) os.put(o);
    }
    if (tombstones) tx.objectStore('meta').put({ key: 'tombstones', value: tombstones });
    return finish(tx);
  }

  async function loadAll() {
    const [semesters, subjects, todos, settings] = await Promise.all(STORES.map(getAll));
    return { semesters, subjects, todos, settings };
  }

  const api = { open, getAll, put, remove, replaceAll, writeAll, loadAll, getMeta, setMeta, stamp, SYNCED, onChange: null };
  root.DB = api;
})(window);
