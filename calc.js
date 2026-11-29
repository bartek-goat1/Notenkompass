/* Notenkompass – Berechnungslogik (ohne DOM, auch einzeln testbar) */
(function (root) {
  'use strict';

  // Zulässige Noten im deutschen Uni-System
  const GRADES = [1.0, 1.3, 1.7, 2.0, 2.3, 2.7, 3.0, 3.3, 3.7, 4.0, 5.0];
  const PASS_LIMIT = 4.0;
  const EPS = 1e-9;

  const STATUS = {
    planned: 'geplant',
    running: 'laufend',
    passed: 'bestanden',
    failed: 'nicht bestanden'
  };

  /** Wandelt "2,3", "2.3", 2.3 in eine Zahl um, sonst null. */
  function num(v) {
    if (v === null || v === undefined || v === '') return null;
    const n = typeof v === 'string' ? parseFloat(v.trim().replace(',', '.')) : Number(v);
    return Number.isFinite(n) ? n : null;
  }

  /**
   * Fachnote:
   * - unbenotete Fächer: null
   * - direkt eingetragene Fachnote überschreibt die Teilnoten
   * - sonst gewichteter Durchschnitt der Teilnoten.
   *   Keine Gewichtung angegeben -> alle zählen gleich.
   *   Teilweise angegeben -> Teilnoten ohne Gewichtung teilen sich den Rest bis 100 %.
   */
  function subjectGrade(s) {
    if (!s || s.type === 'ungraded') return null;
    const direct = num(s.directGrade);
    if (direct !== null) return direct;

    const parts = (s.parts || []).filter(p => num(p.grade) !== null);
    if (!parts.length) return null;

    const withWeight = parts.filter(p => num(p.weight) !== null);
    let weights;
    if (!withWeight.length) {
      weights = parts.map(() => 1);
    } else {
      const sumGiven = withWeight.reduce((a, p) => a + num(p.weight), 0);
      const missing = parts.length - withWeight.length;
      const rest = missing ? Math.max(0, 100 - sumGiven) / missing : 0;
      weights = parts.map(p => (num(p.weight) !== null ? num(p.weight) : rest));
    }
    const total = weights.reduce((a, b) => a + b, 0);
    if (total <= 0) {
      return parts.reduce((a, p) => a + num(p.grade), 0) / parts.length;
    }
    return parts.reduce((a, p, i) => a + num(p.grade) * weights[i], 0) / total;
  }

  /** Beschreibt, woher die Fachnote stammt. */
  function gradeSource(s) {
    if (!s || s.type === 'ungraded') return 'ungraded';
    if (num(s.directGrade) !== null) return 'direct';
    const parts = (s.parts || []).filter(p => num(p.grade) !== null);
    if (!parts.length) return 'none';
    return parts.some(p => num(p.weight) !== null) ? 'weighted' : 'equal';
  }

  /** Bestanden = Status "bestanden" und (unbenotet oder Note <= 4,0). */
  function isPassed(s) {
    if (!s || s.status !== 'passed') return false;
    if (s.type === 'ungraded') return true;
    const g = subjectGrade(s);
    return g === null || g <= PASS_LIMIT + EPS;
  }

  function earnedEcts(s) {
    return isPassed(s) ? (num(s.ects) || 0) : 0;
  }

  /**
   * Schnitt + ECTS für eine Liste von Fächern.
   * ECTS-gewichtet, nur bestandene benotete Fächer mit Note.
   */
  function summarize(subjects) {
    let ects = 0, gradedEcts = 0, weighted = 0, gradedCount = 0;
    for (const s of subjects || []) {
      const e = earnedEcts(s);
      ects += e;
      if (e > 0 && s.type !== 'ungraded') {
        const g = subjectGrade(s);
        if (g !== null) {
          gradedEcts += e;
          weighted += e * g;
          gradedCount++;
        }
      }
    }
    return {
      ects,
      gradedEcts,
      gradedCount,
      average: gradedEcts > 0 ? weighted / gradedEcts : null
    };
  }

  /**
   * Bisheriger (vorläufiger) Schnitt: alle benoteten Fächer, die schon eine Note haben –
   * auch laufende/geplante. Ausgenommen: Status "nicht bestanden" und Noten schlechter als 4,0.
   * ECTS-gewichtet.
   */
  function summarizeProvisional(subjects) {
    let ects = 0, weighted = 0, count = 0;
    for (const s of subjects || []) {
      if (!s || s.type === 'ungraded' || s.status === 'failed') continue;
      const g = subjectGrade(s);
      const e = num(s.ects) || 0;
      if (g === null || g > PASS_LIMIT + EPS || e <= 0) continue;
      ects += e;
      weighted += e * g;
      count++;
    }
    return { average: ects > 0 ? weighted / ects : null, ects, count };
  }

  /** Nach der ersten Nachkommastelle abschneiden (2,38 -> 2,3). */
  function truncate1(x) {
    if (x === null || x === undefined) return null;
    return Math.floor(x * 10 + EPS) / 10;
  }

  /**
   * Zielrechner: Welcher Schnitt wird in den restlichen (benoteten) ECTS benötigt?
   * status: 'ok' | 'impossible' (besser als 1,0 nötig) | 'safe' (auch mit 4,0 erreicht) | 'invalid'
   */
  function requiredAverage({ currentAverage, gradedEcts, wish, remainingEcts }) {
    const w = num(wish), r = num(remainingEcts);
    if (w === null || w < 1 || w > 4 || r === null || r <= 0) return { status: 'invalid', needed: null };
    const E = currentAverage === null || currentAverage === undefined ? 0 : (gradedEcts || 0);
    const sum = E > 0 ? currentAverage * E : 0;
    const needed = (w * (E + r) - sum) / r;
    let status = 'ok';
    if (needed < 1.0 - EPS) status = 'impossible';
    else if (needed > PASS_LIMIT + EPS) status = 'safe';
    return { status, needed };
  }

  /** Zahl mit Komma und fester Stellenzahl. */
  function formatFixed(x, decimals) {
    if (x === null || x === undefined) return '–';
    return x.toFixed(decimals).replace('.', ',');
  }

  /** Note mit Komma, mind. 1, max. 2 Nachkommastellen (1,3 / 1,67). */
  function formatGrade(g) {
    if (g === null || g === undefined) return '–';
    let s = (Math.round(g * 100) / 100).toFixed(2);
    if (s.endsWith('0')) s = s.slice(0, -1);
    return s.replace('.', ',');
  }

  /** Exakter Wert mit bis zu 3 Nachkommastellen (2,233). */
  function formatExact(x) {
    if (x === null || x === undefined) return '–';
    let s = (Math.round(x * 1000) / 1000).toFixed(3);
    while (s.endsWith('0') && !s.endsWith('.0')) s = s.slice(0, -1);
    return s.replace('.', ',');
  }

  /** Schnitt je nach Einstellung formatiert: { main, exact|null } */
  function formatAverage(avg, mode) {
    if (avg === null || avg === undefined) return { main: '–', exact: null };
    if (mode === 'exact') return { main: formatFixed(avg, 2), exact: null };
    return { main: formatFixed(truncate1(avg), 1), exact: formatExact(avg) };
  }

  /** Farbe von grün (1,0) über gelb/orange (4,0) bis rot (5,0). */
  function gradeColor(g) {
    if (g === null || g === undefined) return 'var(--tile-empty)';
    if (g > PASS_LIMIT + EPS) return 'hsl(4 72% 52%)';
    const t = Math.min(1, Math.max(0, (g - 1) / 3));
    const hue = Math.round(140 - t * 112);
    const light = Math.round(38 + t * 8);
    return `hsl(${hue} 68% ${light}%)`;
  }

  const api = {
    GRADES, PASS_LIMIT, STATUS,
    num, subjectGrade, gradeSource, isPassed, earnedEcts, summarize, summarizeProvisional,
    truncate1, requiredAverage, formatFixed, formatGrade, formatExact, formatAverage, gradeColor
  };
  root.Calc = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
