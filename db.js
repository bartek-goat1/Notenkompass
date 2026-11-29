/* Notenkompass – IndexedDB-Speicher */
(function (root) {
  'use strict';

  const NAME = 'notenkompass';
  const VERSION = 1;
  const STORES = ['semesters', 'subjects', 'todos', 'settings'];
  let dbPromise = null;

  function open() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(NAME, VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        for (const s of ['semesters', 'subjects', 'todos']) {
          if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('settings')) db.createObjectStore('settings', { keyPath: 'key' });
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

  async function getAll(store) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const req = db.transaction(store).objectStore(store).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async function put(store, obj) {
    const db = await open();
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).put(JSON.parse(JSON.stringify(obj)));
    return finish(tx);
  }

  async function remove(store, ids) {
    const db = await open();
    const tx = db.transaction(store, 'readwrite');
    for (const id of [].concat(ids)) tx.objectStore(store).delete(id);
    return finish(tx);
  }

  /** Ersetzt den kompletten Datenbestand in einer Transaktion. */
  async function replaceAll(data) {
    const db = await open();
    const tx = db.transaction(STORES, 'readwrite');
    for (const s of STORES) {
      const os = tx.objectStore(s);
      os.clear();
      for (const o of data[s] || []) os.put(o);
    }
    return finish(tx);
  }

  async function loadAll() {
    const [semesters, subjects, todos, settings] = await Promise.all(STORES.map(getAll));
    return { semesters, subjects, todos, settings };
  }

  root.DB = { open, getAll, put, remove, replaceAll, loadAll };
})(window);
