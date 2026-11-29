# Notenkompass

Notenrechner fürs Studium als Web-App (PWA): Noten, ECTS und To-dos im Blick – offline nutzbar, alle Daten bleiben auf dem eigenen Gerät.

**➜ App öffnen: https://bartek-goat1.github.io/Notenkompass/**

## Funktionen

- Semester und Fächer mit ECTS, Typ (benotet / unbenotet) und Status
- Teilnoten mit Gewichtung, z. B. mehrere Kurzklausuren; Fachnote auch direkt eintragbar
- Jede Note von 1,0 bis 5,0 – Schnellauswahl oder freie Eingabe (z. B. 2,5)
- ECTS-gewichteter Gesamt- und Semesterschnitt (abgeschnitten oder exakt)
- ECTS-Fortschritt und Zielrechner: Welchen Schnitt brauche ich noch für meine Wunschnote?
- Notizen und To-dos pro Fach, überfällige Aufgaben werden hervorgehoben
- Vorlagen mit allen Modulen für 8 Bachelorstudiengänge der LUH: Bau- und Umweltingenieurwesen, Elektrotechnik und Informationstechnik, Energietechnik, Geodäsie und Geoinformatik, Maschinenbau, Mechatronik, Wirtschaftsingenieurwesen, Wirtschaftswissenschaft
- Hell- und Dunkelmodus, Export/Import als JSON-Backup

## Installieren

- **iPad / iPhone:** Link in Safari öffnen → Teilen → „Zum Home-Bildschirm“
- **Android:** Link in Chrome öffnen → Menü ⋮ → „App installieren“

Danach die App immer über das Icon starten. Daten werden nur lokal im Browser gespeichert – regelmäßig unter *Einstellungen → Exportieren* ein Backup anlegen.

## Entwicklung

Reines HTML, CSS und JavaScript – kein Framework, kein Build-Schritt.

```
py -m http.server 8123
```

Dann `http://localhost:8123` öffnen; Tests der Notenberechnung unter `/tests.html`.

Bei jeder Änderung `CACHE_VERSION` in `sw.js` erhöhen, damit installierte Apps das Update bekommen.

| Datei | Inhalt |
|---|---|
| `index.html`, `styles.css` | Oberfläche |
| `app.js` | App-Logik, Ansichten, Formulare |
| `calc.js` | Notenberechnung |
| `db.js` | Speicherung in IndexedDB |
| `profiles.js` | Studiengangs-Vorlagen |
| `sw.js`, `manifest.json` | Offline-Nutzung und Installation |
