# Schwebende Seitenleiste (fx-autoconfig)

**In Aegis 0.6.0 enthalten.** Der Installer richtet fx-autoconfig im eigenen
Aegis-Browserlauf ein. Der normale Firefox bleibt unberührt.

## Wozu

Web-Erweiterungen dürfen keine fremde Seite einbetten, wenn die Seite es verbietet.
ChatGPT, Gmail, WhatsApp und Instagram senden `X-Frame-Options` oder `frame-ancestors`.
Ein `<iframe>` bleibt leer.

Ein `<browser>`-Element auf Browser-Ebene darf es. Deshalb läuft die Seitenleiste als
kleines Skript im Browser-Kontext: `profile/chrome/JS/aegis-sidebar.uc.js`.

## Wie es funktioniert

1. Der Installer kopiert `autoconfig/program/config.js` und
   `autoconfig/program/defaults/pref/config-prefs.js` in den Aegis-Browserlauf
   (`%LOCALAPPDATA%\Aegis\browser`).
2. Firefox lädt dadurch `chrome/utils/boot.sys.mjs` aus dem Profil.
3. Der Loader startet alle `.uc.js`-Dateien aus `profile/chrome/JS/`.
4. `aegis-sidebar.uc.js` baut das Panel: links eine Spalte mit den App-Symbolen,
   daneben eine echte Seite. Der Knopf mit dem Aegis-Schild rechts in der Leiste
   öffnet und schließt das Panel.

## Grenzen

- Das Panel lädt die Seite direkt. Einloggen funktioniert, weil es ein echter Browser ist.
- Die App-Liste im Panel steht im Skript. Änderungen an der Startseite ändern das Panel nicht.
- Kein Tab, keine Sync-Einträge, keine Werbeblocker-Erweiterung im Panel.

## Risiken

- Der Programmordner des Aegis-Browserlaufs wird verändert.
- Voller Browser-Kontext: Ein Fehler im Skript kann den Start stören.
- Firefox-Updates können interne Schnittstellen ändern.
- Nur der Aegis-Browserlauf ist betroffen, nie ein normaler Firefox.

## Rückweg

1. Aegis schließen.
2. `config.js` und `defaults\pref\config-prefs.js` aus `%LOCALAPPDATA%\Aegis\browser` löschen.
3. `profile/chrome/utils` und `profile/chrome/JS` im Aegis-Profil löschen.
4. Aegis starten. Alles andere läuft weiter.

## Herkunft

`profile/chrome/utils/` und `autoconfig/program/` stammen von
[fx-autoconfig](https://github.com/MrOtherGuy/fx-autoconfig) von MrOtherGuy,
Lizenz MPL-2.0. Die Lizenz liegt unter `autoconfig/LICENSE-fx-autoconfig`.
