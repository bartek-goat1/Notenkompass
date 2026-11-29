# Notenkompass-Server (Cloudflare Worker)

**Tägliche Erinnerung:** meldet Geräte automatisch an, sobald jemand in der App „Benachrichtigungen
aktivieren“ antippt, und weckt jeden Morgen um 7 Uhr (deutsche Zeit) alle angemeldeten Geräte.
Gespeichert werden nur Geräte-Adressen (Schlüssel `sub:…`).

**Synchronisation:** speichert pro Sync-Code einen verschlüsselten Datenstand (Schlüssel `sync:…`).
Verschlüsselt wird auf dem Gerät; der Server kennt weder den Code noch den Inhalt.
Beides liegt im selben KV-Namespace `SUBS`.

**Code aktualisieren:** Worker → *Edit code* → Inhalt durch die aktuelle `worker.js` ersetzen → *Deploy*.

## Einrichtung im Cloudflare-Dashboard (einmalig, kostenlos)

1. **Konto:** auf https://dash.cloudflare.com registrieren (Free-Plan reicht).
2. **Speicher anlegen:** *Storage & Databases → Workers KV → Create* –
   Name `notenkompass-subs`.
3. **Worker anlegen:** *Workers & Pages → Create → Worker* (Vorlage „Hello World“),
   Name `notenkompass-push` → *Deploy*.
   Dann *Edit code*, den gesamten Inhalt durch `worker.js` ersetzen → *Deploy*.
4. **Speicher verbinden:** im Worker *Settings → Bindings → Add → KV namespace* –
   Variable name `SUBS`, Namespace `notenkompass-subs`.
5. **Schlüssel hinterlegen:** *Settings → Variables and Secrets → Add*
   - Typ *Text*: `VAPID_PUBLIC_KEY` = öffentlicher Schlüssel (steht in `app.js`)
   - Typ *Secret*: `VAPID_PRIVATE_KEY` = privater Schlüssel (lokale Datei `VAPID-Schluessel.txt`)
6. **Zeitplan:** *Settings → Trigger Events → Add → Cron Triggers* – zwei Einträge:
   `0 5 * * *` und `0 6 * * *` (UTC; der Worker sendet nur, wenn es in Berlin 7 Uhr ist).
7. **Adresse eintragen:** die Worker-Adresse (`https://notenkompass-push.<name>.workers.dev`)
   in `app.js` bei `PUSH_SERVER` eintragen, `CACHE_VERSION` in `sw.js` erhöhen, App hochladen.

Prüfen: Die Worker-Adresse im Browser öffnen → `{"ok":true,"app":"notenkompass-push"}`.

Danach werden die GitHub-Action `taegliche-erinnerung.yml` und die GitHub-Secrets nicht mehr gebraucht.
