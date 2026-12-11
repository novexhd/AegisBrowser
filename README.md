<p align="center">
  <img src="assets/logo.svg" width="96" alt="Aegis">
</p>

<h1 align="center">Aegis Browser</h1>

<p align="center">
  Ein eigener, ruhiger Browser für Windows.<br>
  Aufgeräumte Startseite, Glas-Oberfläche, eigenes Profil, eigene Erweiterung.
</p>

---

## Status

**Version 0.6.0.** Auf diesem PC mit Windows 11 und dem eigenen Browserlauf
(Firefox Developer Edition 163) getestet. Die Erweiterung ist dauerhaft aktiv,
auch ohne Signatur und ohne `about:debugging`.

Was Aegis 0.6.0 mitbringt:

- eigener Browserlauf unter `%LOCALAPPDATA%\Aegis\browser` – der normale Firefox
  und sein Profil bleiben unangetastet
- neue Startseite im CasaOS-Glas: Hintergrundbild, Uhr, Ringe für CPU und RAM,
  Suche und kompakte Kacheln mit den echten App-Symbolen
- Raster: jedes Widget lässt sich im Bearbeitungsmodus auf ein Feld ziehen.
  Kleine Felder zeigen, wohin es passt; belegte Felder nimmt niemand ein
- Widget-Bibliothek über den Knopf unten rechts: Widgets hinzufügen und entfernen,
  zum Beispiel Notizen, Countdown, Kalender und Weltzeit
- Kacheln im Bearbeitungsmodus verschieben und ausblenden
- schwebende Seitenleiste: Apps öffnen sich im Panel, nicht in einem Tab.
  Der Knopf sitzt links in der Leiste, die Breite zieht man am rechten Rand
- Server-Widget: liest die CasaOS-Schnittstelle mit deinem CasaOS-Login und
  findet Glances auf Port 61208, wenn es läuft
- Erweiterung dauerhaft geladen, ohne Signatur und ohne Entwicklerwerkzeuge
- Verknüpfungen auf Desktop und im Startmenü, Autostart über den Task-Manager
- Taskleiste: Aegis starten und das laufende Symbol anheften
- Gaming-Modus, Sicherung, Server-Widget (CasaOS oder Glances)

Die Startseite ist die Aegis-Startseite, nicht die Firefox-Startseite.
Firefox-typische Willkommensseiten und Werbe-Kacheln sind im Aegis-Profil abgeschaltet.

---

## Installation (Windows)

1. Den Ordner auf den PC legen, zum Beispiel nach `C:\Coding Projekte\Aegis Browser`.
2. `Install.bat` doppelklicken.
3. Beim ersten Mal fragt der Installer, ob er den Aegis-Browserlauf laden soll
   (ca. 100 MB, von Mozilla). Mit **J** bestätigen.
4. Aegis startet danach über die Verknüpfung auf dem Desktop oder im Startmenü.

Der Installer:

- legt das Profil unter `%LOCALAPPDATA%\Aegis\profile` an,
- kopiert die Oberfläche und die Erweiterung hinein,
- lädt den Browserlauf nach `%LOCALAPPDATA%\Aegis\browser` und entpackt ihn,
- legt „Aegis“ auf dem Desktop, im Startmenü und im Autostart-Ordner an.

**Voraussetzungen:** Windows 10 oder 11, 7-Zip (für das Entpacken des Browserlaufs)
und Internet für den einmaligen Download. Administratorrechte sind nicht nötig.
Wenn 7-Zip fehlt: [7-zip.org](https://7-zip.org/) installieren und `Install.bat`
erneut ausführen.

**Kein Selbst-Update:** Der Aegis-Browserlauf aktualisiert sich nicht selbst.
Ein abgebrochenes Update kann den Programmordner unvollständig lassen. Neue
Versionen kommen über `Install.bat`; das Skript sichert das Profil zuerst.

**SmartScreen:** Der Browserlauf ist eine veränderte Kopie und nicht signiert.
Falls Windows beim ersten Start fragt: „Weitere Informationen“ → „Trotzdem ausführen“.
Der Installer selbst ändert keine Dateien in `C:\Program Files`.

### Taskleiste

Windows 11 hat „An Taskleiste anheften“ für Verknüpfungen und für das Startmenü
abgeschafft. Das Anheften des **laufenden** Fensters geht weiter:

1. Aegis über `Aegis.lnk` starten (Desktop oder Startmenü).
2. Mit der rechten Maustaste auf das Aegis-Symbol in der Taskleiste.
3. **An Taskleiste anheften** wählen.

Danach startet Aegis aus der Taskleiste mit dem richtigen Profil. Das Symbol
bleibt auch nach einem Neustart dort.

Wichtig: Nicht die `firefox.exe` im Browserlauf anheften. Dann fehlt die Profil-Angabe
und es startet das normale Firefox-Profil.

### Karten anordnen

Oben rechts auf **Bearbeiten** klicken. Das Raster wird sichtbar: kleine Felder
zeigen, wohin eine Karte passt. Eine Karte greifen und auf ein Feld ziehen; sie
rastet dort ein. Frei schweben geht nicht, damit nichts überlappt.

Unten rechts an jedem Widget sitzt ein Eckgriff. Daran ziehen ändert Breite und
Höhe. Unten an der Kante sitzt ein zweiter Griff; der ändert nur die Höhe.
Beides rastet auf Felder ein und hält die kleinste Größe ein. Belegte Felder
lässt Aegis nicht überdecken.

### Widgets hinzufügen und entfernen

Unten rechts der runde Knopf mit dem Plus öffnet die Widget-Liste. Dort steht zu
jedem Widget ein kurzer Text und ein Knopf **Hinzufügen** oder **Entfernen**.
Neue Widgets legt Aegis auf das erste freie Feld. Die Schnellstart-Leiste ist
standardmäßig aus, weil die Apps schon als Kacheln da sind.
Kacheln in der App-Karte lassen sich genauso umsortieren und mit dem ✕ ausblenden.
**Fertig** beendet den Modus. Zurück zur ersten Anordnung: Einstellungen →
Anordnung → **Standard-Anordnung**.

### Seitenleiste

Der Knopf mit dem Aegis-Schild sitzt links in der Adressleiste. Die Seitenleiste
öffnet sich links. Links stehen die Apps; ein Klick öffnet die App **im Panel**,
nicht in einem Tab. Nochmal klicken auf den Knopf schließt das Panel.
Am rechten Rand der Leiste ziehen ändert die Breite; der Wert bleibt für den
nächsten Start erhalten.

### Autostart

Der Installer legt eine Verknüpfung im Autostart-Ordner an. Windows zeigt sie im
**Task-Manager → Start-Apps** als „Aegis“. Dort lässt sie sich jederzeit aus- und
einschalten. Beim Anmelden startet Aegis mit dem Aegis-Profil.

### Update

Neue Version herunterladen, Ordner ersetzen, `Install.bat` erneut ausführen.
Profil, Layout und Anmeldungen bleiben. Vorher legt der Installer automatisch eine
Sicherung in `%USERPROFILE%\Aegis-Backups` an. Der Browserlauf wird nur beim ersten
Mal geladen; Firefox aktualisiert ihn danach selbst.

### Entfernen

`Uninstall.bat` doppelklicken. Es entfernt Profil, Browserlauf und die Verknüpfungen
auf Desktop, im Startmenü und im Autostart. Sicherungen und der Projektordner bleiben.
Das normale Firefox bleibt unverändert.

---

## Warum ein eigener Browserlauf?

Firefox Release lädt unsignierte Erweiterungen nur für eine Sitzung. Dauerhaft
verlangt Mozilla eine Signatur. Damit Aegis ohne Mozilla-Konto und ohne
`about:debugging` funktioniert, legt der Installer eine **private Kopie der
Firefox Developer Edition** an. Diese Version erlaubt unsignierte Erweiterungen,
wenn `xpinstall.signatures.required` im Profil auf `false` steht.

Die Kopie liegt in `%LOCALAPPDATA%\Aegis\browser`, nicht in `Program Files`.
Der Installer setzt nur das Symbol und den Produktnamen der Kopie. Der Code bleibt
Firefox Developer Edition unter MPL-2.0. Das normale Firefox wird nicht verändert.

Wer lieber das installierte Firefox nutzen will, kann eine signierte XPI verwenden
oder Firefox Developer Edition bzw. ESR installieren. Dann den Browserlauf-Ordner
löschen und `Install.bat` erneut ausführen. Anleitung:
[docs/SIGNIEREN.md](docs/SIGNIEREN.md).

---

## Grenzen (bitte zuerst lesen)

1. **Seiten können nicht im Panel eingebettet werden.** ChatGPT, Gmail, WhatsApp und Spotify
   verbieten das Einbetten (`X-Frame-Options` / `frame-ancestors`). Die Kacheln öffnen
   deshalb Tabs. Echtes Einbetten braucht `fx-autoconfig` – siehe
   [docs/OPTIONAL-FX-AUTOCONFIG.md](docs/OPTIONAL-FX-AUTOCONFIG.md). Das ist bewusst
   **nicht** eingebaut, weil es Programmdateien verändert.
2. **Der versteckte Spotify-Tab erscheint in Firefox Sync** auf dem iPhone als normaler Tab.
   Firefox filtert nur nach Schema, nicht nach Adresse. Ein Panel ohne Tab löst das
   (Schritt 1c), ist aber noch nicht gebaut.
3. **Arbeitsbereiche fehlen noch.** Tab-Gruppen sind in Firefox nativ, werden aber nicht
   synchronisiert. Ein Arbeitsbereichs-Konzept folgt in Etappe 4.
4. **`userChrome.css` ist nicht offiziell.** Nach Firefox-Updates können Selektoren brechen.
   In 0.4.0 gestaltet `userChrome.css` nur noch die Leisten. Die Dienste stehen auf der
   Startseite, eine eigene Seitenleiste gibt es nicht mehr.
5. **Der Browserlauf ist eine Kopie.** Er aktualisiert sich über Firefox selbst. Wenn ein
   Update die Oberfläche bricht, hilft ein erneuter Lauf von `Install.bat`.

---

## Aufbau

| Ordner | Inhalt |
|---|---|
| `profile/` | Vorlage für das Aegis-Profil: `userChrome.css`, `userContent.css`, `user.js` |
| `extension/` | Die WebExtension: neuer Tab, Einstellungen, Inhalts-Skripte |
| `assets/` | Logo (SVG), Icons (PNG, ICO), Hintergrundbild |
| `scripts/` | PowerShell: installieren, deinstallieren, sichern, XPI bauen |
| `config/glances/` | Docker-Compose und Konfiguration für den Server |
| `docs/` | Test-Checklisten, Signierung, Server-Anleitung, optionaler Schritt 1c |

Drei Schichten, klar getrennt:

1. **Profil** – Optik und Einstellungen. Kein JavaScript.
2. **Erweiterung** – alles, was Bedienung braucht.
3. **Optional** – `fx-autoconfig` nur für echte Seiten im Panel. Nicht enthalten.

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
├─ newtab/        Startseite mit Kacheln und Widgets
├─ settings/      Einstellungen
├─ content/       Spotify-Steuerung, Gaming-Modus auf Webseiten
└─ icons/
```

**Demo-Modus:** `extension/newtab/newtab.html` lässt sich auch ohne Firefox im Browser
öffnen (`shared/demo.js` füllt Beispieldaten ein). Nur für die Optik, nicht für echte Tests.

**XPI bauen:** `powershell -ExecutionPolicy Bypass -File scripts\build-xpi.ps1`
Die Datei landet in `dist\aegis-0.6.0.xpi`.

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
Der Browserlauf ist Mozilla-Code und wird von Mozilla geladen, nicht im Repo verteilt.
