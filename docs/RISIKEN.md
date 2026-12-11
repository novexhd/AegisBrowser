# Risiken

Kurz, ehrlich, mit Gegenmaßnahme.

## 1. userChrome.css ist nicht offiziell

Firefox darf Selektoren jederzeit ändern. Besonders die Leisten wurden 2025/2026 umgebaut.

- Folge: Tabs oder Adressleiste sehen nach einem Firefox-Update anders aus.
- Gegenmaßnahme: `@import` in `userChrome.css` auskommentieren und Firefox neu starten.
  Aegis startet weiter, nur die Optik ist dann Firefox-Standard.
- Seit 0.3.0 gibt es keine eigene Seitenleiste mehr. Die Dienste stehen auf der Startseite,
  deshalb kann die Seitenleiste die Oberfläche nicht mehr verdecken.

## 2. fx-autoconfig (nur wenn du Schritt 1c willst)

Nicht enthalten. Wenn du ihn willst:

- Zwei bis drei Dateien landen im **Firefox-Programmordner** (Adminrechte).
- Sie gelten für **alle Profile** dieser Installation.
- Das Skript läuft mit vollen Browser-Rechten. Es kann alles, auch Schaden.
- Firefox-Updates können die internen Schnittstellen ändern. Dann bricht das Skript.
- Nicht signierbar, nicht auf AMO, nicht für andere verteilbar.

Gegenmaßnahme: genau eine Datei, klein, kommentiert, und Aegis läuft ohne sie weiter.
Details: `docs/OPTIONAL-FX-AUTOCONFIG.md`.

## 3. Spotify-Steuerung

Aegis liest Titel und Cover über `navigator.mediaSession` und klickt die Knöpfe über
`data-testid` und `aria-label`.

- Folge: Nach einem Spotify-Umbau wirken Play/Pause/Vor/Zurück nicht mehr.
- Gegenmaßnahme: Spotify-Tab anzeigen, Seite neu laden. Falls es bleibt: Selektoren in
  `content/spotify.js` anpassen. Titel und Cover funktionieren meist weiter.

## 4. Spotify-Tab und Firefox Sync

Ein versteckter Tab ist ein normaler Tab.

- Folge: Auf dem iPhone erscheint „Spotify“ in der Tab-Liste.
- Firefox filtert Tabs nur nach Schema (`about:`, `moz-extension:`), nicht nach Adresse.
- Gegenmaßnahme: akzeptieren, oder Schritt 1c bauen. Ein Panel ohne Tab erscheint nicht in Sync.

## 5. Arbeitsbereiche und Sync

Firefox Sync überträgt offene Tabs flach: keine Fenster, keine Gruppen, keine Reihenfolge.

- Folge: Auf dem iPhone sind alle Tabs eine Liste. Arbeitsbereiche gibt es dort nicht.
- Gegenmaßnahme: Arbeitsbereiche lokal halten (Etappe 4) und im Backup sichern.

## 6. Gaming-Modus entlädt Tabs

`tabs.discard()` wirft den Speicher eines Tabs weg. Nicht gespeicherte Formulare gehen verloren.

- Gegenmaßnahme: Vor dem Gaming-Modus Formulare abschicken. Der aktive Tab bleibt immer geladen.

## 7. Glances im Container

Ohne `pid: host` und `/:/host` zeigt Glances Werte des Containers.

- Folge: CPU und RAM wirken zu niedrig, Speicher zeigt das Image.
- Gegenmaßnahme: Compose-Datei aus `config/glances/` nutzen und Werte mit `htop` prüfen.

## 8. Sicherheit der Server-API

Glances liefert Prozesslisten und Systemwerte.

- Folge: Wer Zugriff hat, sieht viel.
- Gegenmaßnahme: Passwort, nur Heimnetz und Tailscale, keine Portfreigabe, `chmod 600`
  auf `glances.conf`, Docker-Socket nur lesend.

## 9. Rollback nach Firefox-Update

Ein altes Profil mit einer neuen Firefox-Version ist meist unkritisch. Umgekehrt kann es
Daten kosten.

- Gegenmaßnahme: `scripts/pre-update-backup.ps1` vor jedem Update. Alte Firefox-Version
  aufbewahren. Vor dem Downgrade eine zweite Sicherung anlegen.

## 10. Signierung

Unsignierte Erweiterungen laufen in Firefox Release nur temporär. Aegis 0.2 nutzt deshalb standardmäßig einen eigenen Browserlauf (Developer Edition); damit ist die Erweiterung dauerhaft aktiv.

- Folge: Nach einem Neustart ist Aegis weg.
- Gegenmaßnahme: über addons.mozilla.org signieren (Kanal „unlisted“) oder Developer Edition
  mit `xpinstall.signatures.required = false` nutzen.

## 11. Glas-Effekt und Leistung

`backdrop-filter` kostet GPU-Leistung.

- Folge: Ruckeln auf schwacher Hardware, besonders im Gaming-Modus.
- Gegenmaßnahme: Gaming-Modus entlädt Tabs. Wenn es bleibt: Blur-Regeln in
  `@import` in `userChrome.css` entfernen.
