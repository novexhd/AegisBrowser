# Test-Checkliste Server

Diese Liste prüft Glances auf CasaOS. Sie gehört zu `docs/SERVER.md`.

## Installation

- [ ] Ordner `/opt/aegis-glances` existiert.
- [ ] `glances.conf` liegt daneben und enthält `username` und `password`.
- [ ] `docker compose up -d` startet ohne Fehler.
- [ ] `docker logs glances` zeigt keine Warnung zu Konfiguration oder Rechten.

## API

- [ ] `curl -u glances:PASS http://127.0.0.1:61208/api/4/version` → `"4.5.9"`
- [ ] Ohne Passwort: `curl http://127.0.0.1:61208/api/4/version` → `401`
- [ ] `/api/4/cpu` liefert `total`, `cpucore`.
- [ ] `/api/4/mem` liefert `percent`, `used`, `total`.
- [ ] `/api/4/fs` enthält einen Eintrag mit `mnt_point: "/host"`.
- [ ] `/api/4/sensors` enthält mindestens einen Wert mit `unit: "C"` (optional).
- [ ] `/api/4/uptime` liefert einen Text.
- [ ] `/api/4/network` enthält `bytes_recv_rate_per_sec` und `bytes_sent_rate_per_sec`.

## Host-Werte

- [ ] CPU in Glances passt zu `htop` auf dem Host (nicht zum Container).
- [ ] RAM in Glances passt zu `free -h` auf dem Host.
- [ ] Speicher in Glances zeigt die Host-Platte (Mount `/host`), nicht das Container-Image.
- [ ] Uptime passt zu `uptime` auf dem Host.

## Netzwerk und Zugriff

- [ ] Vom Windows-PC: `curl -u glances:PASS http://SERVER-IP:61208/api/4/version` → `"4.5.9"`
- [ ] Über Tailscale: derselbe Aufruf mit Tailscale-Adresse funktioniert.
- [ ] Aus dem Internet (Mobilfunk, ohne VPN): **kein** Zugriff.
- [ ] Port 61208 ist im Router **nicht** freigegeben.
- [ ] Firewall erlaubt 61208 nur im Heimnetz und auf `tailscale0`.

## Sicherheit

- [ ] `glances.conf` ist nur für den nötigen Benutzer lesbar (`chmod 600`).
- [ ] `glances.conf` liegt **nicht** im Git-Repository.
- [ ] Das Passwort ist nicht dasselbe wie für SSH oder CasaOS.
- [ ] `cors_origins` ist leer.
- [ ] Docker-Socket ist nur lesend eingebunden (`:ro`).

## Aegis

- [ ] Einstellungen → Server → „Verbindung testen“ → „Glances 4.5.9“.
- [ ] Widget zeigt Werte innerhalb von 10 Sekunden.
- [ ] `docker compose stop` → Widget „Offline“ in höchstens 15 Sekunden.
- [ ] `docker compose start` → Widget wieder „online“.
- [ ] Nach einem Aegis-Neustart erscheinen sofort die letzten Werte, dann frische.
- [ ] Adresse mit `https://` und selbstsigniertem Zertifikat: erwartet Fehler.
  Hinweis: Firefox lehnt unbekannte Zertifikate ab. Dann HTTP im Heimnetz nutzen
  oder ein Zertifikat über Tailscale bereitstellen.
