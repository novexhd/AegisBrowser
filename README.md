<p align="center">
  <img src="assets/logo.svg" width="96" alt="Aegis">
</p>

<h1 align="center">Aegis Browser</h1>

<p align="center">
  Ein Umbau des offiziellen Firefox für Windows.<br>
  Ruhiger, dunkler, dichter als Opera. Eigenes Profil, eigene Oberfläche, eigene Erweiterung.
</p>

---

## Status

**Testversion 0.1.0.** Das ist ein Gerüst mit vollständiger Grundfunktion.
Die Installations- und Deinstallationsskripte wurden auf diesem Windows-PC mit Firefox 162
ausgeführt. Die Erweiterung selbst wurde noch nicht in Firefox geladen.
Die Checklisten in `docs/` sind für deinen Test gedacht.

Was hier gebaut ist:

- schwebende Aegis-Seitenleiste (CSS) mit Diensten und Mediensteuerung
- Spotify läuft in einem versteckten Tab weiter
- eigener neuer Tab: Kacheln (ziehen, Größe ändern, gespeichert), Schnellstart,
  Hintergrundbild oder -video, Spotify-Widget, Server-Widget
- Gaming-Modus: Tabs entladen, Videos und Animationen anhalten
- Einstellungsseite mit Server-Test, Sicherung und Wiederherstellung
- Glances-Konfiguration für CasaOS (API 4, Docker)
- Installations-, Deinstallations-, Sicherungs- und Build-Skripte für Windows

---

## Grenzen (bitte zuerst lesen)

1. **Seiten können nicht im Panel eingebettet werden.** ChatGPT, Gmail, WhatsApp und Spotify
   verbieten das Einbetten (`X-Frame-Options` / `frame-ancestors`). Die Kacheln öffnen
   deshalb Tabs. Echtes Einbetten braucht `fx-autoconfig` – siehe
   [docs/OPTIONAL-FX-AUTOCONFIG.md](docs/OPTIONAL-FX-AUTOCONFIG.md). Das ist bewusst
   **nicht** eingebaut, weil es Programmdateien verändert.
2. **Firefox Release nimmt unsignierte Erweiterungen nur vorübergehend an.** Dauerhaft
   braucht es eine Signatur über addons.mozilla.org (Kanal „unlisted“, kostenlos) oder
   Firefox Developer Edition mit `xpinstall.signatures.required = false`.
   Anleitung: [docs/SIGNIEREN.md](docs/SIGNIEREN.md). Der Installer erkennt eine signierte
   XPI automatisch.
3. **Der versteckte Spotify-Tab erscheint in Firefox Sync** auf dem iPhone als normaler Tab.
   Firefox filtert nur nach Schema, nicht nach Adresse. Ein Panel ohne Tab löst das
   (Schritt 1c), ist aber noch nicht gebaut.
4. **Arbeitsbereiche fehlen noch.** Tab-Gruppen sind in Firefox nativ, werden aber nicht
   synchronisiert. Ein Arbeitsbereichs-Konzept folgt in Etappe 4.
5. **`userChrome.css` ist nicht offiziell.** Nach Firefox-Updates können Selektoren brechen.
   Der Schalter `aegis.sidebar.overlay` in `about:config` schaltet das schwebende Panel ab.

---

## Aufbau

| Ordner | Inhalt |
|---|---|
| `profile/` | Vorlage für das Aegis-Profil: `userChrome.css`, `userContent.css`, `user.js` |
| `extension/` | Die WebExtension: Seitenleiste, neuer Tab, Einstellungen, Inhalts-Skripte |
| `assets/` | Logo (SVG), Icons (PNG, ICO) |
| `scripts/` | PowerShell: installieren, deinstallieren, sichern, XPI bauen |
| `config/glances/` | Docker-Compose und Konfiguration für den Server |
| `docs/` | Test-Checklisten, Risiken, Server-Anleitung, optionaler Schritt 1c |

Drei Schichten, klar getrennt:

1. **Profil** – Optik und Einstellungen. Kein JavaScript.
2. **Erweiterung** – alles, was Bedienung braucht.
3. **Optional** – `fx-autoconfig` nur für echte Seiten im Panel. Nicht enthalten.

---

## Installation (Windows)

1. Den Ordner auf den PC legen, zum Beispiel nach `C:\Coding Projekte\Aegis Browser`.
2. `Install.bat` doppelklicken. Das Skript sucht Firefox, legt das Profil unter
   `%LOCALAPPDATA%\Aegis\profile` an, kopiert die Oberfläche und legt die
   Verknüpfung „Aegis“ auf den Desktop.
3. Aegis über die Verknüpfung starten.
4. Erweiterung laden: Bei einer signierten XPI macht das der Installer automatisch.
   Ohne Signatur öffnet er `about:debugging`; dort die XPI einmal laden.
   Das gilt bis zum nächsten Firefox-Neustart. Dauerhaft: [docs/SIGNIEREN.md](docs/SIGNIEREN.md).
5. In Aegis: Einstellungen → Server-Adresse eintragen (siehe `docs/SERVER.md`).

Dein normales Firefox-Profil wird nicht angefasst. Der Installer ändert keine
Dateien im Firefox-Programmordner und trägt kein Profil in deinen Profilmanager ein.

**Update:** Neue Version herunterladen, Ordner ersetzen, `Install.bat` erneut ausführen.
Das Profil und alle Einstellungen bleiben. Vorher legt das Skript automatisch eine
Sicherung in `%USERPROFILE%\Aegis-Backups` an.

**Entfernen:** `Uninstall.bat` doppelklicken. Es entfernt Profil und Verknüpfung.
Sicherungen und der Projektordner bleiben. Das normale Firefox bleibt unverändert.

**Taskleiste:** Rechtsklick auf das Aegis-Symbol → „An Taskleiste anheften“.
Windows 11 erlaubt das Anheften nur von Hand; `firefox.exe` bleibt unverändert.

---

## Entwicklung

Die Erweiterung ist bewusst einfach gehalten:

- Manifest V2, damit Firefox Host-Rechte beim Install vergibt.
- Kein Build-Schritt, kein Framework. Reines HTML, CSS und JavaScript.
- Kommentare auf Deutsch, kurze Funktionen.

Dateien:

```
extension/
├─ manifest.json
├─ shared/        Standardwerte, Speicher, Demo-Modus, gemeinsames CSS
├─ background/    Einstellungen, Glances, Spotify-Tab, Sicherung, Router
├─ sidebar/       Seitenleiste
├─ newtab/        Startseite mit Kacheln und Widgets
├─ settings/      Einstellungen
├─ content/       Spotify-Steuerung, Gaming-Modus auf Webseiten
└─ icons/
```

**Demo-Modus:** `extension/newtab/newtab.html` lässt sich auch ohne Firefox im Browser
öffnen (`shared/demo.js` füllt Beispieldaten ein). Nur für die Optik, nicht für echte Tests.

**Icons neu bauen:** `node scripts/make-icons.mjs`

---

## Datenschutz

- Keine Werbung, keine Telemetrie, keine Analyse.
- `user.js` schaltet Telemetrie und Studien ab, setzt strengen Tracking-Schutz.
- Alle Daten bleiben lokal: `storage.local` im Aegis-Profil.
- Das Server-Passwort liegt lokal in Firefox und **nicht** in der Sicherung.
- Sicherungen enthalten keine Passwörter, Cookies oder Tokens.

Der Server läuft nur im Heimnetz oder über Tailscale. Keine Portfreigabe im Router.

Die Erweiterung hat Zugriff auf alle Webseiten. Das ist nötig, weil der Gaming-Modus
Videos und Animationen auf jeder Seite anhalten muss. Es werden keine Seiteninhalte
weitergegeben oder gespeichert.

---

## Lizenz

**MPL-2.0.** Warum:

- Firefox selbst steht unter MPL-2.0. Unsere Profil- und CSS-Dateien passen damit zusammen.
- Datei-für-Datei-Copyleft: Wer unsere Dateien ändert, muss die Änderungen offenlegen.
  Wer nur daneben etwas Neues baut, muss nichts veröffentlichen.
- Patentlizenz und Markenregeln sind enthalten.
- Für Firefox-Erweiterungen ist MPL-2.0 der übliche Weg.

Keine Firefox- oder Opera-Logos im Projekt. Das Aegis-Schild ist eigenes Material.
