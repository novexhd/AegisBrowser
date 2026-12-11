# Signatur (optional)

**Standard bei Aegis 0.3.0:** Der Installer richtet einen eigenen Browserlauf ein
(Firefox Developer Edition). Darin läuft die Erweiterung dauerhaft, ohne Signatur.
Du musst nichts weiter tun.

Eine Signatur brauchst du nur, wenn Aegis mit dem **installierten Firefox Release**
laufen soll, ohne eigenen Browserlauf.

---

## Weg 1: Eigenen Aegis-Browserlauf nutzen (Standard)

1. `Install.bat` ausführen.
2. Die Frage nach dem Browserlauf mit **J** beantworten.
3. Aegis startet. Die Erweiterung ist dauerhaft aktiv.

Der Browserlauf liegt unter `%LOCALAPPDATA%\Aegis\browser`. Der Installer setzt
`xpinstall.signatures.required` nur im Aegis-Profil auf `false`. Dein normales
Firefox-Profil und die Firefox-Programmdateien bleiben unverändert.

Der Browserlauf wird von Mozilla geladen und ist nicht Teil des Repos.

---

## Weg 2: Signatur über addons.mozilla.org (unlisted)

„Unlisted“ heißt: Mozilla prüft und signiert die Datei, aber die Erweiterung erscheint
nicht im öffentlichen Add-on-Katalog. Das ist kostenlos und einmal pro Version nötig.

1. Auf [addons.mozilla.org](https://addons.mozilla.org/developers/) mit einem
   Firefox-Konto anmelden.
2. **Submit a New Add-on** wählen.
3. Bei der Verteilung **On your own site** (unlisted) wählen.
4. Die Datei `dist\aegis-0.3.0.xpi` hochladen.
5. Mozilla prüft die Datei automatisch und signiert sie.
6. Die signierte XPI herunterladen.
7. Sie als `dist\aegis-0.3.0-signed.xpi` speichern.
8. `Install.bat` erneut ausführen.

Der Installer erkennt die Signatur an `META-INF` in der XPI und kopiert sie
automatisch in das Aegis-Profil. Beim Start lädt Firefox sie dann dauerhaft.

**Wichtig:** Wenn bereits ein Aegis-Browserlauf existiert, nutzt der Installer weiter
diesen Lauf. Für das installierte Firefox Release den Ordner
`%LOCALAPPDATA%\Aegis\browser` löschen und `Install.bat` erneut ausführen.
Der Installer nimmt dann Firefox Release und die signierte XPI.

**Bei Updates:** Neue Version hochladen, signierte XPI wieder in `dist` legen und
`Install.bat` erneut ausführen. Das Aegis-Profil bleibt erhalten.

---

## Weg 3: Firefox Developer Edition oder ESR ohne Aegis-Browserlauf

Diese Versionen erlauben unsignierte Erweiterungen dauerhaft:

1. Firefox Developer Edition oder ESR installieren.
2. `Install.bat` ausführen. Der Installer erkennt die Version.
3. Er setzt `xpinstall.signatures.required` im Aegis-Profil auf `false`
   und kopiert die XPI hinein.

Das normale Firefox bleibt parallel nutzbar. Der Aegis-Datenschutz und die Oberfläche
funktionieren in allen Versionen gleich.

---

## Ohne Signatur mit Firefox Release testen (nur eine Sitzung)

Nur als Notlösung, wenn kein Browserlauf und keine signierte XPI vorliegt:

1. `Install.bat` mit `-NoRuntime` starten.
2. Der Installer öffnet `about:debugging` und den Ordner mit der XPI.
3. In Firefox: **Dieser Firefox** → **Temporäre Erweiterung laden** → XPI wählen.

Die Erweiterung läuft dann bis zum nächsten Neustart. Das Profil, die Oberfläche
und die Verknüpfung bleiben erhalten. Nach einem Neustart die XPI erneut laden.

---

## Warum keine automatische Signatur im Installer?

Die Signatur kommt von Mozilla. Dafür ist ein Mozilla-Konto nötig.
Ein Installer darf keine fremden Kontodaten verwenden oder speichern.
Deshalb ist die Signatur ein einmaliger Schritt im Browser – oder du nutzt
den Aegis-Browserlauf, bei dem sie nicht nötig ist.
