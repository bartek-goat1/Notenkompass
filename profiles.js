/* Notenkompass – Studiengangs-Vorlagen (LUH, Fakultät für Elektrotechnik und Informatik, PO 2025)
 * Quelle: Curricula, Stand 25.09.2026.
 * Eintrag: [Modulname, ECTS, unbenotet?]
 * Hinweis: Ob ein Modul benotet ist, steht nicht im Curriculum – die Markierung "unbenotet"
 * ist eine Annahme und kann in der App pro Fach geändert werden.
 */
(function (root) {
  'use strict';
  const U = true; // unbenotet (nur ECTS)

  // Quelle: Modulkatalog Mechatronik Bachelor (PO 2025), WiSe 2025/26, LUH
  const STUDIENEINSTIEG_MECHATRONIK = [
    ['Studieneinstieg 1/4: Mathematische Methoden der Elektrotechnik', 2, U],
    ['Studieneinstieg 2/4: Ringvorlesung', 1, U],
    ['Studieneinstieg 3/4: Orientierungsblock', 1, U],
    ['Studieneinstieg 4/4: Technisches Projekt', 1, U]
  ];

  // ETIT: laut Curriculum "Mathematische Methoden, Orientierungsblock, Technisches Projekt" = 4 LP
  // (die Ringvorlesung entspricht dort der VL „Insights Elektrotechnik“ im 2. Semester).
  // ECTS-Aufteilung analog zu Mechatronik angenommen.
  const STUDIENEINSTIEG_ETIT = [
    ['Studieneinstieg 1/3: Mathematische Methoden der Elektrotechnik', 2, U],
    ['Studieneinstieg 2/3: Orientierungsblock', 1, U],
    ['Studieneinstieg 3/3: Technisches Projekt', 1, U]
  ];

  // Für die automatische Umstellung bereits angelegter Profile
  const SPLITS = {
    mechatronik: { name: 'Studieneinstiegsmodul', ects: 5, parts: STUDIENEINSTIEG_MECHATRONIK },
    etit: { name: 'Studieneinstiegsmodul', ects: 4, parts: STUDIENEINSTIEG_ETIT }
  };

  const PROFILES = [
    {
      id: 'mechatronik',
      name: 'Mechatronik',
      degree: 'B. Sc.',
      source: 'Curriculum Mechatronik (B. Sc.), PO 2025, Stand 25.09.2026',
      startTerm: 'WiSe',
      ectsGoal: 180,
      semesters: [
        [
          ['Mathematik für die Ingenieurwissenschaften I', 8],
          ['Grundlagen der Elektrotechnik: Gleich- und Wechselstromnetzwerke', 6],
          ['Grundlagen digitaler Systeme', 5],
          ['Technische Mechanik I', 5],
          // Studieneinstiegsmodul (5 LP), laut Modulkatalog PO 2025 in vier unbenotete Teile gegliedert
          ...STUDIENEINSTIEG_MECHATRONIK
        ],
        [
          ['Mathematik für die Ingenieurwissenschaften II', 8],
          ['Grundlagen der Elektrotechnik: elektrische und magnetische Felder', 8],
          ['Grundzüge der Informatik und Programmierung', 5],
          ['Technische Mechanik II', 5],
          ['Praxismodul Mechatronik (Grundlagenlabor I + Praxis Skills)', 4, U]
        ],
        [
          ['Technische Wärmelehre', 5],
          ['Grundlagen der Elektrotechnik: Spezielle Netzwerktheorie / Grundlagenlabor II', 5],
          ['Grundlagen der elektromagnetischen Energiewandlung', 5],
          ['Dynamische Systeme mit Matlab-Tutorial', 5],
          ['Technische Mechanik III', 5],
          ['Konstruktionslehre I / Konstruktives Projekt I', 4]
        ],
        [
          ['Mathematik für die Ingenieurwissenschaften III – Numerik', 6],
          ['Halbleiterschaltungstechnik + Labor', 5],
          ['Technische Mechanik IV', 5],
          ['Konstruktionslehre II / Konstruktives Projekt II', 5],
          ['Schwerpunkt I', 5],
          ['Schwerpunkt II', 5],
          ['Grundlagen der Mess- und Regelungstechnik I – Übung', 2, U]
        ],
        [
          ['Schwerpunkt III', 5],
          ['Schwerpunkt IV', 5],
          ['Mechatronische Systeme', 5],
          ['Industrial Communications', 5],
          ['Projekt: Autonome Mechatronische Systeme', 4],
          ['Grundlagen der Mess- und Regelungstechnik I', 4],
          ['Wissenschaftliches Schreiben', 2, U]
        ],
        [
          ['Regelungstechnik II', 5],
          ['Schwerpunkt V', 5],
          ['Studium Generale', 4, U],
          ['Bachelorarbeit inkl. Präsentation', 15]
        ]
      ]
    },
    {
      id: 'etit',
      name: 'Elektrotechnik und Informationstechnik',
      degree: 'B. Sc.',
      source: 'Curriculum ETIT (B. Sc.) ab WS 2026/27, Start Sommersemester, Stand 25.09.2026',
      startTerm: 'SoSe',
      ectsGoal: 180,
      semesters: [
        [
          ['Mathematik für die Ingenieurwissenschaften I', 8],
          ['Grundlagen der Elektrotechnik: elektrische und magnetische Felder', 8],
          ['Grundlagen der Halbleiterbauelemente', 3],
          ...STUDIENEINSTIEG_ETIT,
          ['Grundlagen der Materialwissenschaften', 3]
        ],
        [
          ['Mathematik für die Ingenieurwissenschaften II', 8],
          ['Grundlagen der Elektrotechnik: Gleich- und Wechselstromnetzwerke', 6],
          ['Grundlagen digitaler Systeme', 5],
          ['Insights Elektrotechnik (VL)', 1, U],
          ['Grundlagen der Technischen Mechanik I', 5],
          ['Technische Wärmelehre', 5]
        ],
        [
          ['Mathematik für die Ingenieurwissenschaften III – Numerik', 6],
          ['Grundlagen der Technischen Mechanik II', 5],
          ['Halbleiterschaltungstechnik + Labor', 5],
          ['Grundkompetenzen I', 5],
          ['Studium Generale I', 2, U],
          ['Praxismodul ETIT (Grundlagenlabor I + Praxis Skills)', 4, U],
          ['Grundzüge der Informatik und Programmierung', 5]
        ],
        [
          ['Regelungstechnik I', 5],
          ['Grundlagen der Elektrotechnik: Spezielle Netzwerktheorie / Grundlagenlabor II', 5],
          ['Grundlagen der elektromagnetischen Energiewandlung', 5],
          ['Grundkompetenzen II', 5],
          ['Signale und Systeme', 5],
          ['Studium Generale II', 5, U]
        ],
        [
          ['Regelungstechnik II', 5],
          ['Schwerpunkt-Wahlpflicht I', 5],
          ['Schwerpunkt-Wahlpflicht II', 5],
          ['Schwerpunkt-Wahlpflicht III', 5],
          ['Grundkompetenzen III', 5],
          ['Bachelorprojekt ETIT', 5]
        ],
        [
          ['Technisches Wahlfach', 5],
          ['Schwerpunkt-Wahlpflicht IV', 5],
          ['Schwerpunkt-Wahlpflicht V', 5],
          ['Wissenschaftliches Schreiben', 2, U],
          ['Bachelorarbeit inkl. Kolloquium', 15]
        ]
      ]
    }
  ];

  // ---------- Semesterbezeichnungen ----------
  // Ein Semester = { year, summer }: SoSe 2027 = {2027, true}, WiSe 26/27 = {2026, false}
  const yy = y => String(y % 100).padStart(2, '0');
  const termName = t => t.summer ? `SoSe ${yy(t.year)}` : `WiSe ${yy(t.year)}/${yy(t.year + 1)}`;
  const termKey = t => `${t.year}-${t.summer ? 'S' : 'W'}`;
  const nextTerm = t => t.summer ? { year: t.year, summer: false } : { year: t.year + 1, summer: true };
  const parseTerm = k => { const [y, s] = k.split('-'); return { year: +y, summer: s === 'S' }; };

  function currentTerm(d = new Date()) {
    const m = d.getMonth() + 1, y = d.getFullYear();
    if (m >= 4 && m <= 9) return { year: y, summer: true };
    return m >= 10 ? { year: y, summer: false } : { year: y - 1, summer: false };
  }

  /** Auswahlliste möglicher Studienstarts (3 Jahre zurück bis 1 Jahr voraus). */
  function termOptions() {
    const cur = currentTerm();
    let t = { year: cur.year - 3, summer: cur.summer };
    const out = [];
    for (let i = 0; i < 9; i++) { out.push(t); t = nextTerm(t); }
    return out;
  }

  /** Erzeugt Semester + Fächer aus einer Vorlage. */
  function build(profile, startKey, uid) {
    const cur = termKey(currentTerm());
    const now = Date.now();
    let term = parseTerm(startKey);
    const semesters = [], subjects = [];
    profile.semesters.forEach((mods, i) => {
      const key = termKey(term);
      const status = key === cur ? 'running' : 'planned';
      const sem = { id: uid(), name: `${i + 1}. Semester · ${termName(term)}`, order: i + 1, createdAt: new Date(now + i * 1000).toISOString() };
      semesters.push(sem);
      mods.forEach(([name, ects, ungraded], j) => {
        subjects.push({
          id: uid(), semesterId: sem.id, name, ects,
          type: ungraded ? 'ungraded' : 'graded',
          status, directGrade: null, parts: [], notes: [],
          createdAt: new Date(now + i * 1000 + j).toISOString()
        });
      });
      term = nextTerm(term);
    });
    return { semesters, subjects };
  }

  const totalEcts = p => p.semesters.flat().reduce((a, m) => a + m[1], 0);
  const moduleCount = p => p.semesters.flat().length;

  root.Profiles = { list: PROFILES, SPLITS, termName, termKey, currentTerm, termOptions, build, totalEcts, moduleCount };
})(window);
