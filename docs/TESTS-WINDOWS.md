# Test-Checkliste Windows

Diese Liste ist für dich. Die Installations- und Deinstallationsskripte wurden auf Windows
mit dem Aegis-Browserlauf (Firefox Developer Edition 163) geprüft. Alles andere ist für deinen Test.
Hake ab, was funktioniert. Notiere bei Fehlern die Version und was du gesehen hast.

**Vorbereitung**

- [ ] Der komplette Ordner liegt auf dem PC.
- [ ] `Install.bat` ausgeführt, Verknüpfungen „Aegis“ auf Desktop und im Startmenü vorhanden.
- [ ] Browserlauf liegt unter `%LOCALAPPDATA%\Aegis\browser`.
- [ ] Erweiterung ist dauerhaft geladen, ohne `about:debugging`.
- [ ] Dein normales Firefox-Profil ist unverändert (Start über das alte Symbol prüft das).

---

## 1. Start und Profil

- [ ] Aegis startet über die Verknüpfung.
  *Erwartet:* Aegis startet, kein Profil-Dialog, kein Einrichtungs-Assistent,
  dein normales Firefox bleibt zu.
- [ ] `about:support` zeigt als Profilordner `...\Aegis\profile` und als
  Programmordner `...\Aegis\browser`.
- [ ] `about:config` → `aegis.sidebar.overlay` ist `true`.
- [ ] Taskleiste: Startmenü → `Aegis` rechtsklicken → „An Taskleiste anheften“.
  *Erwartet:* Schild-Icon, nicht das Firefox-Logo. Danach startet die angeheftete
  Verknüpfung wieder das Aegis-Profil (`about:support` prüfen).
- [ ] Autostart: Task-Manager → Start-Apps zeigt „Aegis“. Ausschalten, neu anmelden:
  Aegis startet nicht. Wieder einschalten, neu anmelden: Aegis startet.
- [ ] Zwei Fenster gleichzeitig (Aegis und dein normales Firefox) stören sich nicht.

## 2. Oberfläche

- [ ] Leisten sind dunkel, Tabs haben runde Ecken, Adressleiste ist eine helle Pille.
- [ ] Der Inhalt hat runde Ecken.
- [ ] `about:config` → `aegis.sidebar.overlay` auf `false` → Neustart.
  *Erwartet:* Die Seitenleiste ist wieder normal angedockt, nichts ist kaputt.
  Danach wieder auf `true`.

## 3. Seitenleiste

- [ ] Werkzeugleisten-Knopf öffnet die Leiste.
- [ ] Die Leiste **schwebt über der Seite**, links, mit Glas-Effekt und Schatten.
  *Wenn nicht:* `aegis.sidebar.overlay` prüfen, Seitenleiste einmal schließen und öffnen.
- [ ] Dienste-Kacheln sind sichtbar: ChatGPT, Claude, Gmail, WhatsApp, Spotify, TikTok,
  Instagram, CasaOS.
- [ ] Klick auf ChatGPT öffnet einen Tab. Die Leiste bleibt offen.
- [ ] „+ Seite“ legt eine eigene Seite an (z. B. Reddit). Sie erscheint sofort.
- [ ] Nach Neustart ist die eigene Seite noch da.
- [ ] Schließen-Knopf schließt die Leiste.

## 4. Spotify (wichtigster Test)

- [ ] Spotify-Kachel anklicken → Spotify-Tab öffnet sich und wird **versteckt**.
  *Erwartet:* Ein Hinweis von Firefox beim ersten Verstecken. Der Tab ist aus der Leiste weg.
- [ ] Im Seitenleisten-Widget: Cover, Titel und Künstler erscheinen.
  *Wenn leer:* Spotify-Seite einmal anzeigen, ein Lied starten, Leiste neu öffnen.
- [ ] Play/Pause im Widget funktioniert.
- [ ] Vor/Zurück funktioniert.
- [ ] Seitenleiste schließen → **Musik läuft weiter**.
- [ ] Firefox neu starten → Aegis öffnet die Startseite. Den Spotify-Tab bei Bedarf
  über die Kachel wieder öffnen.
  *Erwartet:* Die Musik startet nicht von selbst. Erst Play im Widget drückt weiter.
  *Hinweis:* Der versteckte Tab bleibt nur während einer Sitzung versteckt.
- [ ] Einstellungen → „Spotify-Tab anzeigen“ zeigt den Tab wieder.
- [ ] Auf dem iPhone in Firefox Sync: der Spotify-Tab erscheint in der Tab-Liste.
  *Das ist erwartet und in Version 0.2 nicht abstellbar.*

## 5. Neuer Tab

- [ ] Aegis startet direkt auf der Aegis-Startseite, nicht auf einer leeren Seite.
- [ ] Neuer Tab zeigt die Aegis-Startseite, nicht die Firefox-Startseite.
  *Erwartet:* ruhiges Hintergrundbild, große Uhr, Glas-Suche, einheitliche Kacheln,
  Spotify- und Server-Karte. Keine Willkommensseite, keine Werbe-Kacheln.
- [ ] Uhr und Datum stimmen, Begrüßung passt zur Tageszeit.
- [ ] Suche öffnet DuckDuckGo mit dem Suchbegriff.
- [ ] Schnellstart-Pillen öffnen WhatsApp, Gmail, TikTok, Instagram.
- [ ] Kachel ziehen und ablegen ändert die Reihenfolge.
- [ ] Firefox neu starten → Reihenfolge ist gleich.
- [ ] Hintergrund: Bild wählen → Bild erscheint, bleibt nach Neustart.
- [ ] Hintergrund: Video wählen → Video läuft stumm.
- [ ] Anderen Tab öffnen und zurückkommen → Video lief weiter, kein Ton doppelt.
- [ ] „Standard“ setzt das Aegis-Hintergrundbild zurück.
- [ ] Der Regler „Abdunkeln“ verändert das Bild sofort.

## 6. Server-Widget

Voraussetzung: `docs/SERVER.md` ist erledigt.

- [ ] Einstellungen → Adresse, Benutzer, Passwort → „Verbindung testen“ zeigt „Glances 4.5.9“.
- [ ] Neuer Tab: CPU, RAM, Speicher, Temperatur, Uptime, Traffic erscheinen.
- [ ] Werte passen zu `htop` bzw. `glances` auf dem Server (Toleranz 1–2 Sekunden).
- [ ] Container stoppen (`docker compose stop`) → Widget zeigt **Offline**, letzte Werte grau.
- [ ] Container starten → Widget wird wieder grün, ohne Neuladen.
- [ ] Falsches Passwort → „offline“ und ein Hinweis, kein Absturz.

## 7. Gaming-Modus

- [ ] Drei Tabs mit Videos öffnen (z. B. YouTube), einen anderen Tab aktiv machen.
- [ ] „Gaming-Modus“ einschalten.
  *Erwartet:* Meldung mit Anzahl entladener Tabs. Videos sind pausiert.
- [ ] Spotify läuft weiter.
- [ ] Der aktive Tab bleibt geladen.
- [ ] Ausschalten → Seiten laufen wieder normal (neu laden, wenn nötig).

## 8. Sicherung

- [ ] Einstellungen → „Backup erstellen“ → JSON-Datei wird gespeichert.
- [ ] Datei öffnen: `aegis: "backup"`, Einstellungen, Add-on-Liste.
- [ ] Suche in der Datei nach `pass`, `password`, `token`, `cookie`.
  *Erwartet:* keine Treffer außer dem Feldnamen `pass` wurde entfernt.
- [ ] Testweise eine Kachel verschieben → „Backup einspielen“ → alte Reihenfolge ist zurück.
- [ ] Server-Passwort ist nach dem Einspielen noch gesetzt.

## 9. DRM und Dienste

- [ ] Netflix: Film startet (DRM aktiv).
- [ ] Spotify-Webplayer: Musik spielt.
- [ ] WhatsApp Web: QR-Code erscheint, Anmeldung bleibt nach Neustart.
- [ ] Gmail: Anmeldung funktioniert.
- [ ] uBlock Origin blockt Werbung.
- [ ] Bitwarden entsperrt.
- [ ] Surfshark verbindet.

## 10. Datenschutz und Sync

- [ ] `about:telemetry` zeigt keine neuen Berichte.
- [ ] Einstellungen → Datenschutz: „Verbesserte Tracking-Verfolgung“ ist streng.
- [ ] Firefox Sync ist angemeldet, „Offene Tabs“ ist aktiv.
- [ ] Arbeitsbereiche: noch nicht vorhanden (Etappe 4). Tab-Gruppen funktionieren nativ.

---

## 11. Installation, Update, Entfernen

- [ ] `Install.bat` findet Firefox und zeigt den Aegis-Browserlauf.
- [ ] Profil liegt unter `%LOCALAPPDATA%\Aegis\profile`, Lauf unter `...\Aegis\browser`.
- [ ] `Install.bat` erneut ausführen: Version bleibt, Profil und Layout bleiben.
  *Erwartet:* Vorher entsteht ein ZIP in `%USERPROFILE%\Aegis-Backups`.
- [ ] Firewall oder Virenscanner meldet nichts Unerwartetes.
- [ ] `Uninstall.bat`: Profil, Browserlauf, Desktop-, Startmenü- und Autostart-Verknüpfung sind weg.
- [ ] Normales Firefox startet danach normal.
- [ ] `Install.bat` nach dem Entfernen installiert wieder sauber.
- [ ] Nach einem Update steht in `%LOCALAPPDATA%\Aegis\install.json` die neue Version.

---

## Wenn etwas bricht

| Symptom | Erster Versuch |
|---|---|
| Oberfläche kaputt, nichts lesbar | `chrome\userChrome.css` umbenennen, Firefox neu starten |
| Seitenleiste verdeckt die Seite dauerhaft | `aegis.sidebar.overlay` = `false` |
| Erweiterung nach Neustart weg | Browserlauf prüfen (`%LOCALAPPDATA%\Aegis\browser`), `Install.bat` erneut |
| Spotify-Steuerung ohne Wirkung | Spotify-Tab anzeigen, Seite neu laden, dann testen |
| Widget dauerhaft offline | `curl -u user:pass http://server:61208/api/4/version` |

Notiere zu jedem Fehler: Firefox-Version, Schritt, erwartetes und tatsächliches Verhalten.
