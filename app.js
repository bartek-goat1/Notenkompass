/* Notenkompass – App-Logik */
(function () {
  'use strict';

  const C = window.Calc;
  const APP_VERSION = '1.1.0';
  const APP_URL = 'https://bartek-goat1.github.io/Notenkompass/';
  // Link zum Feedback-Formular (z. B. Google Formular). Leer = Feedback-Knopf ausgeblendet.
  const FEEDBACK_URL = 'https://forms.gle/1wU6WjbBFwkfBicx6';
  // Formular, um einen fehlenden Studiengang zu wünschen
  const WISH_PROGRAM_URL = 'https://forms.gle/Hu5LAxH1V7Z59on36';

  // ---------- Zustand ----------
  const DEFAULT_SETTINGS = {
    theme: 'system',        // system | light | dark
    avgMode: 'truncate',    // truncate | exact
    ectsGoal: 180,
    lastBackup: null,       // ISO-Zeitstempel
    wish: '',
    remainingOverride: ''
  };
  const state = { semesters: [], subjects: [], todos: [], settings: { ...DEFAULT_SETTINGS }, persisted: null };

  // ---------- Hilfen ----------
  const $ = sel => document.querySelector(sel);
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const fmtDate = iso => { if (!iso) return ''; const [y, m, d] = iso.slice(0, 10).split('-'); return `${d}.${m}.${y}`; };
  const daysBetween = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 86400000);
  const gradeLabel = g => C.formatGrade(g);

  const ICON = {
    back: '<svg viewBox="0 0 24 24"><path d="M15.4 4.6 14 3.2 5.2 12l8.8 8.8 1.4-1.4L8 12z"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z"/></svg>',
    edit: '<svg viewBox="0 0 24 24"><path d="M4 17.2V20h2.8l8.3-8.3-2.8-2.8zm15.7-9.5a1 1 0 0 0 0-1.4l-2-2a1 1 0 0 0-1.4 0l-1.6 1.6 2.8 2.8z"/></svg>',
    chev: '<svg class="chev" viewBox="0 0 24 24"><path d="m9 5.6 1.4-1.4L18.2 12l-7.8 7.8L9 18.4l6.4-6.4z"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M9.5 16.2 5.3 12l-1.4 1.4 5.6 5.6L21.1 7.4 19.7 6z"/></svg>',
    grade: '<svg viewBox="0 0 24 24"><path d="M3 18h2.3l1-3h4.4l1 3H14L9.6 6H7.4zm4-5 1.5-4.4L10 13zm9.2 4.8-2.6-2.6L15 13.8l1.2 1.2 4.4-4.4L22 12z"/></svg>',
    note: '<svg viewBox="0 0 24 24"><path d="M5 3h10l4 4v14H5zm9 1.5V8h3.5zM8 12h8v-1.5H8zm0 3.5h8V14H8zm0 3.5h5v-1.5H8z"/></svg>',
    todo: '<svg viewBox="0 0 24 24"><path d="M4 5h3v3H4zm5 .7h11v1.6H9zM4 10.5h3v3H4zm5 .7h11v1.6H9zM4 16h3v3H4zm5 .7h11v1.6H9z"/></svg>',
    target: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm0 18a8 8 0 1 1 8-8 8 8 0 0 1-8 8zm0-13a5 5 0 1 0 5 5 5 5 0 0 0-5-5zm0 8a3 3 0 1 1 3-3 3 3 0 0 1-3 3z"/></svg>',
    ects: '<svg viewBox="0 0 24 24"><path d="M12 3 1 9l11 6 9-4.9V17h2V9zM5 13.2v4L12 21l7-3.8v-4L12 17z"/></svg>',
    info: '<svg viewBox="0 0 24 24"><path d="M11 7h2v2h-2zm0 4h2v6h-2zm1-9a10 10 0 1 0 10 10A10 10 0 0 0 12 2z"/></svg>',
    warn: '<svg viewBox="0 0 24 24"><path d="M1 21h22L12 2zm12-3h-2v-2h2zm0-4h-2v-4h2z"/></svg>',
    ok: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm-2 15-5-5 1.4-1.4 3.6 3.6 7.6-7.6L19 8z"/></svg>',
    cal: '<svg viewBox="0 0 24 24"><path d="M7 2v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2V2h-2v2H9V2zM5 9h14v11H5z"/></svg>',
    gear: '<svg viewBox="0 0 24 24"><path d="M12 8a4 4 0 1 0 4 4 4 4 0 0 0-4-4zm8.4 5 .1-1-.1-1 2.1-1.6-2-3.5-2.5 1a7 7 0 0 0-1.7-1L16 3.3h-4l-.4 2.6a7 7 0 0 0-1.7 1l-2.5-1-2 3.5L7.6 11l-.1 1 .1 1-2.1 1.6 2 3.5 2.5-1a7 7 0 0 0 1.7 1l.4 2.6h4l.4-2.6a7 7 0 0 0 1.7-1l2.5 1 2-3.5z"/></svg>',
    save: '<svg viewBox="0 0 24 24"><path d="M5 20h14v-2H5zm7-3 6-6-1.4-1.4L13 13.2V3h-2v10.2L7.4 9.6 6 11z"/></svg>',
    upload: '<svg viewBox="0 0 24 24"><path d="M5 20h14v-2H5zm6-4h2V7.8l3.6 3.6L18 10l-6-6-6 6 1.4 1.4L11 7.8z"/></svg>',
    bell: '<svg viewBox="0 0 24 24"><path d="M12 22a2 2 0 0 0 2-2h-4a2 2 0 0 0 2 2zm6-6V11a6 6 0 0 0-5-5.9V4a1 1 0 0 0-2 0v1.1A6 6 0 0 0 6 11v5l-2 2v1h16v-1z"/></svg>'
  };

  // ---------- Datenzugriff ----------
  const semesterById = id => state.semesters.find(s => s.id === id);
  const subjectById = id => state.subjects.find(s => s.id === id);
  const subjectsOf = semId => state.subjects.filter(s => s.semesterId === semId).sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''));
  const sortedSemesters = () => [...state.semesters].sort((a, b) =>
    (a.order ?? 1e9) - (b.order ?? 1e9) || (a.createdAt || '').localeCompare(b.createdAt || ''));
  const hasData = () => state.semesters.length || state.subjects.length || state.todos.length;
  const needsOnboarding = () => !state.settings.onboarded && !hasData();

  async function saveSetting(key, value) {
    state.settings[key] = value;
    await DB.put('settings', { key, value });
    if (Sync.SYNC_SETTINGS.includes(key)) {
      await DB.setMeta('settingsMod', DB.stamp());
      scheduleSync(4000);
    }
  }

  // ---------- Synchronisation ----------
  const syncInfo = { code: null, last: null, error: null, busy: false };
  let syncTimer = null;
  const syncHint = () => syncInfo.code ? '\n\nDa Sync aktiv ist, gilt das auch für deine anderen Geräte.' : '';

  async function refreshSyncInfo() {
    const cfg = await Sync.config();
    syncInfo.code = cfg ? cfg.code : null;
    syncInfo.last = await Sync.lastSync();
  }

  function scheduleSync(delay = 0) {
    if (!syncInfo.code) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(runSync, delay);
  }

  async function runSync() {
    if (!syncInfo.code || !navigator.onLine) return;
    // Nicht mitten in einer Eingabe die Ansicht austauschen
    const el = document.activeElement;
    if (document.querySelector('.backdrop') || (el && /INPUT|TEXTAREA|SELECT/.test(el.tagName))) { scheduleSync(3000); return; }
    syncInfo.busy = true;
    try {
      const res = await Sync.syncNow();
      syncInfo.error = null;
      if (res.applied) { await loadState(); applyTheme(); render(); }
      else if (parseRoute().name === 'settings') render();
    } catch (e) {
      syncInfo.error = e.message;
      if (parseRoute().name === 'settings') render();
    } finally {
      syncInfo.busy = false;
      syncInfo.last = await Sync.lastSync();
    }
  }

  function agoText(ts) {
    if (!ts) return 'noch nie';
    const s = Math.round((Date.now() - ts) / 1000);
    if (s < 60) return 'gerade eben';
    if (s < 3600) return `vor ${Math.round(s / 60)} Min.`;
    if (s < 86400) return `vor ${Math.round(s / 3600)} Std.`;
    return fmtDate(new Date(ts).toISOString());
  }

  function syncCardHtml() {
    if (!PUSH_SERVER) return '';
    const body = syncInfo.code
      ? `${syncInfo.error
          ? `<div class="banner" style="margin-bottom:12px">${ICON.warn}<div class="small">Letzter Abgleich fehlgeschlagen: ${esc(syncInfo.error)}</div></div>`
          : `<div class="banner ok" style="margin-bottom:12px">${ICON.ok}<div class="small">Verbunden – Änderungen werden automatisch übertragen. Zuletzt abgeglichen: ${agoText(syncInfo.last)}</div></div>`}
        <details class="past-exams" style="margin-top:0"><summary>Sync-Code anzeigen (für weitere Geräte)</summary>
          <div class="sync-code">${esc(syncInfo.code)}</div>
          <button class="btn small" data-action="sync-copy">Code kopieren</button></details>
        <div class="btn-row" style="margin-top:10px">
          <button class="btn" data-action="sync-now">Jetzt abgleichen</button>
          <button class="btn danger" data-action="sync-leave">Sync beenden</button>
        </div>`
      : `<div class="small" style="margin-bottom:12px">Gleiche Noten, To-dos und Klausuren automatisch zwischen deinen Geräten ab (z. B. Handy und iPad). Ende-zu-Ende-verschlüsselt: Der Server kann deine Daten nicht lesen.</div>
        <div class="btn-row">
          <button class="btn primary" data-action="sync-setup">Sync einrichten</button>
          <button class="btn" data-action="sync-join">Mit Code verbinden</button>
        </div>`;
    return `<section class="card"><div class="card-title">${ICON.upload}<span>Geräte synchronisieren</span></div>${body}</section>`;
  }

  function showCode(code) {
    openSheet({
      title: 'Dein Sync-Code',
      submitLabel: 'Fertig',
      body: `<div class="small">Gib diesen Code auf deinem anderen Gerät ein: <b>Einstellungen → Geräte synchronisieren → Mit Code verbinden</b>.</div>
        <div class="sync-code big">${esc(code)}</div>
        <button type="button" class="btn block" data-action="sync-copy">Code kopieren</button>
        <div class="banner" style="margin-top:14px">${ICON.warn}<div class="small"><b>Schreib dir den Code auf.</b> Er ist gleichzeitig der Schlüssel zu deinen verschlüsselten Daten – ohne ihn kann niemand (auch nicht der Server) sie wiederherstellen. Gib ihn nicht weiter.</div></div>`,
      onSubmit: () => true
    });
  }

  function joinForm() {
    openSheet({
      title: 'Mit Code verbinden',
      submitLabel: 'Verbinden',
      body: `<label class="field"><span class="label">Sync-Code von deinem anderen Gerät</span>
          <input class="input mono-input" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"></label>
        <div class="hint">Den Code findest du auf dem anderen Gerät unter Einstellungen → Geräte synchronisieren → Sync-Code anzeigen.</div>`,
      onSubmit: async fd => {
        const code = Sync.normalizeCode(fd.get('code'));
        if (!code) { toast('Der Code hat 20 Zeichen (Buchstaben und Ziffern)'); return false; }
        let remote;
        try { remote = await Sync.peek(code); }
        catch (e) { toast(/decrypt|operation/i.test(e.message) ? 'Code passt nicht zu den gespeicherten Daten' : 'Server nicht erreichbar: ' + e.message); return false; }
        if (!remote) { toast('Zu diesem Code gibt es keine Daten – bitte Code prüfen'); return false; }
        if (hasData()) {
          const n = remote.stores.subjects.length, t = remote.stores.todos.length;
          const ok = await confirmDialog('Daten dieses Geräts ersetzen?',
            `Die Daten auf diesem Gerät werden durch die synchronisierten Daten ersetzt (${n} Fächer, ${t} To-dos).\nWas nur auf diesem Gerät eingetragen ist, geht verloren – exportiere es vorher, falls du es brauchst.`, 'Ersetzen');
          if (!ok) return false;
        }
        await Sync.join(code, remote);
        await loadState();
        await refreshSyncInfo();
        applyTheme();
        toast('Verbunden – Daten übernommen');
        location.hash = '#/';
      }
    });
  }
  async function saveSubject(s) { s.updatedAt = new Date().toISOString(); await DB.put('subjects', s); }

  // ---------- UI-Bausteine ----------
  function tile(g, cls = '') {
    if (g === null || g === undefined) return `<span class="tile empty ${cls}">–</span>`;
    return `<span class="tile ${cls}" style="--c:${C.gradeColor(g)}">${gradeLabel(g)}</span>`;
  }
  function subjectTile(s, cls = '') {
    if (s.type === 'ungraded') {
      return s.status === 'passed'
        ? `<span class="tile ${cls}" style="--c:var(--ok)" title="unbenotet, bestanden">✓</span>`
        : `<span class="tile empty ${cls}" title="unbenotet">u</span>`;
    }
    return tile(C.subjectGrade(s), cls);
  }
  const statusBadge = st => `<span class="status ${esc(st)}">${esc(C.STATUS[st] || st)}</span>`;

  /** Notenauswahl: Kacheln für die üblichen Noten + Freifeld für jede Note von 1,0 bis 5,0. */
  function gradePicker(name, selected, allowNone) {
    const sel = C.num(selected);
    const isStandard = sel !== null && C.GRADES.some(g => Math.abs(sel - g) < 1e-6);
    let html = `<div class="grade-field"><div class="grade-picker" role="radiogroup">`;
    for (const g of C.GRADES) {
      const checked = sel !== null && Math.abs(sel - g) < 1e-6;
      html += `<label><input type="radio" name="${name}" value="${g}" ${checked ? 'checked' : ''}><span style="--c:${C.gradeColor(g)}">${gradeLabel(g)}</span></label>`;
    }
    if (allowNone) html += `<label class="none"><input type="radio" name="${name}" value="" ${sel === null ? 'checked' : ''}><span>keine</span></label>`;
    html += `</div>
      <label class="grade-custom"><span>Andere Note:</span>
        <input class="input" name="${name}Custom" data-grade-custom inputmode="decimal" autocomplete="off" placeholder="z. B. 2,5"
          value="${sel !== null && !isStandard ? esc(C.formatGrade(sel)) : ''}">
        <i class="tile" ${sel !== null && !isStandard ? `style="--c:${C.gradeColor(sel)}"` : 'hidden'}>${sel !== null && !isStandard ? gradeLabel(sel) : ''}</i>
      </label></div>`;
    return html;
  }

  /** Liest die Note aus Kachel oder Freifeld. { ok, value } – value null = keine Note */
  function readGrade(fd, name) {
    const raw = String(fd.get(name + 'Custom') || '').trim();
    if (raw) {
      const v = C.num(raw);
      if (v === null || v < 1 || v > 5) { toast('Bitte eine Note zwischen 1,0 und 5,0 eingeben'); return { ok: false }; }
      return { ok: true, value: Math.round(v * 100) / 100 };
    }
    return { ok: true, value: C.num(fd.get(name)) };
  }

  function seg(name, options, selected, attrs = '') {
    return `<div class="seg">${options.map(([v, l]) =>
      `<label><input type="radio" name="${name}" value="${esc(v)}" ${String(v) === String(selected) ? 'checked' : ''} ${attrs}><span>${esc(l)}</span></label>`).join('')}</div>`;
  }

  function avgHtml(avg) {
    const f = C.formatAverage(avg, state.settings.avgMode);
    return { main: f.main, exact: f.exact ? `exakt ${f.exact}` : '' };
  }

  // ---------- Toast ----------
  let toastTimer;
  function toast(msg, action) {
    const el = $('#toast');
    el.innerHTML = esc(msg) + (action ? ` <button type="button">${esc(action.label)}</button>` : '');
    if (action) el.querySelector('button').onclick = action.onClick;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), action ? 8000 : 2600);
  }

  // ---------- Sheets & Dialoge ----------
  function openSheet({ title, body, submitLabel = 'Sichern', onSubmit, onDelete, deleteLabel = 'Löschen' }) {
    const wrap = document.createElement('div');
    wrap.className = 'backdrop';
    wrap.innerHTML = `
      <form class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}" autocomplete="off">
        <div class="sheet-head">
          <button type="button" class="icon-btn" data-close>Abbrechen</button>
          <h2>${esc(title)}</h2>
          <button type="submit" class="icon-btn">${esc(submitLabel)}</button>
        </div>
        <div class="sheet-body">
          ${body}
          ${onDelete ? `<button type="button" class="btn danger block" data-delete style="margin-top:8px">${esc(deleteLabel)}</button>` : ''}
        </div>
      </form>`;
    document.body.appendChild(wrap);
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => wrap.classList.add('open'));
    const form = wrap.querySelector('form');
    const close = () => {
      wrap.classList.remove('open');
      document.body.style.overflow = '';
      setTimeout(() => wrap.remove(), 220);
    };
    wrap.addEventListener('click', e => {
      if (e.target === wrap || e.target.closest('[data-close]')) close();
    });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      try {
        const res = await onSubmit(new FormData(form), form);
        if (res !== false) { close(); render(); }
      } catch (err) { console.error(err); toast('Fehler beim Speichern'); }
    });
    if (onDelete) {
      form.querySelector('[data-delete]').addEventListener('click', async () => {
        if (await onDelete()) { close(); render(); }
      });
    }
    return { close, form };
  }

  function confirmDialog(title, message, okLabel = 'Löschen', danger = true) {
    return new Promise(resolve => {
      const wrap = document.createElement('div');
      wrap.className = 'backdrop dialog-wrap';
      wrap.innerHTML = `
        <div class="dialog" role="alertdialog" aria-modal="true">
          <h2>${esc(title)}</h2>
          <p>${esc(message)}</p>
          <div class="btn-row">
            <button type="button" class="btn" data-r="0">Abbrechen</button>
            <button type="button" class="btn ${danger ? 'danger' : 'primary'}" data-r="1">${esc(okLabel)}</button>
          </div>
        </div>`;
      document.body.appendChild(wrap);
      requestAnimationFrame(() => wrap.classList.add('open'));
      const done = v => { wrap.classList.remove('open'); setTimeout(() => wrap.remove(), 200); resolve(v); };
      wrap.addEventListener('click', e => {
        const b = e.target.closest('[data-r]');
        if (b) done(b.dataset.r === '1');
        else if (e.target === wrap) done(false);
      });
      wrap.querySelector('[data-r="1"]').focus();
    });
  }

  // ---------- Router ----------
  const navStack = [];
  function parseRoute() {
    const h = location.hash.replace(/^#\/?/, '');
    const [a, b] = h.split('/');
    if (a === 'faecher') return { name: 'subjects', tab: 'subjects', id: b };
    if (a === 'fach' && b) return { name: 'subject', tab: 'subjects', id: b };
    if (a === 'todos') return { name: 'todos', tab: 'todos' };
    if (a === 'einstellungen') return { name: 'settings', tab: 'settings' };
    return { name: 'overview', tab: 'overview' };
  }
  function goBack(fallback) {
    if (navStack.length > 1) history.back();
    else location.hash = fallback;
  }

  function setTopbar(title, left = '', right = '') {
    $('#tb-title').textContent = title;
    $('#tb-left').innerHTML = left;
    $('#tb-right').innerHTML = right;
  }

  let lastRouteKey = '';
  function render() {
    const onboarding = needsOnboarding();
    document.body.classList.toggle('onboarding', onboarding);
    if (onboarding) { $('#view').innerHTML = viewWelcome(); lastRouteKey = ''; return; }
    const r = parseRoute();
    document.querySelectorAll('.tabbar a').forEach(a => a.classList.toggle('active', a.dataset.tab === r.tab));
    const view = $('#view');
    const html = ({ overview: viewOverview, subjects: viewSubjects, subject: viewSubject, todos: viewTodos, settings: viewSettings })[r.name](r);
    view.innerHTML = html;
    updateTodoBadge();
    const key = location.hash;
    if (key !== lastRouteKey) {
      lastRouteKey = key;
      // Fächer ohne Ziel: zum laufenden Semester springen
      let semId = r.name === 'subjects' ? r.id : null;
      if (r.name === 'subjects' && !semId) {
        const running = sortedSemesters().find(sem => subjectsOf(sem.id).some(s => s.status === 'running'));
        semId = running && running !== sortedSemesters()[0] ? running.id : null;
      }
      const el = semId && document.getElementById('sem-' + semId);
      if (el) el.scrollIntoView({ block: 'start' });
      else window.scrollTo(0, 0);
    }
  }

  window.addEventListener('hashchange', () => {
    const h = location.hash;
    if (navStack.length > 1 && navStack[navStack.length - 2] === h) navStack.pop();
    else navStack.push(h);
    render();
  });

  // ---------- Studiengangs-Vorlagen ----------
  function defaultStart(profile) {
    const cur = Profiles.termKey(Profiles.currentTerm());
    const wantSummer = profile.startTerm === 'SoSe';
    const fits = Profiles.termOptions().filter(t => t.summer === wantSummer && Profiles.termKey(t) <= cur);
    return Profiles.termKey(fits.length ? fits[fits.length - 1] : Profiles.currentTerm());
  }

  function profilePickerHtml() {
    const start = defaultStart({ startTerm: 'WiSe' });
    return `
      <div class="profile-list" role="radiogroup">
        ${Profiles.list.map(p => `
          <label class="profile-card">
            <input type="radio" name="profile" value="${esc(p.id)}">
            <span>
              <strong>${esc(p.name)} (${esc(p.degree)})</strong>
              <small class="muted">${Profiles.totalEcts(p)} ECTS · ${p.semesters.length} Semester · ${Profiles.moduleCount(p)} Module · Start im ${p.startTerm === 'SoSe' ? 'Sommer' : 'Winter'}</small>
            </span>
          </label>`).join('')}
      </div>
      <label class="field"><span class="label">Studienbeginn (1. Fachsemester)</span>
        <select class="input" name="start">${Profiles.termOptions().map(t => {
          const k = Profiles.termKey(t);
          return `<option value="${k}" ${k === start ? 'selected' : ''}>${Profiles.termName(t)}</option>`;
        }).join('')}</select></label>
      <div class="hint">Die Fächer werden nach dem Studienplan auf die Semester verteilt; das aktuelle Semester ist „laufend“, die übrigen „geplant“. Schwerpunkt- und Wahlpflichtmodule sind Platzhalter zum Umbenennen. Ob ein Modul benotet ist, steht nicht im Curriculum – bitte pro Fach prüfen.</div>
      ${wishProgramHtml()}`;
  }

  async function applyProfile(profileId, startKey) {
    const p = Profiles.list.find(x => x.id === profileId);
    if (!p) return;
    const { semesters, subjects } = Profiles.build(p, startKey, uid);
    for (const t of state.todos) t.subjectId = null;
    state.settings = { ...state.settings, profile: p.id, ectsGoal: p.ectsGoal, onboarded: true };
    await DB.replaceAll({
      semesters, subjects, todos: state.todos,
      settings: Object.entries(state.settings).map(([key, value]) => ({ key, value }))
    });
    state.semesters = semesters;
    state.subjects = subjects;
  }

  function viewWelcome() {
    setTopbar('Notenkompass');
    return `
      <form class="welcome" id="welcome-form" onsubmit="return false">
        <img src="icons/icon.svg" alt="" width="84" height="84">
        <h1>Willkommen bei Notenkompass</h1>
        <p class="muted">Wähle deinen Studiengang – deine Module mit ECTS werden automatisch angelegt. Alles bleibt nur auf diesem Gerät.</p>
        ${installHintHtml(true)}
        <div class="welcome-body">
          ${profilePickerHtml()}
          <button type="button" class="btn primary block" data-action="apply-profile" style="margin-top:16px">Studiengang übernehmen</button>
          <button type="button" class="btn block" data-action="skip-onboarding" style="margin-top:10px">Ohne Vorlage starten</button>
          ${PUSH_SERVER ? `<button type="button" class="btn block" data-action="sync-join" style="margin-top:10px">${ICON.upload} Ich nutze Notenkompass schon auf einem anderen Gerät</button>` : ''}
          <p class="hint center" style="margin-top:18px">${DISCLAIMER_SHORT} <a href="#" data-action="legal-info">Mehr erfahren</a></p>
        </div>
      </form>`;
  }

  // ---------- Übersicht ----------
  function backupState() {
    const last = state.settings.lastBackup;
    const hasData = state.subjects.length || state.semesters.length || state.todos.length;
    if (!last) return { needed: !!hasData, days: null };
    const days = daysBetween(last.slice(0, 10), todayISO());
    return { needed: days > 14, days };
  }

  // ---------- Bisheriger Schnitt (inkl. laufender Fächer) ----------
  const ui = { scope: null }; // null = automatisch, 'all' oder Semester-ID

  function currentSemester() {
    return sortedSemesters().find(sem => subjectsOf(sem.id).some(s => s.status === 'running')) || null;
  }

  // ---------- Installation, Teilen, Feedback, Rechtliches, Zählung ----------
  const DISCLAIMER_SHORT = 'Inoffizielle App, keine App der Universität – alle Angaben ohne Gewähr.';
  let deferredInstall = null;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredInstall = e;
    if (['overview', 'welcome'].includes(needsOnboarding() ? 'welcome' : parseRoute().name)) render();
  });
  window.addEventListener('appinstalled', () => { deferredInstall = null; render(); });

  function platform() {
    const ua = navigator.userAgent;
    const ios = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && 'ontouchend' in document);
    return {
      ios,
      iosSafari: ios && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(ua),
      android: /Android/.test(ua),
      standalone: matchMedia('(display-mode: standalone)').matches || navigator.standalone === true
    };
  }

  /** Hinweis, die App zu installieren – nur im Browser, nicht in der installierten App. */
  function installHintHtml(onWelcome = false) {
    const p = platform();
    if (p.standalone || state.settings.installHintDismissed) return '';
    let how;
    if (p.ios && !p.iosSafari) how = 'Öffne diese Seite in <b>Safari</b> – nur dort kannst du sie auf dem iPhone/iPad als App installieren.';
    else if (p.ios) how = 'Tippe unten bzw. oben auf <b>Teilen</b> <span aria-hidden="true">⎋</span> und dann auf <b>„Zum Home-Bildschirm“</b>.';
    else if (deferredInstall) how = 'Installiere Notenkompass als App – mit Icon, offline und ohne Browserleiste.';
    else if (p.android) how = 'Tippe in Chrome auf <b>⋮</b> und dann auf <b>„App installieren“</b>.';
    else return '';
    return `<div class="banner install-hint" style="text-align:left">${ICON.save}
      <div class="grow small"><strong>Als App installieren</strong><div>${how}</div>
        ${p.ios ? '<div class="muted" style="margin-top:4px">Wichtig: Richte danach alles in der installierten App ein – Browser und App speichern getrennt.</div>' : ''}
        ${deferredInstall ? '<button class="btn small primary" style="margin-top:8px" data-action="install-app">Jetzt installieren</button>' : ''}
      </div>
      ${onWelcome ? '' : '<button class="icon-btn" data-action="install-dismiss" aria-label="Hinweis ausblenden">✕</button>'}
    </div>`;
  }

  async function shareApp() {
    const data = {
      title: 'Notenkompass',
      text: 'Notenkompass – Noten, ECTS-Schnitt, Klausurtermine und To-dos fürs Studium. Kostenlos, offline, mit fertigen Studienplänen der LUH:',
      url: APP_URL
    };
    if (navigator.share) {
      try { await navigator.share(data); return; } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(`${data.text} ${data.url}`); toast('Link kopiert – jetzt einfach einfügen und verschicken'); }
    catch { toast(APP_URL); }
  }

  function wishProgramHtml() {
    if (!WISH_PROGRAM_URL) return '';
    return `<button type="button" class="wish-program" data-action="wish-program">
      ${ICON.plus}<span><strong>Dein Studiengang fehlt?</strong><small>Hier wünschen – beliebte Wünsche kommen als Nächstes dazu.</small></span>${ICON.chev}
    </button>`;
  }

  function shareCardHtml() {
    return `<section class="card share-card">
      <strong>Gefällt dir Notenkompass?</strong>
      <div class="small muted">Empfiehl die App weiter oder sag, was besser werden soll.</div>
      <div class="btn-row" style="margin-top:12px">
        <button class="btn primary small" data-action="share-app">${ICON.upload} Teilen</button>
        ${FEEDBACK_URL ? `<button class="btn small" data-action="feedback">${ICON.note} Bewerten & Feedback</button>` : ''}
      </div>
    </section>`;
  }

  function legalInfo() {
    openSheet({
      title: 'Hinweise & Datenschutz',
      submitLabel: 'OK',
      body: `<div class="legal small">
        <h3>Haftungsausschluss</h3>
        <p>Notenkompass ist ein privates, inoffizielles Projekt und <b>keine App der Leibniz Universität Hannover</b> oder einer anderen Hochschule. Studienpläne, ECTS-Angaben und Notenberechnungen wurden sorgfältig erstellt, können aber Fehler enthalten oder veraltet sein. <b>Maßgeblich sind allein die Prüfungsordnung deines Studiengangs und die offiziellen Angaben deiner Hochschule</b> (z. B. im Prüfungsportal). Alle Angaben ohne Gewähr.</p>
        <h3>Deine Daten</h3>
        <p><b>Noten, Fächer, Notizen, Klausurtermine und To-dos bleiben auf deinem Gerät.</b> Es gibt kein Konto, keine Werbung und kein Tracking durch Dritte.</p>
        <p>Nur wenn du die jeweilige Funktion nutzt, kommuniziert die App mit dem Notenkompass-Server (betrieben bei Cloudflare):</p>
        <ul>
          <li><b>Tägliche Erinnerung:</b> Gespeichert wird die technische Push-Adresse deines Geräts (von Apple bzw. Google). Den Inhalt der Benachrichtigung erstellt die App auf deinem Gerät.</li>
          <li><b>Synchronisation:</b> Deine Daten werden auf dem Gerät mit deinem Sync-Code verschlüsselt. Der Server speichert nur diese verschlüsselten Daten und kann sie nicht lesen.</li>
          <li><b>Anonyme Nutzungszählung:</b> Einmal am Tag sendet die App eine zufällige Geräte-Kennung (ohne Bezug zu dir), die App-Version und den Gerätetyp (iOS/Android/Desktop). So lässt sich die Zahl der Nutzer schätzen. Die Daten werden nach 3 Monaten automatisch gelöscht. Abschaltbar unter Einstellungen.</li>
        </ul>
        <p>Die App selbst wird über GitHub Pages ausgeliefert; dabei fallen beim Laden technisch notwendige Server-Protokolle (z. B. IP-Adresse) an.</p>
      </div>`,
      onSubmit: () => true
    });
  }

  /** Anonyme Zählung: höchstens einmal pro Tag eine zufällige Geräte-ID senden. */
  async function usagePing() {
    if (!PUSH_SERVER || state.settings.analytics === false || !navigator.onLine) return;
    try {
      const today = todayISO();
      if ((await DB.getMeta('pingDay')) === today) return;
      let id = await DB.getMeta('installId');
      if (!id) { id = uid(); await DB.setMeta('installId', id); }
      const p = platform();
      const res = await fetch(PUSH_SERVER + '/ping', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, v: APP_VERSION, p: p.ios ? 'ios' : p.android ? 'android' : 'desktop', m: p.standalone ? 'app' : 'web' })
      });
      if (res.ok) await DB.setMeta('pingDay', today);
    } catch { /* offline – morgen wieder */ }
  }

  function provisionalCard() {
    const withGrades = sortedSemesters().filter(sem => C.summarizeProvisional(subjectsOf(sem.id)).count > 0);
    if (!withGrades.length) {
      return `<section class="card provisional">
        <div class="avg-circle empty">–</div>
        <div class="scope-title">Bisheriger Schnitt</div>
        <div class="small muted center">Trage bei einem Fach eine Teilnote ein – hier siehst du dann deinen aktuellen Stand, auch für noch laufende Fächer.</div>
      </section>`;
    }
    let scope = ui.scope;
    if (scope !== 'all' && !withGrades.some(sem => sem.id === scope)) {
      const cur = currentSemester();
      scope = cur && withGrades.includes(cur) ? cur.id : 'all';
    }
    const sem = scope === 'all' ? null : semesterById(scope);
    const subs = sem ? subjectsOf(sem.id) : state.subjects;
    const p = C.summarizeProvisional(subs);
    const f = C.formatAverage(p.average, state.settings.avgMode);
    const rows = subs
      .map(s => ({ s, g: C.subjectGrade(s) }))
      .filter(x => x.s.type !== 'ungraded' && x.g !== null)
      .sort((a, b) => a.g - b.g);
    const missing = subs.filter(s => s.type !== 'ungraded' && C.subjectGrade(s) === null).length;

    const chips = withGrades.length > 1 || sem
      ? `<div class="scope-chips">
          <button class="scope-chip ${scope === 'all' ? 'on' : ''}" data-action="set-scope" data-id="all">Gesamt</button>
          ${withGrades.map(x => `<button class="scope-chip ${scope === x.id ? 'on' : ''}" data-action="set-scope" data-id="${esc(x.id)}">${esc(x.name)}</button>`).join('')}
        </div>` : '';

    return `<section class="card provisional">
      ${chips}
      <div class="avg-circle" style="--c:${C.gradeColor(p.average)}">${f.main}</div>
      ${f.exact ? `<div class="small muted center">exakt ${f.exact}</div>` : ''}
      <div class="scope-title">${esc(sem ? sem.name : 'Alle Semester')}</div>
      <div class="small muted center" style="margin-bottom:6px">Bisheriger Schnitt · inkl. laufender Fächer · ${p.ects} ECTS</div>
      <div class="list">${rows.map(({ s, g }) => {
        const parts = (s.parts || []).filter(x => C.num(x.grade) !== null);
        const detail = C.num(s.directGrade) !== null
          ? '<span class="muted">Fachnote direkt</span>'
          : parts.map((x, i) => `<b class="${i === 0 ? 'boxed' : ''}" style="--c:${C.gradeColor(C.num(x.grade))}">${gradeLabel(C.num(x.grade))}</b>`).join('');
        return `<a class="list-item grade-row" href="#/fach/${esc(s.id)}">
          <div class="grow">
            <div class="title">${esc(s.name)}</div>
            <div class="part-chips">${detail}${s.status === 'planned' || s.status === 'failed' ? `<span class="status ${esc(s.status)}">${esc(C.STATUS[s.status])}</span>` : ''}</div>
          </div>
          <span class="grade-circle" style="--c:${C.gradeColor(g)}">${C.formatGrade(g)}</span>
        </a>`;
      }).join('')}</div>
      ${missing ? `<div class="hint center">${missing} ${missing === 1 ? 'Fach' : 'Fächer'} noch ohne Note</div>` : ''}
    </section>`;
  }

  function viewOverview() {
    setTopbar('Übersicht');
    const sum = C.summarize(state.subjects);
    const a = avgHtml(sum.average);
    const goal = C.num(state.settings.ectsGoal) || 180;
    const pct = Math.min(100, (sum.ects / goal) * 100);
    const b = backupState();
    let html = installHintHtml();

    if (b.needed && !syncInfo.code) {
      html += `<a class="banner" href="#/einstellungen" style="text-decoration:none">${ICON.warn}
        <div class="grow"><strong>Backup empfohlen</strong><div class="small muted">${b.days === null ? 'Du hast noch kein Backup exportiert.' : `Letztes Backup vor ${b.days} Tagen.`}</div></div>${ICON.chev}</a>`;
    }

    html += provisionalCard();

    html += `
      <section class="card hero">
        <div class="hero-label">Offizieller Gesamtschnitt <span class="small">(nur bestandene Fächer)</span></div>
        <div class="hero-value">
          <span class="big" style="color:${sum.average === null ? 'var(--muted)' : C.gradeColor(sum.average)}">${a.main}</span>
          ${a.exact ? `<span class="exact">${a.exact}</span>` : ''}
        </div>
        <div class="small muted">${sum.gradedCount
          ? `aus ${sum.gradedCount} benoteten ${sum.gradedCount === 1 ? 'Fach' : 'Fächern'} · ${sum.gradedEcts} ECTS benotet`
          : 'Noch keine bestandenen benoteten Fächer'}</div>
      </section>

      <section class="card">
        <div class="card-title">${ICON.ects}<span>ECTS-Fortschritt</span><span class="spacer"></span><span class="count">${sum.ects} / ${goal}</span></div>
        <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="${goal}" aria-valuenow="${sum.ects}"><i style="width:${pct}%"></i></div>
        <div class="small muted">${Math.round(pct)} % geschafft${sum.ects < goal ? ` · noch ${goal - sum.ects} ECTS` : ' · Ziel erreicht 🎉'}</div>
      </section>`;

    // Semesterübersicht
    const sems = sortedSemesters();
    html += `<section class="card"><div class="card-title">${ICON.cal}<span>Semester</span></div>`;
    if (!sems.length) {
      html += `<div class="empty" style="padding:16px"><p>Noch keine Semester angelegt.</p><a class="btn primary" href="#/faecher">Zu den Fächern</a></div>`;
    } else {
      html += '<div class="list">' + sems.map(sem => {
        const s = C.summarize(subjectsOf(sem.id));
        const av = avgHtml(s.average);
        return `<a class="list-item" href="#/faecher/${esc(sem.id)}">
          ${tile(s.average === null ? null : (state.settings.avgMode === 'exact' ? s.average : C.truncate1(s.average)))}
          <div class="grow"><div class="title">${esc(sem.name)}</div><div class="sub">${subjectsOf(sem.id).length} Fächer · ${s.ects} ECTS</div></div>
          <div class="right">Ø ${av.main}</div>${ICON.chev}</a>`;
      }).join('') + '</div>';
    }
    html += '</section>';

    // Zielrechner
    const remainingDefault = Math.max(0, goal - sum.ects);
    html += `
      <section class="card">
        <div class="card-title">${ICON.target}<span>Zielrechner</span></div>
        <div class="two-col">
          <label class="field"><span class="label">Wunschschnitt</span>
            <input class="input" id="calc-wish" inputmode="decimal" placeholder="z. B. 1,9" value="${esc(state.settings.wish)}"></label>
          <label class="field"><span class="label">Restliche benotete ECTS</span>
            <input class="input" id="calc-rest" inputmode="numeric" placeholder="${remainingDefault}" value="${esc(state.settings.remainingOverride)}"></label>
        </div>
        <div class="hint" style="margin-top:-8px">Leer = alle noch fehlenden ECTS bis zum Ziel (${remainingDefault}). Unbenotete Module ggf. abziehen.</div>
        <div id="calc-result">${goalResultHtml()}</div>
      </section>`;

    html += shareCardHtml();

    // Nächste To-dos
    const open = sortedOpenTodos().slice(0, 4);
    if (open.length) {
      html += `<section class="card"><div class="card-title">${ICON.todo}<span>Nächste To-dos</span><span class="spacer"></span><a class="small" href="#/todos" style="color:var(--accent);text-decoration:none;font-weight:600">Alle</a></div>
        <div class="list">${open.map(t => todoRow(t)).join('')}</div></section>`;
    }
    return html;
  }

  function goalResultHtml() {
    const sum = C.summarize(state.subjects);
    const goal = C.num(state.settings.ectsGoal) || 180;
    const rest = C.num(state.settings.remainingOverride) ?? Math.max(0, goal - sum.ects);
    const wish = state.settings.wish;
    if (!String(wish).trim()) return `<div class="result muted small">Gib einen Wunschschnitt ein (1,0 – 4,0).</div>`;
    const r = C.requiredAverage({ currentAverage: sum.average, gradedEcts: sum.gradedEcts, wish, remainingEcts: rest });
    if (r.status === 'invalid') return `<div class="result small">Bitte einen Schnitt zwischen 1,0 und 4,0 und mehr als 0 restliche ECTS angeben.</div>`;
    if (r.status === 'impossible') return `<div class="result">Leider nicht erreichbar – du bräuchtest <strong>${C.formatFixed(r.needed, 2)}</strong> in ${rest} ECTS (besser als 1,0).</div>`;
    if (r.status === 'safe') return `<div class="result">Schon sicher: selbst mit lauter 4,0 in den restlichen ${rest} ECTS erreichst du ${esc(String(wish).replace('.', ','))}.</div>`;
    const hint = state.settings.avgMode === 'truncate' ? '<div class="hint">Hinweis: Mit Abschneiden reicht schon ein exakter Schnitt knapp unter dem nächsten Zehntel.</div>' : '';
    return `<div class="result">Benötigter Schnitt in den restlichen ${rest} ECTS:<br><strong style="color:${C.gradeColor(r.needed)}">${C.formatFixed(r.needed, 2)}</strong> oder besser</div>${hint}`;
  }

  // ---------- Fächer (Semester-Liste) ----------
  function viewSubjects() {
    setTopbar('Fächer', '', `<button class="icon-btn" data-action="add-semester" aria-label="Semester hinzufügen">${ICON.plus}<span class="small">Semester</span></button>`);
    const sems = sortedSemesters();
    if (!sems.length) {
      return `<div class="empty">${ICON.cal}<h2>Noch keine Semester</h2><p>Lege dein erstes Semester an, z. B. „WiSe 25/26“.</p>
        <button class="btn primary" data-action="add-semester">${ICON.plus} Semester anlegen</button></div>`;
    }
    return sems.map(sem => {
      const subs = subjectsOf(sem.id);
      const s = C.summarize(subs);
      const av = avgHtml(s.average);
      return `
        <div class="section-head" id="sem-${esc(sem.id)}">
          <div class="grow">
            <h2>${esc(sem.name)}</h2>
            <div class="meta">Ø ${av.main}${av.exact ? ` <span class="small">(${av.exact})</span>` : ''} · bisher ${C.formatAverage(C.summarizeProvisional(subs).average, state.settings.avgMode).main} · ${s.ects} ECTS · ${subs.length} ${subs.length === 1 ? 'Fach' : 'Fächer'}</div>
          </div>
          <button class="icon-btn" data-action="edit-semester" data-id="${esc(sem.id)}" aria-label="Semester bearbeiten">${ICON.edit}</button>
        </div>
        <div class="subject-grid">
          ${subs.map(subjectCard).join('')}
          <button class="subject-card add" data-action="add-subject" data-id="${esc(sem.id)}">${ICON.plus.replace('<svg', '<svg style="width:28px;height:28px;fill:currentColor"')}<span>Fach hinzufügen</span></button>
        </div>`;
    }).join('');
  }

  function subjectCard(s) {
    const n = (s.parts || []).length;
    return `<a class="subject-card" href="#/fach/${esc(s.id)}">
      <div class="row">${subjectTile(s)}<span class="grow"></span>${statusBadge(s.status)}</div>
      <div class="name">${esc(s.name)}</div>
      <div class="meta"><span>${C.num(s.ects) || 0} ECTS</span>${s.type === 'ungraded' ? '<span>· unbenotet</span>' : n ? `<span>· ${n} Teilnote${n === 1 ? '' : 'n'}</span>` : ''}${C.num(s.directGrade) !== null ? '<span>· direkt</span>' : ''}</div>
    </a>`;
  }

  // ---------- Fach-Detail ----------
  function viewSubject(r) {
    const s = subjectById(r.id);
    if (!s) {
      setTopbar('Fach', `<button class="icon-btn" data-action="back" data-fallback="#/faecher">${ICON.back}</button>`);
      return `<div class="empty"><p>Dieses Fach gibt es nicht mehr.</p><a class="btn" href="#/faecher">Zu den Fächern</a></div>`;
    }
    const sem = semesterById(s.semesterId);
    setTopbar(s.name,
      `<button class="icon-btn" data-action="back" data-fallback="#/faecher/${esc(s.semesterId)}" aria-label="Zurück">${ICON.back}</button>`,
      `<button class="icon-btn" data-action="edit-subject" data-id="${esc(s.id)}" aria-label="Fach bearbeiten">${ICON.edit}</button>`);

    const g = C.subjectGrade(s);
    const src = C.gradeSource(s);
    const srcText = {
      ungraded: 'Unbenotet – zählt nur zu den ECTS',
      direct: 'Direkt eingetragen (überschreibt die Teilnoten)',
      none: 'Noch keine Note',
      weighted: 'Gewichteter Durchschnitt der Teilnoten',
      equal: 'Durchschnitt der Teilnoten (alle gleich gewichtet)'
    }[src];
    const failedByGrade = s.type !== 'ungraded' && g !== null && g > C.PASS_LIMIT;

    let html = `
      <section class="card">
        <div class="row" style="align-items:flex-start">
          <div class="grow">
            <div class="muted small">${esc(sem ? sem.name : '')}</div>
            <div class="hero-label" style="margin-top:6px">Fachnote</div>
            <div style="font-size:40px;font-weight:700;line-height:1.1;color:${g === null ? 'var(--muted)' : C.gradeColor(g)}">${s.type === 'ungraded' ? '—' : C.formatGrade(g)}</div>
            <div class="small muted">${srcText}</div>
          </div>
          <div style="text-align:right">
            <div style="font-size:28px;font-weight:700">${C.num(s.ects) || 0}</div>
            <div class="small muted">ECTS</div>
          </div>
        </div>
        ${failedByGrade ? `<div class="banner" style="margin:12px 0 0">${ICON.warn}<div class="small">Note schlechter als 4,0 – das Fach zählt als nicht bestanden (keine ECTS, nicht im Schnitt).</div></div>` : ''}
        <div style="margin-top:14px">${seg('quick-status', Object.entries(C.STATUS), s.status, `data-change="subject-status" data-id="${esc(s.id)}"`)}</div>
      </section>`;

    // Teilnoten
    if (s.type !== 'ungraded') {
      const parts = s.parts || [];
      html += `<section class="card">
        <div class="card-title">${ICON.grade}<span>Teilnoten</span><span class="count">(${parts.length})</span><span class="spacer"></span>
          <button class="btn small primary" data-action="add-part" data-id="${esc(s.id)}">${ICON.plus} Teilnote</button></div>`;
      if (parts.length) {
        html += `<div class="chips" style="margin-bottom:10px">${parts.map((p, i) =>
          `<span class="tile chip-tile" style="--c:${C.gradeColor(C.num(p.grade))}">${gradeLabel(C.num(p.grade))}<sup>${i + 1}</sup></span>`).join('')}</div>`;
        html += '<div class="list">' + parts.map(p => `
          <button class="list-item" data-action="edit-part" data-id="${esc(s.id)}" data-part="${esc(p.id)}">
            ${tile(C.num(p.grade))}
            <div class="grow"><div class="title">${esc(p.label || 'Teilnote')}</div>
              <div class="sub">${C.num(p.weight) !== null ? `<span>${C.formatGrade(C.num(p.weight))} %</span>` : '<span>ohne Gewichtung</span>'}${p.date ? `<span>· ${fmtDate(p.date)}</span>` : ''}</div></div>
            ${ICON.chev}
          </button>`).join('') + '</div>';
        if (src === 'direct') html += `<div class="hint">Die Teilnoten werden ignoriert, solange eine Fachnote direkt eingetragen ist.</div>`;
      } else {
        html += `<div class="muted small">Noch keine Teilnoten. Füge z. B. Kurzklausuren oder Hausarbeiten hinzu – oder trage die Fachnote direkt über ✎ ein.</div>`;
      }
      html += '</section>';
    }

    // Klausurtermine
    const exams = allExams().filter(e => e.subject.id === s.id);
    html += `<section class="card">
      <div class="card-title">${ICON.cal}<span>Klausurtermine</span><span class="count">(${exams.length})</span><span class="spacer"></span>
        <button class="btn small" data-action="add-exam" data-id="${esc(s.id)}">${ICON.plus} Termin</button></div>
      ${exams.length ? `<div class="list">${exams.map(e => examRow(e, false)).join('')}</div>` : '<div class="muted small">Noch kein Klausurtermin eingetragen.</div>'}
    </section>`;

    // Notizen
    const notes = [...(s.notes || [])].sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || '').localeCompare(a.createdAt || ''));
    html += `<section class="card">
      <div class="card-title">${ICON.note}<span>Notizen</span><span class="count">(${notes.length})</span><span class="spacer"></span>
        <button class="btn small" data-action="add-note" data-id="${esc(s.id)}">${ICON.plus} Notiz</button></div>
      ${notes.length ? '<div class="list">' + notes.map(n => `
        <button class="list-item" data-action="edit-note" data-id="${esc(s.id)}" data-note="${esc(n.id)}">
          <div class="grow"><div class="sub">${fmtDate(n.date)}</div><div class="note-text">${esc(n.text)}</div></div>${ICON.chev}
        </button>`).join('') + '</div>' : '<div class="muted small">Keine Notizen.</div>'}
    </section>`;

    // To-dos zum Fach
    const todos = sortTodos(state.todos.filter(t => t.subjectId === s.id));
    html += `<section class="card">
      <div class="card-title">${ICON.todo}<span>To-dos</span><span class="count">(${todos.filter(t => !t.done).length} offen)</span><span class="spacer"></span>
        <button class="btn small" data-action="add-todo" data-subject="${esc(s.id)}">${ICON.plus} To-do</button></div>
      ${todos.length ? '<div class="list">' + todos.map(t => todoRow(t, true)).join('') + '</div>' : '<div class="muted small">Keine To-dos für dieses Fach.</div>'}
    </section>`;

    html += `<button class="btn danger block" data-action="delete-subject" data-id="${esc(s.id)}">Fach löschen</button>`;
    return html;
  }

  // ---------- To-dos ----------
  function sortTodos(list) {
    return [...list].sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      if (a.done) return (b.doneAt || '').localeCompare(a.doneAt || '');
      if (a.due && b.due) return a.due.localeCompare(b.due) || (a.createdAt || '').localeCompare(b.createdAt || '');
      if (a.due) return -1;
      if (b.due) return 1;
      return (a.createdAt || '').localeCompare(b.createdAt || '');
    });
  }
  const sortedOpenTodos = () => sortTodos(state.todos.filter(t => !t.done));

  function dueInfo(t) {
    if (!t.due) return '';
    const d = daysBetween(todayISO(), t.due);
    if (t.done) return `<span class="due">${fmtDate(t.due)}</span>`;
    if (d < 0) return `<span class="due overdue">überfällig · ${fmtDate(t.due)}</span>`;
    if (d === 0) return `<span class="due today">heute fällig</span>`;
    if (d === 1) return `<span class="due">morgen</span>`;
    return `<span class="due">${fmtDate(t.due)}${d <= 7 ? ` · in ${d} Tagen` : ''}</span>`;
  }

  function todoRow(t, hideSubject) {
    const sub = t.subjectId ? subjectById(t.subjectId) : null;
    const overdue = !t.done && t.due && t.due < todayISO();
    return `<div class="list-item todo ${t.done ? 'done' : ''} ${overdue ? 'overdue-row' : ''}">
      <button class="check ${t.done ? 'on' : ''}" data-action="toggle-todo" data-id="${esc(t.id)}" aria-label="${t.done ? 'Als offen markieren' : 'Abhaken'}">${ICON.check}</button>
      <button class="grow" data-action="edit-todo" data-id="${esc(t.id)}" style="border:0;background:none;text-align:left;padding:4px 0;color:inherit">
        <div class="title">${esc(t.title)}</div>
        <div class="sub">${dueInfo(t)}${sub && !hideSubject ? `<span class="tag">${esc(sub.name)}</span>` : ''}</div>
      </button>
    </div>`;
  }

  // ---------- Tägliche Erinnerung (Web-Push) ----------
  // Öffentlicher VAPID-Schlüssel; der private liegt nur als GitHub-Secret vor.
  const VAPID_PUBLIC_KEY = 'BJAqIoQLwGm1T_YLgt1GM_fI0vLSiBDB2KG9z8qhUs3yJp5o5XoK8L4UlJzJW6AtS4pbwq7dudEazJKylhsNu_c';
  // Adresse des Push-Servers (Cloudflare Worker, siehe server/worker.js).
  // Leer = alter Weg über GitHub Actions (Geräte-Code von Hand eintragen).
  const PUSH_SERVER = 'https://notenkompass-push.bartosz-j-piskon.workers.dev';
  const push = { supported: false, subscription: null, registered: null };

  async function pushServer(path, body) {
    const res = await fetch(PUSH_SERVER.replace(/\/$/, '') + path, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Server-Fehler ' + res.status);
    return data;
  }

  /** Gerät beim Server (erneut) anmelden – idempotent, läuft bei jedem App-Start. */
  async function registerAtServer() {
    if (!PUSH_SERVER || !push.subscription) return;
    try { await pushServer('/subscribe', { subscription: push.subscription.toJSON() }); push.registered = true; }
    catch { push.registered = false; }
  }

  function b64uToBytes(s) {
    const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - s.length % 4) % 4));
    return Uint8Array.from(b, c => c.charCodeAt(0));
  }

  async function refreshPush() {
    push.supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
    if (!push.supported) return;
    try {
      const reg = await navigator.serviceWorker.ready;
      push.subscription = await reg.pushManager.getSubscription();
    } catch { push.subscription = null; }
    await registerAtServer();
  }

  function pushCardHtml() {
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && 'ontouchend' in document);
    const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    let body;
    if (!push.supported) {
      body = isIOS && !standalone
        ? '<div class="small">Auf iPad/iPhone funktionieren Benachrichtigungen nur in der installierten App: Safari → Teilen → „Zum Home-Bildschirm“, dann die App über das Icon öffnen (iPadOS/iOS 16.4 oder neuer).</div>'
        : '<div class="small">Dieser Browser unterstützt keine Benachrichtigungen.</div>';
    } else if (Notification.permission === 'denied') {
      body = '<div class="small">Benachrichtigungen sind blockiert. Erlaube sie in den Geräte-Einstellungen für Notenkompass.</div>';
    } else if (!push.subscription) {
      body = `<div class="small" style="margin-bottom:12px">Jeden Morgen um 7 Uhr eine Übersicht deiner offenen To-dos und der Klausuren der nächsten 7 Tage.</div>
        <button class="btn primary block" data-action="push-enable">${ICON.bell} Benachrichtigungen aktivieren</button>`;
    } else if (PUSH_SERVER) {
      body = push.registered === false
        ? `<div class="banner" style="margin-bottom:12px">${ICON.warn}<div class="small">Aktiviert, aber der Server ist gerade nicht erreichbar. Die Anmeldung wird beim nächsten Öffnen mit Internet automatisch nachgeholt.</div></div>`
        : `<div class="banner ok" style="margin-bottom:12px">${ICON.ok}<div class="small">Aktiv – du bekommst jeden Morgen um 7 Uhr eine Übersicht.</div></div>`;
      body += `<div class="btn-row">
          <button class="btn" data-action="push-test-server">Test senden</button>
          <button class="btn danger" data-action="push-disable">Deaktivieren</button>
        </div>`;
    } else {
      const code = JSON.stringify(push.subscription);
      body = `<div class="banner ok" style="margin-bottom:12px">${ICON.ok}<div class="small">Auf diesem Gerät aktiviert.</div></div>
        <div class="btn-row">
          <button class="btn" data-action="push-test">Test senden</button>
          <button class="btn" data-action="push-copy">Geräte-Code kopieren</button>
        </div>
        <details class="past-exams"><summary>Geräte-Code anzeigen</summary>
          <textarea class="input mono" readonly rows="4">${esc(code)}</textarea></details>
        <div class="hint">Einmalig pro Gerät: den Geräte-Code im GitHub-Repository als Secret <b>PUSH_SUBSCRIPTIONS</b> eintragen (eine Zeile pro Gerät) – Anleitung in der README.</div>
        <button class="btn small danger" style="margin-top:10px" data-action="push-disable">Auf diesem Gerät deaktivieren</button>`;
    }
    return `<section class="card"><div class="card-title">${ICON.bell}<span>Tägliche Erinnerung um 7:00</span></div>${body}</section>`;
  }

  async function enablePush() {
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') { toast('Benachrichtigungen wurden nicht erlaubt'); render(); return; }
    const reg = await navigator.serviceWorker.ready;
    push.subscription = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uToBytes(VAPID_PUBLIC_KEY) });
    if (PUSH_SERVER) {
      await registerAtServer();
      toast(push.registered ? 'Tägliche Erinnerung aktiviert' : 'Aktiviert – Server gerade nicht erreichbar, wird später nachgeholt');
    } else {
      toast('Aktiviert – jetzt noch den Geräte-Code bei GitHub eintragen');
    }
    render();
  }

  // ---------- Klausurtermine ----------
  const WEEKDAYS = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  const MONTHS = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];

  /** Alle Klausurtermine aller Fächer, chronologisch. */
  function allExams() {
    return state.subjects
      .flatMap(s => (s.exams || []).map(e => ({ ...e, subject: s })))
      .sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
  }

  function examStart(e) { return new Date(`${e.date}T${e.time || '00:00'}:00`); }
  function examEnd(e) { return new Date(examStart(e).getTime() + (C.num(e.duration) || 120) * 60000); }
  const examTitle = e => `${e.title || 'Klausur'}: ${e.subject.name}`;

  function examCountdown(e) {
    const d = daysBetween(todayISO(), e.date);
    if (d < 0) return `vor ${-d} ${d === -1 ? 'Tag' : 'Tagen'}`;
    if (d === 0) return '<span class="due today">heute</span>';
    if (d === 1) return '<span class="due today">morgen</span>';
    return `<span class="${d <= 7 ? 'due today' : ''}">in ${d} Tagen</span>`;
  }

  function examRow(e, showSubject = true) {
    const dt = new Date(e.date + 'T00:00:00');
    const past = e.date < todayISO();
    return `<div class="list-item exam ${past ? 'past' : ''}">
      <div class="date-tile"><b>${dt.getDate()}</b><span>${MONTHS[dt.getMonth()]}</span></div>
      <button class="grow plain" data-action="edit-exam" data-id="${esc(e.subject.id)}" data-exam="${esc(e.id)}">
        <div class="title">${esc(showSubject ? examTitle(e) : (e.title || 'Klausur'))}</div>
        <div class="sub"><span>${WEEKDAYS[dt.getDay()]} ${fmtDate(e.date)}${e.time ? ` · ${esc(e.time)} Uhr` : ''}</span>${e.room ? `<span>· ${esc(e.room)}</span>` : ''}<span>· ${examCountdown(e)}</span></div>
      </button>
      ${past ? '' : `<div class="cal-btns">
        <button class="cal-btn" data-action="exam-google" data-id="${esc(e.subject.id)}" data-exam="${esc(e.id)}" aria-label="Zu Google Kalender hinzufügen" title="Google Kalender">G</button>
        <button class="cal-btn" data-action="exam-ics" data-id="${esc(e.subject.id)}" data-exam="${esc(e.id)}" aria-label="Zu Apple Kalender hinzufügen (.ics)" title="Apple Kalender / .ics">${ICON.cal}</button>
      </div>`}
    </div>`;
  }

  /** subject = null -> Fach im Formular auswählen (aus dem To-do-Tab). */
  function examForm(subject, exam) {
    const isNew = !exam;
    const n = subject ? (subject.exams || []).length : 0;
    const e = exam || { title: n ? `Klausur (${n + 1}. Termin)` : 'Klausur', date: '', time: '', duration: 120, room: '' };
    let subjectSelect = '';
    if (!subject) {
      let opts = '<option value="">– Fach wählen –</option>';
      for (const sem of sortedSemesters()) {
        const subs = subjectsOf(sem.id);
        if (!subs.length) continue;
        opts += `<optgroup label="${esc(sem.name)}">${subs.map(x => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('')}</optgroup>`;
      }
      subjectSelect = `<label class="field"><span class="label">Fach</span><select class="input" name="subjectId" required>${opts}</select></label>`;
    }
    openSheet({
      title: isNew ? 'Neuer Klausurtermin' : 'Klausurtermin bearbeiten',
      body: `${subjectSelect}
        <label class="field"><span class="label">Bezeichnung</span>
          <input class="input" name="title" maxlength="60" placeholder="z. B. Klausur, Kurzklausur 2, Nachklausur" value="${esc(e.title || '')}"></label>
        <div class="two-col">
          <label class="field"><span class="label">Datum</span>
            <input class="input" name="date" type="date" required value="${esc(e.date || '')}"></label>
          <label class="field"><span class="label">Uhrzeit (optional)</span>
            <input class="input" name="time" type="time" value="${esc(e.time || '')}"></label>
        </div>
        <div class="two-col">
          <label class="field"><span class="label">Dauer in Minuten</span>
            <input class="input" name="duration" type="number" inputmode="numeric" min="10" max="600" step="5" value="${esc(e.duration ?? 120)}"></label>
          <label class="field"><span class="label">Raum (optional)</span>
            <input class="input" name="room" maxlength="60" placeholder="z. B. Audimax" value="${esc(e.room || '')}"></label>
        </div>`,
      onSubmit: async fd => {
        if (!subject) {
          subject = subjectById(fd.get('subjectId'));
          if (!subject) { toast('Bitte ein Fach wählen'); return false; }
        }
        const date = fd.get('date');
        if (!date) { toast('Bitte ein Datum eingeben'); return false; }
        const obj = exam || { id: uid() };
        obj.title = String(fd.get('title') || '').trim() || 'Klausur';
        obj.date = date;
        obj.time = fd.get('time') || '';
        obj.duration = C.num(fd.get('duration')) || 120;
        obj.room = String(fd.get('room') || '').trim();
        subject.exams = subject.exams || [];
        if (isNew) subject.exams.push(obj);
        await saveSubject(subject);
        if (isNew) toast('Klausurtermin gespeichert');
      },
      onDelete: isNew ? null : async () => {
        if (!await confirmDialog('Klausurtermin löschen?', `„${e.title}“ am ${fmtDate(e.date)} wird gelöscht.`)) return false;
        subject.exams = subject.exams.filter(x => x.id !== exam.id);
        await saveSubject(subject);
        return true;
      }
    });
  }

  // Kalender-Export
  const utcStamp = d => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const dateStamp = iso => iso.replace(/-/g, '');
  const nextDayISO = iso => { const d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

  function googleCalendarUrl(e) {
    const dates = e.time ? `${utcStamp(examStart(e))}/${utcStamp(examEnd(e))}` : `${dateStamp(e.date)}/${dateStamp(nextDayISO(e.date))}`;
    const p = new URLSearchParams({ action: 'TEMPLATE', text: examTitle(e), dates, details: 'Eingetragen mit Notenkompass', location: e.room || '' });
    return 'https://calendar.google.com/calendar/render?' + p.toString();
  }

  const icsEscape = s => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  function icsEvent(e) {
    const lines = [
      'BEGIN:VEVENT',
      `UID:${e.id}@notenkompass`,
      `DTSTAMP:${utcStamp(new Date())}`,
      ...(e.time
        ? [`DTSTART:${utcStamp(examStart(e))}`, `DTEND:${utcStamp(examEnd(e))}`]
        : [`DTSTART;VALUE=DATE:${dateStamp(e.date)}`, `DTEND;VALUE=DATE:${dateStamp(nextDayISO(e.date))}`]),
      `SUMMARY:${icsEscape(examTitle(e))}`,
      e.room ? `LOCATION:${icsEscape(e.room)}` : '',
      'DESCRIPTION:Eingetragen mit Notenkompass',
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEscape(examTitle(e))}`, 'TRIGGER:-P1D', 'END:VALARM',
      'END:VEVENT'
    ];
    return lines.filter(Boolean);
  }
  function icsFile(events) {
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Notenkompass//DE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      ...events.flatMap(icsEvent), 'END:VCALENDAR'].join('\r\n');
  }

  async function shareIcs(events, fileName) {
    const blob = new Blob([icsFile(events)], { type: 'text/calendar;charset=utf-8' });
    const isApple = /iPad|iPhone|iPod|Macintosh/.test(navigator.userAgent) && 'ontouchend' in document;
    if (isApple) {
      // iPad/iPhone: Kalender-Datei in einem neuen Fenster öffnen -> iOS bietet „Zum Kalender hinzufügen“ an
      const w = window.open(URL.createObjectURL(blob), '_blank');
      if (!w) location.href = URL.createObjectURL(blob);
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = fileName;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast('Kalenderdatei gespeichert – öffnen, um sie zu importieren');
  }

  function findExam(el) {
    const s = subjectById(el.dataset.id);
    const e = s && (s.exams || []).find(x => x.id === el.dataset.exam);
    return e ? { ...e, subject: s } : null;
  }

  function viewTodos() {
    setTopbar('To-dos', '', `<button class="icon-btn" data-action="add-todo" aria-label="To-do hinzufügen">${ICON.plus}</button>`);
    const open = sortedOpenTodos();
    const done = sortTodos(state.todos.filter(t => t.done));
    const exams = allExams();
    const upcoming = exams.filter(e => e.date >= todayISO());
    const past = exams.filter(e => e.date < todayISO()).reverse();
    let html = '';

    // Klausurtermine
    html += `<section class="card"><div class="card-title">${ICON.cal}<span>Klausurtermine</span><span class="count">(${upcoming.length})</span><span class="spacer"></span>
      ${upcoming.length > 1 ? `<button class="btn small" data-action="exams-ics-all" aria-label="Alle Termine in den Kalender">${ICON.cal} Alle</button>` : ''}
      <button class="btn small primary" data-action="add-exam-pick">${ICON.plus} Termin</button></div>
      ${upcoming.length ? `<div class="list">${upcoming.map(e => examRow(e)).join('')}</div>`
        : '<div class="muted small">Keine anstehenden Klausuren. Termine trägst du hier oder direkt im jeweiligen Fach ein.</div>'}
      ${past.length ? `<details class="past-exams"><summary>Vergangene Klausuren (${past.length})</summary><div class="list">${past.map(e => examRow(e)).join('')}</div></details>` : ''}
    </section>`;

    if (!state.todos.length) {
      return html + `<div class="empty">${ICON.todo}<h2>Keine Aufgaben</h2><p>Halte Abgaben, Lernziele und Prüfungsvorbereitung fest.</p>
        <button class="btn primary" data-action="add-todo">${ICON.plus} To-do anlegen</button></div>`;
    }
    const overdue = open.filter(t => t.due && t.due < todayISO()).length;
    if (overdue) html += `<div class="banner" style="background:rgba(239,75,63,.12)">${ICON.warn.replace('<svg', '<svg style="fill:var(--danger)"')}<div><strong>${overdue} überfällig</strong></div></div>`;
    html += `<section class="card"><div class="card-title">${ICON.todo}<span>Offen</span><span class="count">(${open.length})</span></div>
      ${open.length ? `<div class="list">${open.map(t => todoRow(t)).join('')}</div>` : '<div class="muted small">Alles erledigt 🎉</div>'}</section>`;
    if (done.length) {
      html += `<section class="card"><div class="card-title"><span>Erledigt</span><span class="count">(${done.length})</span><span class="spacer"></span>
        <button class="btn small danger" data-action="clear-done">Erledigte löschen</button></div>
        <div class="list">${done.map(t => todoRow(t)).join('')}</div></section>`;
    }
    return html;
  }

  function updateTodoBadge() {
    const n = state.todos.filter(t => !t.done && t.due && t.due <= todayISO()).length;
    const b = $('#todo-badge');
    b.hidden = !n;
    b.textContent = n;
  }

  // ---------- Einstellungen ----------
  function viewSettings() {
    setTopbar('Einstellungen');
    const s = state.settings;
    const b = backupState();
    const lastTxt = s.lastBackup ? `${fmtDate(s.lastBackup)} (${b.days === 0 ? 'heute' : b.days === 1 ? 'gestern' : `vor ${b.days} Tagen`})` : 'noch nie';
    const persistTxt = state.persisted === true
      ? 'Dauerhafter Speicher ist aktiv – der Browser löscht die Daten nicht automatisch.'
      : state.persisted === false
        ? 'Dauerhafter Speicher wurde (noch) nicht gewährt. Tipp: App zum Home-Bildschirm hinzufügen und regelmäßig ein Backup exportieren.'
        : 'Dieser Browser unterstützt keine Anfrage für dauerhaften Speicher.';

    return `
      <section class="card">
        <div class="card-title">${ICON.gear}<span>Darstellung</span></div>
        ${seg('theme', [['system', 'System'], ['light', 'Hell'], ['dark', 'Dunkel']], s.theme, 'data-setting="theme"')}
      </section>

      <section class="card">
        <div class="card-title">${ICON.grade}<span>Anzeige des Schnitts</span></div>
        ${seg('avgMode', [['truncate', 'Abschneiden (2,3)'], ['exact', 'Exakt (2,38)']], s.avgMode, 'data-setting="avgMode"')}
        <div class="hint">Abschneiden nach der ersten Nachkommastelle, wie in vielen Prüfungsordnungen üblich. Der exakte Wert wird dann klein daneben angezeigt.</div>
      </section>

      <section class="card">
        <div class="card-title">${ICON.ects}<span>ECTS-Ziel</span></div>
        <label class="field" style="margin:0"><span class="label">Benötigte ECTS für den Abschluss</span>
          <input class="input" type="number" inputmode="numeric" min="1" max="999" step="1" value="${esc(s.ectsGoal)}" data-setting="ectsGoal"></label>
        <div class="hint">Bachelor meist 180 oder 210, Master meist 120.</div>
      </section>

      ${pushCardHtml()}

      <section class="card">
        <div class="card-title">${ICON.cal}<span>Studiengang</span></div>
        <div class="small" style="margin-bottom:12px">${(() => {
          const p = Profiles.list.find(x => x.id === s.profile);
          return p ? `Vorlage: <strong>${esc(p.name)} (${esc(p.degree)})</strong><div class="hint">${esc(p.source)}</div>` : 'Keine Vorlage geladen.';
        })()}</div>
        <button class="btn block" data-action="load-profile">Studiengang-Vorlage laden</button>
        ${wishProgramHtml()}
      </section>

      ${syncCardHtml()}

      <section class="card">
        <div class="card-title">${ICON.save}<span>Datensicherung</span></div>
        ${b.needed
          ? `<div class="banner">${ICON.warn}<div class="small"><strong>Zeit für ein Backup.</strong> ${s.lastBackup ? 'Dein letztes Backup ist älter als 14 Tage.' : 'Du hast noch kein Backup exportiert.'}</div></div>`
          : s.lastBackup ? `<div class="banner ok">${ICON.ok}<div class="small">Backup ist aktuell.</div></div>` : ''}
        <div class="small" style="margin-bottom:12px">Letztes Backup: <strong>${lastTxt}</strong></div>
        <div class="btn-row">
          <button class="btn primary" data-action="export">${ICON.save} Exportieren</button>
          <button class="btn" data-action="import">${ICON.upload} Importieren</button>
        </div>
        <div class="hint">Alle Daten liegen nur auf diesem Gerät. Exportiere die JSON-Datei z. B. in die Dateien-App oder in eine Cloud.</div>
      </section>

      <section class="card">
        <div class="card-title">${ICON.info}<span>Speicher</span></div>
        <div class="small">${persistTxt}</div>
        ${state.persisted === false ? `<button class="btn small" style="margin-top:10px" data-action="persist">Erneut anfragen</button>` : ''}
      </section>

      <section class="card">
        <div class="card-title">${ICON.upload}<span>Weiterempfehlen & Feedback</span></div>
        <div class="btn-row">
          <button class="btn primary" data-action="share-app">${ICON.upload} App teilen</button>
          ${FEEDBACK_URL ? `<button class="btn" data-action="feedback">${ICON.note} Feedback geben</button>` : ''}
        </div>
        <div class="hint">Fehler gefunden oder eine Idee? ${FEEDBACK_URL ? 'Über „Feedback geben“ landet sie direkt beim Entwickler.' : 'Sag einfach Bescheid.'}</div>
      </section>

      <section class="card">
        <div class="card-title">${ICON.info}<span>Über & Datenschutz</span></div>
        <div class="small muted" style="margin-bottom:10px">Notenkompass ${APP_VERSION} · ${state.semesters.length} Semester · ${state.subjects.length} Fächer · ${state.todos.length} To-dos</div>
        <div class="small" style="margin-bottom:12px">${DISCLAIMER_SHORT} Maßgeblich ist die Prüfungsordnung deines Studiengangs.</div>
        <label class="toggle-row">
          <span class="grow"><span class="small" style="font-weight:600">Anonyme Nutzungszählung</span>
            <span class="hint" style="display:block;margin-top:2px">Hilft abzuschätzen, wie viele die App nutzen. Keine Noten, keine persönlichen Daten.</span></span>
          <input type="checkbox" class="switch" data-setting-bool="analytics" ${state.settings.analytics === false ? '' : 'checked'}>
        </label>
        <button class="btn block" style="margin:12px 0 10px" data-action="legal-info">Hinweise & Datenschutz lesen</button>
        <button class="btn danger block" data-action="wipe">Alle Daten löschen</button>
      </section>`;
  }

  function applyTheme() {
    const t = state.settings.theme;
    if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
    else delete document.documentElement.dataset.theme;
    const dark = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.setAttribute('content', dark ? '#101114' : '#f2f2f7'));
  }

  // ---------- Formulare ----------
  function semesterForm(sem) {
    const isNew = !sem;
    openSheet({
      title: isNew ? 'Neues Semester' : 'Semester bearbeiten',
      body: `<label class="field"><span class="label">Name</span>
        <input class="input" name="name" required maxlength="60" placeholder="z. B. WiSe 25/26" value="${esc(sem?.name || '')}"></label>
        ${isNew ? '' : `<div class="hint">Beim Löschen werden auch alle ${subjectsOf(sem.id).length} Fächer dieses Semesters gelöscht.</div>`}`,
      onSubmit: async fd => {
        const name = String(fd.get('name') || '').trim();
        if (!name) { toast('Bitte einen Namen eingeben'); return false; }
        const obj = sem || { id: uid(), createdAt: new Date().toISOString(), order: Math.max(0, ...state.semesters.map(x => x.order || 0)) + 1 };
        obj.name = name;
        await DB.put('semesters', obj);
        if (isNew) state.semesters.push(obj);
      },
      onDelete: isNew ? null : async () => {
        const subs = subjectsOf(sem.id);
        const ok = await confirmDialog('Semester löschen?', `„${sem.name}“ und ${subs.length} ${subs.length === 1 ? 'Fach' : 'Fächer'} (inkl. Teilnoten und Notizen) werden gelöscht. Zugeordnete To-dos bleiben ohne Fach erhalten.`);
        if (!ok) return false;
        const ids = subs.map(s => s.id);
        await DB.remove('subjects', ids);
        await DB.remove('semesters', sem.id);
        for (const t of state.todos.filter(t => ids.includes(t.subjectId))) { t.subjectId = null; await DB.put('todos', t); }
        state.subjects = state.subjects.filter(s => !ids.includes(s.id));
        state.semesters = state.semesters.filter(s => s.id !== sem.id);
        toast('Semester gelöscht');
        return true;
      },
      deleteLabel: 'Semester löschen'
    });
  }

  function subjectForm(subject, semesterId) {
    const isNew = !subject;
    const s = subject || { type: 'graded', status: 'running', ects: '', semesterId };
    const semOpts = sortedSemesters().map(x => `<option value="${esc(x.id)}" ${x.id === s.semesterId ? 'selected' : ''}>${esc(x.name)}</option>`).join('');
    const { form } = openSheet({
      title: isNew ? 'Neues Fach' : 'Fach bearbeiten',
      body: `
        <label class="field"><span class="label">Name</span>
          <input class="input" name="name" required maxlength="80" placeholder="z. B. Mathematik I" value="${esc(s.name || '')}"></label>
        <div class="two-col">
          <label class="field"><span class="label">ECTS</span>
            <input class="input" name="ects" type="number" inputmode="decimal" min="0" max="60" step="0.5" placeholder="5" value="${esc(s.ects ?? '')}"></label>
          <label class="field"><span class="label">Semester</span>
            <select class="input" name="semesterId">${semOpts}</select></label>
        </div>
        <div class="field"><span class="label">Typ</span>${seg('type', [['graded', 'benotet'], ['ungraded', 'unbenotet (nur ECTS)']], s.type)}</div>
        <div class="field"><span class="label">Status</span>${seg('status', Object.entries(C.STATUS), s.status)}</div>
        <div class="field" data-graded-only><span class="label">Fachnote direkt eintragen (optional, überschreibt Teilnoten)</span>
          ${gradePicker('directGrade', s.directGrade, true)}</div>`,
      onSubmit: async fd => {
        const name = String(fd.get('name') || '').trim();
        if (!name) { toast('Bitte einen Namen eingeben'); return false; }
        const direct = readGrade(fd, 'directGrade');
        if (!direct.ok) return false;
        const obj = subject || { id: uid(), createdAt: new Date().toISOString(), parts: [], notes: [] };
        obj.name = name;
        obj.ects = C.num(fd.get('ects')) ?? 0;
        obj.semesterId = fd.get('semesterId');
        obj.type = fd.get('type') === 'ungraded' ? 'ungraded' : 'graded';
        obj.status = fd.get('status') || 'running';
        obj.directGrade = obj.type === 'graded' ? direct.value : null;
        await saveSubject(obj);
        if (isNew) { state.subjects.push(obj); toast('Fach angelegt'); }
      },
      onDelete: isNew ? null : () => deleteSubject(subject),
      deleteLabel: 'Fach löschen'
    });
    const sync = () => {
      const type = form.querySelector('input[name="type"]:checked');
      form.querySelector('[data-graded-only]').hidden = type && type.value === 'ungraded';
    };
    form.addEventListener('change', sync);
    sync();
  }

  async function deleteSubject(s) {
    const ok = await confirmDialog('Fach löschen?', `„${s.name}“ mit allen Teilnoten und Notizen wird gelöscht. Zugeordnete To-dos bleiben ohne Fach erhalten.`);
    if (!ok) return false;
    await DB.remove('subjects', s.id);
    for (const t of state.todos.filter(t => t.subjectId === s.id)) { t.subjectId = null; await DB.put('todos', t); }
    state.subjects = state.subjects.filter(x => x.id !== s.id);
    toast('Fach gelöscht');
    if (parseRoute().name === 'subject') location.replace('#/faecher/' + s.semesterId);
    return true;
  }

  function partForm(subject, part) {
    const isNew = !part;
    const p = part || { label: `Teilleistung ${(subject.parts || []).length + 1}`, date: todayISO() };
    openSheet({
      title: isNew ? 'Neue Teilnote' : 'Teilnote bearbeiten',
      body: `
        <label class="field"><span class="label">Bezeichnung</span>
          <input class="input" name="label" maxlength="60" placeholder="z. B. Kurzklausur 1" value="${esc(p.label || '')}"></label>
        <div class="field"><span class="label">Note</span>${gradePicker('grade', p.grade, false)}</div>
        <div class="two-col">
          <label class="field"><span class="label">Gewichtung in % (optional)</span>
            <input class="input" name="weight" type="number" inputmode="decimal" min="0" max="100" step="any" placeholder="gleich" value="${esc(p.weight ?? '')}"></label>
          <label class="field"><span class="label">Datum</span>
            <input class="input" name="date" type="date" value="${esc(p.date || '')}"></label>
        </div>
        <div class="hint">Ohne Gewichtung zählen alle Teilnoten gleich. Fehlt sie nur bei einigen, teilen diese sich den Rest bis 100 %.</div>`,
      onSubmit: async fd => {
        const g = readGrade(fd, 'grade');
        if (!g.ok) return false;
        const grade = g.value;
        if (grade === null) { toast('Bitte eine Note auswählen oder eintragen'); return false; }
        const obj = part || { id: uid() };
        obj.label = String(fd.get('label') || '').trim() || 'Teilnote';
        obj.grade = grade;
        obj.weight = C.num(fd.get('weight'));
        obj.date = fd.get('date') || '';
        subject.parts = subject.parts || [];
        if (isNew) subject.parts.push(obj);
        await saveSubject(subject);
      },
      onDelete: isNew ? null : async () => {
        if (!await confirmDialog('Teilnote löschen?', `„${p.label}“ (${gradeLabel(p.grade)}) wird gelöscht.`)) return false;
        subject.parts = subject.parts.filter(x => x.id !== part.id);
        await saveSubject(subject);
        return true;
      }
    });
  }

  function noteForm(subject, note) {
    const isNew = !note;
    const n = note || { date: todayISO(), text: '' };
    openSheet({
      title: isNew ? 'Neue Notiz' : 'Notiz bearbeiten',
      body: `
        <label class="field"><span class="label">Notiz</span>
          <textarea class="input" name="text" maxlength="1000" placeholder="z. B. Klausur: Kapitel 1–5, Formelsammlung erlaubt">${esc(n.text)}</textarea></label>
        <label class="field"><span class="label">Datum</span>
          <input class="input" name="date" type="date" value="${esc(n.date || '')}"></label>`,
      onSubmit: async fd => {
        const text = String(fd.get('text') || '').trim();
        if (!text) { toast('Bitte einen Text eingeben'); return false; }
        const obj = note || { id: uid(), createdAt: new Date().toISOString() };
        obj.text = text;
        obj.date = fd.get('date') || todayISO();
        subject.notes = subject.notes || [];
        if (isNew) subject.notes.push(obj);
        await saveSubject(subject);
      },
      onDelete: isNew ? null : async () => {
        if (!await confirmDialog('Notiz löschen?', 'Diese Notiz wird gelöscht.')) return false;
        subject.notes = subject.notes.filter(x => x.id !== note.id);
        await saveSubject(subject);
        return true;
      }
    });
  }

  function todoForm(todo, presetSubject) {
    const isNew = !todo;
    const t = todo || { title: '', due: '', subjectId: presetSubject || '' };
    let opts = '<option value="">– kein Fach –</option>';
    for (const sem of sortedSemesters()) {
      const subs = subjectsOf(sem.id);
      if (!subs.length) continue;
      opts += `<optgroup label="${esc(sem.name)}">${subs.map(s => `<option value="${esc(s.id)}" ${s.id === t.subjectId ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</optgroup>`;
    }
    openSheet({
      title: isNew ? 'Neues To-do' : 'To-do bearbeiten',
      body: `
        <label class="field"><span class="label">Titel</span>
          <input class="input" name="title" required maxlength="120" placeholder="z. B. Übungsblatt 3 abgeben" value="${esc(t.title)}"></label>
        <div class="two-col">
          <label class="field"><span class="label">Fällig am (optional)</span>
            <input class="input" name="due" type="date" value="${esc(t.due || '')}"></label>
          <label class="field"><span class="label">Fach (optional)</span>
            <select class="input" name="subjectId">${opts}</select></label>
        </div>`,
      onSubmit: async fd => {
        const title = String(fd.get('title') || '').trim();
        if (!title) { toast('Bitte einen Titel eingeben'); return false; }
        const obj = todo || { id: uid(), createdAt: new Date().toISOString(), done: false };
        obj.title = title;
        obj.due = fd.get('due') || '';
        obj.subjectId = fd.get('subjectId') || null;
        await DB.put('todos', obj);
        if (isNew) state.todos.push(obj);
      },
      onDelete: isNew ? null : async () => {
        if (!await confirmDialog('To-do löschen?', `„${t.title}“ wird gelöscht.`)) return false;
        await DB.remove('todos', todo.id);
        state.todos = state.todos.filter(x => x.id !== todo.id);
        return true;
      }
    });
  }

  // ---------- Export / Import ----------
  async function exportData() {
    const now = new Date().toISOString();
    const data = {
      app: 'notenkompass',
      format: 1,
      exportedAt: now,
      semesters: state.semesters,
      subjects: state.subjects,
      todos: state.todos,
      settings: Object.fromEntries(Object.entries(state.settings).filter(([k]) => k !== 'lastBackup'))
    };
    const json = JSON.stringify(data, null, 2);
    const fileName = `notenkompass-backup-${todayISO()}.json`;
    const blob = new Blob([json], { type: 'application/json' });

    const isTouch = matchMedia('(pointer: coarse)').matches;
    let shared = false;
    if (isTouch && navigator.canShare) {
      try {
        const file = new File([blob], fileName, { type: 'application/json' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: 'Notenkompass-Backup' });
          shared = true;
        }
      } catch (err) {
        if (err && err.name === 'AbortError') return; // abgebrochen
      }
    }
    if (!shared) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = fileName;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    }
    await saveSetting('lastBackup', now);
    toast('Backup exportiert');
    render();
  }

  async function importFile(file) {
    let data;
    try { data = JSON.parse(await file.text()); }
    catch { toast('Die Datei ist kein gültiges JSON.'); return; }
    if (!data || !Array.isArray(data.semesters) || !Array.isArray(data.subjects) || !Array.isArray(data.todos)) {
      toast('Das ist keine Notenkompass-Sicherung.'); return;
    }
    const ok = await confirmDialog('Daten überschreiben?',
      `Alle aktuellen Daten auf diesem Gerät werden ersetzt durch:\n${data.semesters.length} Semester · ${data.subjects.length} ${data.subjects.length === 1 ? 'Fach' : 'Fächer'} · ${data.todos.length} To-do${data.todos.length === 1 ? '' : 's'}` +
      (data.exportedAt ? `\n(Backup vom ${fmtDate(data.exportedAt)})` : '') + '\n\nDas kann nicht rückgängig gemacht werden.' + syncHint(), 'Überschreiben');
    if (!ok) return;
    const settings = { ...DEFAULT_SETTINGS, ...(data.settings || {}), lastBackup: data.exportedAt || state.settings.lastBackup };
    await DB.replaceAll({
      semesters: data.semesters,
      subjects: data.subjects.map(s => ({ parts: [], notes: [], ...s })),
      todos: data.todos,
      settings: Object.entries(settings).map(([key, value]) => ({ key, value }))
    });
    await loadState();
    applyTheme();
    toast('Daten importiert');
    location.hash = '#/';
    render();
  }

  // ---------- Aktionen ----------
  const actions = {
    back: el => goBack(el.dataset.fallback || '#/'),
    'add-semester': () => semesterForm(null),
    'edit-semester': el => semesterForm(semesterById(el.dataset.id)),
    'add-subject': el => subjectForm(null, el.dataset.id),
    'edit-subject': el => subjectForm(subjectById(el.dataset.id)),
    'delete-subject': async el => { if (await deleteSubject(subjectById(el.dataset.id))) render(); },
    'add-part': el => partForm(subjectById(el.dataset.id), null),
    'edit-part': el => { const s = subjectById(el.dataset.id); partForm(s, s.parts.find(p => p.id === el.dataset.part)); },
    'add-exam': el => examForm(subjectById(el.dataset.id), null),
    'add-exam-pick': () => {
      if (!state.subjects.length) { toast('Lege zuerst ein Fach an'); return; }
      examForm(null, null);
    },
    'edit-exam': el => { const s = subjectById(el.dataset.id); examForm(s, (s.exams || []).find(x => x.id === el.dataset.exam)); },
    'exam-google': el => { const e = findExam(el); if (e) window.open(googleCalendarUrl(e), '_blank', 'noopener'); },
    'exam-ics': el => { const e = findExam(el); if (e) shareIcs([e], `klausur-${e.date}.ics`); },
    'exams-ics-all': () => {
      const up = allExams().filter(e => e.date >= todayISO());
      if (up.length) shareIcs(up, `klausurtermine-${todayISO()}.ics`);
    },
    'add-note': el => noteForm(subjectById(el.dataset.id), null),
    'edit-note': el => { const s = subjectById(el.dataset.id); noteForm(s, s.notes.find(n => n.id === el.dataset.note)); },
    'add-todo': el => todoForm(null, el.dataset.subject),
    'edit-todo': el => todoForm(state.todos.find(t => t.id === el.dataset.id)),
    'toggle-todo': async el => {
      const t = state.todos.find(x => x.id === el.dataset.id);
      t.done = !t.done;
      t.doneAt = t.done ? new Date().toISOString() : null;
      await DB.put('todos', t);
      render();
    },
    'clear-done': async () => {
      const done = state.todos.filter(t => t.done);
      if (!await confirmDialog('Erledigte löschen?', `${done.length} erledigte ${done.length === 1 ? 'Aufgabe wird' : 'Aufgaben werden'} gelöscht.`)) return;
      await DB.remove('todos', done.map(t => t.id));
      state.todos = state.todos.filter(t => !t.done);
      render();
    },
    'apply-profile': async el => {
      const form = el.closest('form');
      const chosen = form.querySelector('input[name="profile"]:checked');
      if (!chosen) { toast('Bitte zuerst deinen Studiengang antippen'); return; }
      await applyProfile(chosen.value, form.querySelector('[name="start"]').value);
      toast('Studiengang angelegt');
      location.hash = '#/faecher';
      render();
    },
    'set-scope': el => { ui.scope = el.dataset.id; render(); },
    'skip-onboarding': async () => { await saveSetting('onboarded', true); render(); },
    'load-profile': () => openSheet({
      title: 'Studiengang-Vorlage',
      submitLabel: 'Laden',
      body: profilePickerHtml(),
      onSubmit: async fd => {
        if (!fd.get('profile')) { toast('Bitte einen Studiengang antippen'); return false; }
        if (state.semesters.length || state.subjects.length) {
          const ok = await confirmDialog('Fächer ersetzen?',
            `Deine ${state.semesters.length} Semester und ${state.subjects.length} Fächer inkl. Noten und Notizen werden durch die Vorlage ersetzt. To-dos bleiben erhalten (ohne Fach-Zuordnung).` + syncHint(), 'Ersetzen');
          if (!ok) return false;
        }
        await applyProfile(fd.get('profile'), fd.get('start'));
        toast('Studiengang geladen');
        location.hash = '#/faecher';
      }
    }),
    export: () => exportData(),
    import: () => { const inp = $('#import-file'); inp.value = ''; inp.click(); },
    persist: async () => { await requestPersist(); render(); },
    'sync-setup': async () => {
      try {
        const code = await Sync.setup();
        await refreshSyncInfo();
        render();
        showCode(code);
      } catch (e) {
        await Sync.leave(); await refreshSyncInfo();
        toast('Server nicht erreichbar: ' + e.message);
      }
    },
    'sync-join': () => joinForm(),
    'share-app': () => shareApp(),
    feedback: () => { if (FEEDBACK_URL) window.open(FEEDBACK_URL, '_blank', 'noopener'); },
    'wish-program': () => { if (WISH_PROGRAM_URL) window.open(WISH_PROGRAM_URL, '_blank', 'noopener'); },
    'legal-info': () => legalInfo(),
    'install-app': async () => {
      if (!deferredInstall) return;
      deferredInstall.prompt();
      await deferredInstall.userChoice.catch(() => {});
      deferredInstall = null;
      render();
    },
    'install-dismiss': async () => { await saveSetting('installHintDismissed', true); render(); },
    'sync-copy': async () => {
      try { await navigator.clipboard.writeText(syncInfo.code); toast('Code kopiert'); }
      catch { toast('Kopieren nicht möglich – Code bitte abschreiben'); }
    },
    'sync-now': async () => { await runSync(); toast(syncInfo.error ? 'Abgleich fehlgeschlagen' : 'Abgeglichen'); },
    'sync-leave': async () => {
      if (!await confirmDialog('Sync beenden?', 'Dieses Gerät gleicht sich nicht mehr ab. Die Daten bleiben auf diesem Gerät erhalten, deine anderen Geräte synchronisieren weiter untereinander.', 'Beenden')) return;
      await Sync.leave(); await refreshSyncInfo(); render();
    },
    'push-enable': () => enablePush(),
    'push-test': async () => {
      const reg = await navigator.serviceWorker.ready;
      reg.active.postMessage('test-daily');
      toast('Testbenachrichtigung gesendet');
    },
    'push-test-server': async () => {
      try {
        await registerAtServer();
        const r = await pushServer('/test', { endpoint: push.subscription.endpoint });
        toast(r.ok ? 'Test unterwegs – kommt in wenigen Sekunden' : `Push-Dienst meldet Fehler ${r.status}`);
      } catch (e) { toast('Server nicht erreichbar: ' + e.message); }
    },
    'push-copy': async () => {
      const code = JSON.stringify(push.subscription);
      try { await navigator.clipboard.writeText(code); toast('Geräte-Code kopiert'); }
      catch { toast('Kopieren nicht möglich – Code unter „Geräte-Code anzeigen“ markieren'); }
    },
    'push-disable': async () => {
      if (!await confirmDialog('Erinnerung deaktivieren?', 'Dieses Gerät bekommt keine tägliche Benachrichtigung mehr. Den Geräte-Code kannst du danach aus dem GitHub-Secret entfernen.', 'Deaktivieren')) return;
      if (push.subscription) {
        if (PUSH_SERVER) { try { await pushServer('/unsubscribe', { endpoint: push.subscription.endpoint }); } catch { /* offline: Server räumt abgelaufene Geräte selbst auf */ } }
        await push.subscription.unsubscribe();
      }
      push.subscription = null;
      push.registered = null;
      render();
    },
    wipe: async () => {
      if (!await confirmDialog('Alle Daten löschen?', 'Alle Semester, Fächer, Noten, Notizen und To-dos werden von diesem Gerät gelöscht. Exportiere vorher ein Backup!' + syncHint(), 'Alles löschen')) return;
      state.settings = { ...state.settings, onboarded: false, profile: null };
      await DB.replaceAll({ semesters: [], subjects: [], todos: [], settings: Object.entries(state.settings).map(([key, value]) => ({ key, value })) });
      state.semesters = []; state.subjects = []; state.todos = [];
      toast('Alle Daten gelöscht');
      render();
    }
  };

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-action]');
    if (!el || !actions[el.dataset.action]) return;
    e.preventDefault();
    Promise.resolve(actions[el.dataset.action](el, e)).catch(err => { console.error(err); toast('Fehler: ' + err.message); });
  });

  document.addEventListener('change', async e => {
    const el = e.target;
    if (el.name === 'profile') {
      // Studienbeginn passend zum regulären Start des Studiengangs vorschlagen
      const p = Profiles.list.find(x => x.id === el.value);
      const sel = el.form && el.form.querySelector('[name="start"]');
      if (p && sel) sel.value = defaultStart(p);
    } else if (el.dataset.settingBool) {
      await saveSetting(el.dataset.settingBool, el.checked);
      toast(el.checked ? 'Anonyme Zählung eingeschaltet' : 'Anonyme Zählung ausgeschaltet');
    } else if (el.dataset.setting) {
      const key = el.dataset.setting;
      let value = el.value;
      if (key === 'ectsGoal') value = Math.max(1, Math.round(C.num(value) || 180));
      await saveSetting(key, value);
      if (key === 'theme') applyTheme();
      render();
    } else if (el.dataset.change === 'subject-status') {
      const s = subjectById(el.dataset.id);
      s.status = el.value;
      await saveSubject(s);
      render();
    }
  });

  // Notenwähler: Freifeld und Kacheln schließen sich gegenseitig aus
  document.addEventListener('input', e => {
    if (!e.target.matches('[data-grade-custom]')) return;
    const field = e.target.closest('.grade-field');
    const v = C.num(e.target.value);
    const valid = v !== null && v >= 1 && v <= 5;
    const preview = field.querySelector('.grade-custom .tile');
    preview.hidden = !valid;
    if (valid) { preview.style.setProperty('--c', C.gradeColor(v)); preview.textContent = gradeLabel(v); }
    if (e.target.value.trim()) field.querySelectorAll('.grade-picker input').forEach(r => { r.checked = false; });
  });
  document.addEventListener('change', e => {
    if (!e.target.matches('.grade-picker input')) return;
    const custom = e.target.closest('.grade-field').querySelector('[data-grade-custom]');
    custom.value = '';
    custom.parentElement.querySelector('.tile').hidden = true;
  });

  document.addEventListener('input', e => {
    if (e.target.id === 'calc-wish' || e.target.id === 'calc-rest') {
      state.settings[e.target.id === 'calc-wish' ? 'wish' : 'remainingOverride'] = e.target.value;
      $('#calc-result').innerHTML = goalResultHtml();
      clearTimeout(e.target._t);
      e.target._t = setTimeout(() => saveSetting(e.target.id === 'calc-wish' ? 'wish' : 'remainingOverride', e.target.value), 400);
    }
  });

  $('#import-file').addEventListener('change', e => {
    const f = e.target.files && e.target.files[0];
    if (f) importFile(f);
  });

  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);

  // ---------- Speicher ----------
  async function requestPersist() {
    if (!navigator.storage || !navigator.storage.persist) { state.persisted = null; return; }
    try {
      state.persisted = (await navigator.storage.persisted()) || (await navigator.storage.persist());
    } catch { state.persisted = false; }
  }

  async function loadState() {
    const data = await DB.loadAll();
    state.semesters = data.semesters;
    state.subjects = data.subjects;
    state.todos = data.todos;
    state.settings = { ...DEFAULT_SETTINGS };
    for (const { key, value } of data.settings) state.settings[key] = value;
    await migrate();
  }

  /** Aktualisiert bereits angelegte Vorlagen-Daten auf neue Vorlagen-Stände. */
  async function migrate() {
    // "Studieneinstiegsmodul" -> einzelne unbenotete Teile (Mechatronik 4 Teile, ETIT 3 Teile)
    const split = Profiles.SPLITS[state.settings.profile];
    if (!split) return;
    const old = state.subjects.find(s => s.name === split.name && C.num(s.ects) === split.ects && !(s.parts || []).length);
    if (!old) return;
    const base = Date.parse(old.createdAt) || Date.now();
    const parts = split.parts.map(([name, ects], i) => ({
      id: i === 0 ? old.id : uid(), // erster Teil übernimmt die ID -> To-dos bleiben verknüpft
      semesterId: old.semesterId, name, ects,
      type: 'ungraded', status: old.status, directGrade: null, parts: [],
      notes: i === 0 ? (old.notes || []) : [],
      createdAt: new Date(base + i).toISOString()
    }));
    for (const p of parts) await DB.put('subjects', p);
    state.subjects = state.subjects.filter(s => s.id !== old.id).concat(parts);
  }

  // ---------- Service Worker ----------
  function registerSW() {
    if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').catch(err => console.warn('SW-Registrierung fehlgeschlagen', err));
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController) toast('Neue Version verfügbar', { label: 'Neu laden', onClick: () => location.reload() });
    });
  }

  // ---------- Start ----------
  async function init() {
    try {
      await loadState();
    } catch (err) {
      console.error(err);
      $('#view').innerHTML = `<div class="empty"><h2>Speicher nicht verfügbar</h2><p>IndexedDB konnte nicht geöffnet werden (privater Modus?).</p></div>`;
      return;
    }
    applyTheme();
    navStack.push(location.hash || '#/');
    Sync.setServer(PUSH_SERVER);
    await refreshSyncInfo().catch(() => {});
    render();
    Promise.all([requestPersist(), refreshPush()]).then(() => { if (parseRoute().name === 'settings') render(); });
    registerSW();

    // Abgleich: beim Start, nach Änderungen, beim Zurückkehren in die App und regelmäßig
    DB.onChange = () => scheduleSync(4000);
    scheduleSync(0);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') scheduleSync(0); });
    window.addEventListener('online', () => scheduleSync(0));
    setInterval(() => { if (document.visibilityState === 'visible') scheduleSync(0); }, 60000);

    // Anonyme Nutzungszählung (max. 1x pro Tag)
    usagePing();
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') usagePing(); });
  }

  // Für Tests/Debugging
  window.Notenkompass = { state, render };
  init();
})();
