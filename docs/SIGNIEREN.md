# Erweiterung signieren

Firefox Release 162 lädt **nur signierte Erweiterungen** dauerhaft.
Das ist eine Regel von Mozilla, kein Fehler in Aegis. Firefox Developer Edition,
Nightly und ESR dürfen unsignierte Erweiterungen laden, wenn man die Prüfung abschaltet.
Der Installer erkennt diese Versionen und macht das automatisch.

Für normales Firefox braucht die Erweiterung eine Signatur. Das ist kostenlos und
einmal pro Version nötig.

---

## Weg 1: Signatur über addons.mozilla.org (unlisted)

„Unlisted“ heißt: Mozilla prüft und signiert die Datei, aber die Erweiterung erscheint
nicht im öffentlichen Add-on-Katalog.

1. Auf [addons.mozilla.org](https://addons.mozilla.org/developers/) mit einem
   Firefox-Konto anmelden. Ein Konto ist kostenlos.
2. **Submit a New Add-on** wählen.
3. Bei der Verteilung **On your own site** (unlisted) wählen.
4. Die Datei `dist\aegis-0.1.0.xpi` hochladen.
5. Mozilla prüft die Datei automatisch und signiert sie.
6. Die signierte XPI herunterladen.
7. Sie als `dist\aegis-0.1.0-signed.xpi` speichern.
8. `Install.bat` erneut ausführen.

Der Installer erkennt die Signatur an `META-INF` in der XPI und kopiert sie
automatisch in das Aegis-Profil. Beim Start lädt Firefox sie dann dauerhaft.

**Bei Updates:** Neue Version hochladen, signierte XPI wieder in `dist` legen und
`Install.bat` erneut ausführen. Das Aegis-Profil bleibt erhalten.

---

## Weg 2: Firefox Developer Edition oder ESR

Diese Versionen erlauben unsignierte Erweiterungen dauerhaft:

1. Firefox Developer Edition oder ESR installieren.
2. `Install.bat` ausführen. Der Installer erkennt die Version.
3. Er setzt `xpinstall.signatures.required` im Aegis-Profil auf `false`
   und kopiert die XPI hinein.

Das normale Firefox bleibt parallel nutzbar. Der Aegis-Datenschutz und die Oberfläche
funktionieren in allen Versionen gleich.

---

## Ohne Signatur testen (nur eine Sitzung)

`Install.bat` öffnet bei einer unsignierten XPI automatisch `about:debugging`.
Dort:

1. **Dieser Firefox** wählen.
2. **Temporäre Erweiterung laden** klicken.
3. Die XPI im markierten Ordner wählen. Der Installer legt sie unter
   `%LOCALAPPDATA%\Aegis\aegis-0.1.0.xpi` ab und öffnet den Ordner.

Die Erweiterung läuft dann bis zum nächsten Neustart von Firefox.
Das Profil, die Oberfläche und die Verknüpfung bleiben erhalten.
Nach einem Neustart `Install.bat` erneut ausführen und die XPI wieder laden.

---

## Warum keine automatische Signatur im Installer?

Die Signatur kommt von Mozilla. Dafür ist ein Mozilla-Konto nötig.
Ein Installer darf keine fremden Kontodaten verwenden oder speichern.
Deshalb ist die Signatur ein einmaliger Schritt im Browser.
