/* Notenkompass – Studiengangs-Vorlagen (Leibniz Universität Hannover)
 * Quellen: Curricula / Studienpläne der Studiengänge (siehe "source" je Vorlage).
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

  // Energietechnik: Studieneinstiegsmodul (5 LP) = Insights Energietechnik / Mathematische Methoden /
  // Orientierungsblock / Technisches Projekt – ECTS-Aufteilung analog zu Mechatronik angenommen.
  const STUDIENEINSTIEG_ENERGIETECHNIK = [
    ['Studieneinstieg 1/4: Mathematische Methoden der Elektrotechnik', 2, U],
    ['Studieneinstieg 2/4: Insights Energietechnik (VL)', 1, U],
    ['Studieneinstieg 3/4: Orientierungsblock', 1, U],
    ['Studieneinstieg 4/4: Technisches Projekt', 1, U]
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
    },
    {
      id: 'maschinenbau',
      name: 'Maschinenbau',
      degree: 'B. Sc.',
      source: 'Aufbau des Bachelorstudiums Maschinenbau, PO 2026 (Wahlpflicht im 6. Semester alternativ Fachpraktikum, 15 LP)',
      startTerm: 'WiSe',
      ectsGoal: 180,
      semesters: [
        [
          ['Grundlagen der Elektrotechnik', 6],
          ['Werkstoffkunde I', 5],
          ['Mathematik für die Ingenieurwissenschaften I', 8],
          ['Konstruktionslehre I: Gestaltung und Konstruktion', 4],
          ['Technische Mechanik I: Statik', 5],
          ['Bachelorprojekt', 4]
        ],
        [
          ['Naturwissenschaften für Ingenieurwissenschaften', 4],
          ['Werkstoffkunde II', 5],
          ['Grundlagen der Digitalisierung (Vorlesung MATCH)', 5],
          ['Mathematik für die Ingenieurwissenschaften II', 8],
          ['Konstruktionslehre II: Rechnerunterstützter Entwurf', 5],
          ['Technische Mechanik II: Festigkeitslehre', 5]
        ],
        [
          ['Thermodynamik I', 5],
          ['Einführung in die Produktionstechnik I', 5],
          ['Grundlagen der Digitalisierung: Digitale Werkzeuge', 4],
          ['Dynamische Systeme mit Matlab-Tutorial', 5],
          ['Konstruktionslehre III: Maschinenelemente', 3],
          ['Technische Mechanik III: Kinematik und Kinetik', 5],
          ['Einführung in das wissenschaftliche Arbeiten', 2, U]
        ],
        [
          ['Mathematik für die Ingenieurwissenschaften III – Numerik', 6],
          ['Einführung in die Produktionstechnik II', 4],
          ['Ingenieurwissenschaftliche Methodik und Problemlösen: Praxisprojekt', 5],
          ['Konstruktionslehre IV: Grundlagen der Antriebstechnik und Konstruktives Projekt III', 7],
          ['Technische Mechanik IV: Technische Schwingungslehre', 5]
        ],
        [
          ['Wärme- und Stoffübertragung', 5],
          ['Strömungsmechanik', 5],
          ['Messtechnik', 5],
          ['Pflicht-Spezialisierung', 5],
          ['Wahlpflichtmodul 1', 5],
          ['Studium Generale / Tutorien', 5, U]
        ],
        [
          ['Wahlpflichtmodul 2 (oder Fachpraktikum)', 5],
          ['Wahlpflichtmodul 3 (oder Fachpraktikum)', 5],
          ['Wahlpflichtmodul 4 (oder Fachpraktikum)', 5],
          ['Bachelorarbeit inkl. Präsentation', 15]
        ]
      ]
    },
    {
      id: 'energietechnik',
      name: 'Energietechnik',
      degree: 'B. Sc.',
      source: 'Curriculum Energietechnik (B. Sc.), Start WiSe 2026/27, Stand 28.09.2026',
      startTerm: 'WiSe',
      ectsGoal: 180,
      semesters: [
        [
          ['Mathematik für die Ingenieurwissenschaften I', 8],
          ['Grundlagen der Technischen Mechanik I', 5],
          ['Konstruktionslehre / Konstruktives Projekt', 4],
          ['Grundlagen der Elektrotechnik: Gleich- und Wechselstromnetzwerke', 6],
          ...STUDIENEINSTIEG_ENERGIETECHNIK
        ],
        [
          ['Mathematik für die Ingenieurwissenschaften II', 8],
          ['Grundlagen der Werkstoffkunde', 3],
          ['Grundlagen der Technischen Mechanik II', 5],
          ['Elektrotechnisches Grundlagenlabor I', 2, U],
          ['Grundlagen der Elektrotechnik: elektrische und magnetische Felder', 8],
          ['Aspekte der Energiewende', 3]
        ],
        [
          ['Mathematik für die Ingenieurwissenschaften III – Numerik', 6],
          ['Programmieren für die Energietechnik', 5],
          ['Grundlagen der Elektrotechnik: Spezielle Netzwerktheorie / Grundlagenlabor II', 5],
          ['Grundlagen der elektromagnetischen Energiewandlung', 5],
          ['Thermodynamik I', 5],
          ['Grundlagen der elektrischen Energiewirtschaft', 3],
          ['Studium Generale I', 3, U]
        ],
        [
          ['Grundlagen der Mess- und Regelungstechnik – Übung', 2, U],
          ['Energietechnische Grundkompetenz I (Wahlpflicht)', 5],
          ['Energietechnische Grundkompetenz II (Wahlpflicht)', 5],
          ['Energietechnische Grundkompetenz III (Wahlpflicht)', 5],
          ['Energietechnische Grundkompetenz IV (Wahlpflicht)', 5],
          ['Ethische Aspekte des Ingenieurberufs', 1, U],
          ['Einführung in das deutsche Energie- und Klimarecht', 3],
          ['Studium Generale II', 4, U]
        ],
        [
          ['Grundlagen der Mess- und Regelungstechnik', 4],
          ['Bachelorprojekt', 5],
          ['Energietechnische Grundkompetenz V (Wahlpflicht)', 5],
          ['Energietechnische Grundkompetenz VI (Wahlpflicht)', 5],
          ['Schwerpunkt-Wahlpflicht I', 5],
          ['Schwerpunkt-Wahlpflicht II', 5],
          ['Grundlagen des wissenschaftlichen Schreibens', 2, U]
        ],
        [
          ['Schwerpunkt-Wahlpflicht III', 5],
          ['Schwerpunkt-Wahlpflicht IV', 5],
          ['Schwerpunkt-Wahlpflicht V', 5],
          ['Bachelorarbeit inkl. Kolloquium', 15]
        ]
      ]
    },
    {
      id: 'wiing',
      name: 'Wirtschaftsingenieurwesen',
      degree: 'B. Sc.',
      source: 'Studienaufbau Wirtschaftsingenieurwesen (B. Sc.); Kompetenzbereiche Ökonomie (15 LP) und Technik (20 LP) als 5-LP-Platzhalter auf das 4.–6. Semester verteilt',
      startTerm: 'WiSe',
      ectsGoal: 180,
      semesters: [
        [
          ['BWL I', 6],
          ['VWL I', 6],
          ['Mathematik für die Ingenieurwissenschaften I', 8],
          ['Grundlagen der Elektrotechnik: Netzwerke', 6],
          ['Grundlagen der Technischen Mechanik I', 5]
        ],
        [
          ['BWL II', 8],
          ['Mathematik für die Ingenieurwissenschaften II', 8],
          ['Elektrotechnik-Labor', 2, U],
          ['Grundlagen der Elektrotechnik: Felder', 8],
          ['Grundlagen der Technischen Mechanik II', 5]
        ],
        [
          ['BWL III', 8],
          ['Numerik', 6],
          ['Werkstoffkunde I', 5],
          ['Konstruktion', 4],
          ['Digitale Systeme', 5]
        ],
        [
          ['BWL IV', 12],
          ['BWL V', 8],
          ['Informatik', 5],
          ['Technischer Kompetenzbereich I', 5]
        ],
        [
          ['VWL III', 8],
          ['Akademisches Arbeiten', 2, U],
          ['Thermodynamik', 5],
          ['Kompetenzbereich Ökonomie I', 5],
          ['Kompetenzbereich Ökonomie II', 5],
          ['Technischer Kompetenzbereich II', 5]
        ],
        [
          ['Kompetenzbereich Ökonomie III', 5],
          ['Technischer Kompetenzbereich III', 5],
          ['Technischer Kompetenzbereich IV', 5],
          ['Bachelorarbeit mit Präsentation', 15]
        ]
      ]
    },
    {
      id: 'wiwi',
      name: 'Wirtschaftswissenschaft',
      degree: 'B. Sc.',
      source: 'Studienaufbau Wirtschaftswissenschaft (B. Sc.); Wahlmodule (Kompetenzbereiche BWL/VWL je 20 LP) als 5-LP-Platzhalter auf das 5.–6. Semester verteilt',
      startTerm: 'WiSe',
      ectsGoal: 180,
      semesters: [
        [
          ['BWL I', 6],
          ['VWL I', 6],
          ['Mathematik 1', 8],
          ['Beschreibende Statistik', 6],
          ['Öffentliches Recht', 4]
        ],
        [
          ['BWL II', 8],
          ['VWL II', 8],
          ['Mathematik 2', 4],
          ['Schließende Statistik', 6],
          ['Privatrecht', 4]
        ],
        [
          ['BWL III', 8],
          ['VWL III', 8],
          ['VWL IV', 8],
          ['Empirische Wirtschaftsforschung', 8]
        ],
        [
          ['BWL IV', 12],
          ['BWL V', 8],
          ['VWL V', 8]
        ],
        [
          ['Kompetenzbereich BWL I', 5],
          ['Kompetenzbereich BWL II', 5],
          ['Kompetenzbereich BWL III', 5],
          ['Kompetenzbereich VWL I', 5],
          ['Kompetenzbereich VWL II', 5],
          ['Schlüsselkompetenzen / Studium Generale', 5, U]
        ],
        [
          ['Kompetenzbereich BWL IV', 5],
          ['Kompetenzbereich VWL III', 5],
          ['Kompetenzbereich VWL IV', 5],
          ['Bachelorarbeit', 15]
        ]
      ]
    },
    {
      id: 'bau',
      name: 'Bau- und Umweltingenieurwesen',
      degree: 'B. Sc.',
      source: 'Aufbau des Bachelorstudiums Bau- und Umweltingenieurwesen (B. Sc.); Wahlmodule (Kompetenzbereiche 9–16 / Mobilitätsfenster) als Platzhalter',
      startTerm: 'WiSe',
      ectsGoal: 180,
      semesters: [
        [
          ['Mathematik für die Ingenieurwissenschaften I', 8],
          ['Baumechanik A', 8],
          ['Geodäsie und Geoinformation', 3],
          ['Baustoffkunde A', 5],
          ['Projekte des Ingenieurwesens', 4]
        ],
        [
          ['Mathematik für die Ingenieurwissenschaften II', 8],
          ['Baumechanik B', 7],
          ['Digitale Technologien im Ingenieurwesen', 5],
          ['Grundlagen der Baukonstruktion', 3],
          ['Grundlagen der Bauphysik (Teil 1)', 2],
          ['Baustoffkunde B', 5]
        ],
        [
          ['Baustatik', 5],
          ['Fluidmechanik I', 5],
          ['Thermodynamik', 3],
          ['Stochastik für Ingenieure', 5],
          ['CAD für Bauingenieure', 2],
          ['Grundlagen der Bauphysik (Teil 2)', 3],
          ['Bodenmechanik und Gründungen', 6]
        ],
        [
          ['Umweltbiologie und -chemie', 5],
          ['Grundlagen statisch unbestimmter Tragwerke', 5],
          ['Grundlagen des konstruktiven Ingenieurbaus I', 6],
          ['Projekt- und Vertragsmanagement', 6],
          ['Fluidmechanik II', 6],
          ['Wissenschaftliches Arbeiten im Ingenieurwesen', 5]
        ],
        [
          ['Wahlmodul 1 (Mobilitätsfenster)', 5],
          ['Wahlmodul 2 (Mobilitätsfenster)', 5],
          ['Wahlmodul 3 (Mobilitätsfenster)', 5],
          ['Wahlmodul 4 (Mobilitätsfenster)', 5],
          ['Wahlmodul 5 (Mobilitätsfenster)', 5],
          ['Wahlmodul 6 (Mobilitätsfenster)', 5]
        ],
        [
          ['Wahlmodul 7', 6],
          ['Wahlmodul 8', 6],
          ['Wahlmodul 9', 6],
          ['Bachelorarbeit', 12]
        ]
      ]
    },
    {
      id: 'geodaesie',
      name: 'Geodäsie und Geoinformatik',
      degree: 'B. Sc.',
      source: 'Modulkatalog 2024/2025 Geodäsie und Geoinformatik, Studienplan für das Bachelorstudium',
      startTerm: 'WiSe',
      ectsGoal: 180,
      semesters: [
        [
          ['Mathematik für die Ingenieurwissenschaften I', 8],
          ['Experimentalphysik I für Chemie, Geowissenschaften und Geodäsie', 4],
          ['Sensorik', 5],
          ['Grundlagen der Geoinformatik und Raumplanung', 5],
          ['Informatik für Ingenieure', 6]
        ],
        [
          ['Mathematik für die Ingenieurwissenschaften II', 8],
          ['Experimentalphysik II', 4],
          ['Physik-Praktikum', 3],
          ['Grundlagen geodätischer Auswertemethoden', 6],
          ['Einführung in GIS und Kartographie II / Praxisprojekt Topographie', 5],
          ['Digitale Bildverarbeitung', 6]
        ],
        [
          ['Mathematik III', 5],
          ['Grundlagen der Erdmessung', 5],
          ['Mess- und Rechenverfahren in der Ingenieurgeodäsie', 5],
          ['Ausgleichungsrechnung und Statistik', 5],
          ['Grundlagen der Photogrammetrie', 5],
          ['Datenstrukturen und Algorithmen', 5]
        ],
        [
          ['Grundlagen der GNSS und Navigation', 5],
          ['Ingenieurgeodäsie / Praxisprojekt Ingenieurgeodäsie', 7],
          ['Schätz- und Prädiktionsverfahren in der Ingenieurgeodäsie und im Immobilienmanagement', 7],
          ['Modellierung und Erfassung topographischer Daten', 6],
          ['Grundlagen der Datenbanksysteme', 5]
        ],
        [
          ['GNSS II und Mathematische Geodäsie', 5],
          ['Physikalische Geodäsie / Gravimetrie', 5],
          ['Multi-Sensor-Systeme', 5],
          ['Flächenmanagement', 5],
          ['GIS II – Zugriffsstrukturen und Algorithmen', 5],
          ['Bachelorprojekt', 5]
        ],
        [
          ['Geodätische Weltraumverfahren / Praxisprojekt Landesvermessung', 7],
          ['Fernerkundung', 5],
          ['Studium Generale', 6, U],
          ['Bachelorarbeit', 12]
        ]
      ]
    }
  ];
  PROFILES.sort((a, b) => a.name.localeCompare(b.name, 'de'));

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
