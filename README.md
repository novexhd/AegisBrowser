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
Es wurde **nicht auf Windows getestet** – diese Umgebung hat kein Windows und kein Firefox.
Die Checklisten in `docs/` sind für deinen Test gedacht.

Was hier gebaut ist:

- schwebende Aegis-Seitenleiste (CSS) mit Diensten und Mediensteuerung
- Spotify läuft in einem versteckten Tab weiter
- eigener neuer Tab: Kacheln (ziehen, Größe ändern, gespeichert), Schnellstart,
  Hintergrundbild oder -video, Spotify-Widget, Server-Widget
- Gaming-Modus: Tabs entladen, Videos und Animationen anhalten
- Einstellungsseite mit Server-Test, Sicherung und Wiederherstellung
- Glances-Konfiguration für CasaOS (API 4, Docker)
- Installations-, Sicherungs- und Build-Skripte für Windows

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
| `scripts/` | PowerShell: installieren, sichern, XPI bauen |
| `config/glances/` | Docker-Compose und Konfiguration für den Server |
| `docs/` | Test-Checklisten, Risiken, Server-Anleitung, optionaler Schritt 1c |

Drei Schichten, klar getrennt:

1. **Profil** – Optik und Einstellungen. Kein JavaScript.
2. **Erweiterung** – alles, was Bedienung braucht.
3. **Optional** – `fx-autoconfig` nur für echte Seiten im Panel. Nicht enthalten.

---

## Schnellstart (Windows)

```powershell
# 1. Erweiterung bauen
powershell -ExecutionPolicy Bypass -File scripts\build-xpi.ps1

# 2. Profil anlegen, Dateien kopieren, Verknüpfung erstellen
powershell -ExecutionPolicy Bypass -File scripts\install.ps1
```

Danach:

1. Aegis über die Verknüpfung auf dem Desktop starten.
2. Rechtsklick auf das Taskleisten-Symbol → „An Taskleiste anheften“.
   Windows 11 erlaubt das Anheften nur von Hand; `firefox.exe` bleibt unverändert.
3. In Aegis: Einstellungen → Server-Adresse eintragen (siehe `docs/SERVER.md`).

Dein normales Firefox-Profil wird nicht angefasst. Das Skript legt ein eigenes
Profil unter `%LOCALAPPDATA%\Aegis\profile` an.

**Zum Ausprobieren ohne Signatur:** in Developer Edition
`xpinstall.signatures.required` auf `false` setzen, dann die XPI installieren.
In Release geht nur `about:debugging` → „Temporäre Erweiterung laden“ (weg nach Neustart).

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
