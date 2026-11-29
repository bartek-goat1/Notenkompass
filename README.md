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
- Klausurtermine pro Fach (mehrere möglich, mit Datum, Uhrzeit, Dauer, Raum) – mit einem Tipp in Google Kalender oder Apple Kalender (.ics)
- Tägliche Erinnerung um 7 Uhr mit offenen To-dos und Klausuren der nächsten 7 Tage
- Synchronisation zwischen eigenen Geräten per Sync-Code, Ende-zu-Ende-verschlüsselt (der Server sieht nur verschlüsselte Daten)
- Vorlagen mit allen Modulen für 8 Bachelorstudiengänge der LUH: Bau- und Umweltingenieurwesen, Elektrotechnik und Informationstechnik, Energietechnik, Geodäsie und Geoinformatik, Maschinenbau, Mechatronik, Wirtschaftsingenieurwesen, Wirtschaftswissenschaft
- Hell- und Dunkelmodus, Export/Import als JSON-Backup

## Installieren

- **iPad / iPhone:** Link in Safari öffnen → Teilen → „Zum Home-Bildschirm“
- **Android:** Link in Chrome öffnen → Menü ⋮ → „App installieren“

Danach die App immer über das Icon starten. Daten werden nur lokal im Browser gespeichert – regelmäßig unter *Einstellungen → Exportieren* ein Backup anlegen.

## Tägliche Erinnerung einrichten (einmalig)

Web-Apps können sich nicht selbst zu einer festen Uhrzeit wecken. Deshalb schickt ein kostenloser
GitHub-Actions-Zeitplan (`.github/workflows/taegliche-erinnerung.yml`) jeden Morgen einen leeren
„Weckruf“. Den Inhalt der Benachrichtigung baut die App auf dem Gerät selbst – To-dos und Noten
landen nie auf GitHub.

1. **Secret für den Schlüssel:** Im Repository *Settings → Secrets and variables → Actions →
   New repository secret*: Name `VAPID_PRIVATE_KEY`, Wert = privater Schlüssel aus der lokalen
   Datei `VAPID-Schluessel.txt` (liegt nicht im Repository).
2. **In der App aktivieren:** *Einstellungen → Tägliche Erinnerung → Benachrichtigungen aktivieren*
   (auf iPad/iPhone nur in der installierten Home-Bildschirm-App, ab iPadOS/iOS 16.4).
   Dann *Geräte-Code kopieren*.
3. **Secret für die Geräte:** neues Secret `PUSH_SUBSCRIPTIONS`, Wert = Geräte-Code.
   Mehrere Geräte: ein Code pro Zeile (Secret später über *Update* ersetzen).
4. **Testen:** Reiter *Actions → Tägliche Erinnerung → Run workflow* sendet sofort.

Hinweise: GitHub startet Zeitpläne oft einige Minuten verspätet (Ankunft ca. 7:00–7:20 Uhr).
In öffentlichen Repositories pausiert GitHub Zeitpläne nach 60 Tagen ohne Commit –
dann im Reiter *Actions* wieder aktivieren.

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
| `sync.js` | Geräte-Synchronisation (Verschlüsselung, Zusammenführen) |
| `server/worker.js` | Cloudflare Worker: Push-Erinnerung und Sync-Speicher |
| `sw.js`, `manifest.json` | Offline-Nutzung und Installation |
