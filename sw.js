/* Notenkompass – Service Worker
 * WICHTIG: Bei JEDER Änderung an den App-Dateien CACHE_VERSION erhöhen (v1 -> v2 …),
 * sonst bekommen installierte Apps die neuen Dateien nicht.
 */
const CACHE_VERSION = 'v17';
const CACHE = `notenkompass-${CACHE_VERSION}`;

const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './calc.js',
  './db.js',
  './profiles.js',
  './sync.js',
  './app.js',
  './manifest.json',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(ASSETS.map(url => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('notenkompass-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// ---------- Tägliche Erinnerung ----------
// Der Server (GitHub Actions) schickt um 7 Uhr nur einen leeren "Weckruf".
// Den Inhalt baut der Service Worker selbst aus den Daten auf dem Gerät –
// To-dos und Noten verlassen das Gerät also nie.

function readStore(store) {
  return new Promise(resolve => {
    const req = indexedDB.open('notenkompass');
    req.onerror = () => resolve([]);
    req.onsuccess = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(store)) { db.close(); resolve([]); return; }
      const r = db.transaction(store).objectStore(store).getAll();
      r.onsuccess = () => { db.close(); resolve(r.result || []); };
      r.onerror = () => { db.close(); resolve([]); };
    };
  });
}

const pad2 = n => String(n).padStart(2, '0');
const isoDay = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const deDate = iso => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.`;
const daysUntil = (from, to) => Math.round((new Date(to + 'T00:00:00') - new Date(from + 'T00:00:00')) / 86400000);

async function dailySummary() {
  const [todos, subjects] = await Promise.all([readStore('todos'), readStore('subjects')]);
  const today = isoDay(new Date());
  const names = Object.fromEntries(subjects.map(s => [s.id, s.name]));
  const open = todos.filter(t => !t.done).sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
  const exams = subjects
    .flatMap(s => (s.exams || []).map(e => ({ ...e, name: s.name })))
    .filter(e => e.date >= today && daysUntil(today, e.date) <= 7)
    .sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));

  const lines = [];
  for (const e of exams) {
    const d = daysUntil(today, e.date);
    const when = d === 0 ? `HEUTE${e.time ? ' ' + e.time : ''}` : d === 1 ? `morgen${e.time ? ' ' + e.time : ''}` : `in ${d} Tagen (${deDate(e.date)})`;
    lines.push(`📝 ${e.title || 'Klausur'} ${e.name}: ${when}`);
  }
  const maxTodos = Math.max(2, 6 - lines.length);
  for (const t of open.slice(0, maxTodos)) {
    const subj = t.subjectId && names[t.subjectId] ? ` · ${names[t.subjectId]}` : '';
    let when = '';
    if (t.due) when = t.due < today ? ' – überfällig!' : t.due === today ? ' – heute' : ` – bis ${deDate(t.due)}`;
    lines.push(`${t.due && t.due < today ? '⚠️' : '•'} ${t.title}${subj}${when}`);
  }
  if (open.length > maxTodos) lines.push(`+ ${open.length - maxTodos} weitere`);

  const title = open.length
    ? `Guten Morgen! ${open.length} offene${open.length === 1 ? 's To-do' : ' To-dos'}`
    : 'Guten Morgen! Keine offenen To-dos 🎉';
  return { title, body: lines.join('\n') || 'Schönen Tag!' };
}

async function showDaily() {
  const { title, body } = await dailySummary();
  return self.registration.showNotification(title, {
    body,
    icon: './icons/icon-192.png',
    badge: './icons/icon-192.png',
    tag: 'notenkompass-daily',
    data: { url: './#/todos' }
  });
}

self.addEventListener('push', event => { event.waitUntil(showDaily()); });

// Testbenachrichtigung aus den Einstellungen
self.addEventListener('message', event => {
  if (event.data === 'test-daily') event.waitUntil(showDaily());
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const url = new URL((event.notification.data && event.notification.data.url) || './', self.registration.scope).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      for (const c of list) {
        if (c.url.startsWith(self.registration.scope)) return c.focus().then(() => c.navigate ? c.navigate(url) : c);
      }
      return self.clients.openWindow(url);
    })
  );
});

// Cache first: App funktioniert komplett offline.
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    // Seite aus dem Cache, sonst Netz, offline als Rückfall die App-Startseite
    event.respondWith(
      caches.match(req, { ignoreSearch: true })
        .then(cached => cached || fetch(req))
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(cached => cached || fetch(req).then(res => {
      if (res.ok && res.type === 'basic') {
        const copy = res.clone();
        caches.open(CACHE).then(cache => cache.put(req, copy));
      }
      return res;
    }))
  );
});
