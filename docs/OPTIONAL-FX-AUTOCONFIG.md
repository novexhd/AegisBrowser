# Optionaler Schritt 1c: echte Seiten im Panel

**Nicht enthalten.** Aegis 0.2 funktioniert ohne. Dieser Schritt ist die einzige Möglichkeit,
ChatGPT, Gmail, WhatsApp oder Spotify **im** Panel anzuzeigen statt in einem Tab.

## Warum es nicht ohne geht

Web-Erweiterungen dürfen keine fremde Seite einbetten, wenn die Seite es verbietet.
ChatGPT, Gmail, WhatsApp, Spotify und Instagram senden `X-Frame-Options` oder
`frame-ancestors`. Ein `<iframe>` bleibt leer.

Ein `<browser>`-Element auf Chrome-Ebene darf es. Dafür braucht Firefox Code außerhalb
der Erweiterung: `fx-autoconfig` lädt eine JavaScript-Datei im Browser-Kontext.

## Was dafür nötig ist

1. `fx-autoconfig` von MrOtherGuy (MPL-2.0) herunterladen.
2. Dateien aus `program/` in den Firefox-Programmordner kopieren (Adminrechte):
   `defaults/pref/config-prefs.js` und `config.js`.
3. Im Aegis-Profil: `chrome/scripts/boot.sys.mjs`, `utils.sys.mjs`, `fs.sys.mjs`.
4. Ein eigenes Skript `chrome/scripts/aegis-panel.uc.js`, das ein `<browser>`-Element
   in ein schwebendes Panel setzt und die Seite lädt.

## Risiken

- Programmordner wird verändert. Das gilt für **alle** Profile dieser Installation.
- Voller Browser-Kontext: Das Skript kann alles. Ein Fehler kann Firefox unbrauchbar machen.
- Firefox-Updates können die internen Schnittstellen ändern. Danach startet Firefox
  eventuell mit Fehlern, bis die Dateien entfernt sind.
- Nicht signierbar, nicht auf AMO, nicht für andere zum Installieren.
- Nach jeder Firefox-Hauptversion erneut prüfen.

## Rückweg

1. Firefox schließen.
2. `config.js` und `defaults/pref/config-prefs.js` aus dem Programmordner löschen.
3. Ordner `chrome/scripts/` im Profil löschen.
4. Firefox starten. Aegis läuft ohne Panel weiter.

## Empfehlung

Erst Etappe 1 ohne diesen Schritt testen. Wenn das Panel und Spotify stabil laufen,
Schritt 1c als eigenes Experiment auf einem zweiten Profil bauen. Nicht im Alltagsprofil
anfangen.

Ich baue diesen Schritt erst, wenn du ihn ausdrücklich freigibst. Er ist bewusst nicht
Teil von Version 0.2.
