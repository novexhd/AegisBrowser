# Server: was du machen musst

Ziel: Aegis zeigt CPU, RAM, Speicher, Temperatur, Uptime und Traffic deines
Ubuntu-Servers.

Aegis fragt zwei Quellen in dieser Reihenfolge:

1. **CasaOS selbst** – die Adresse der CasaOS-Oberfläche mit deinem CasaOS-Login.
   Das braucht keinen Docker-Container und keine weitere Einrichtung.
2. **Glances** – läuft es auf Port 61208, nutzt Aegis diese Werte.

Am einfachsten trägst du in den Einstellungen nur `http://SERVER-IP/#/`,
Benutzer und Passwort von CasaOS ein und klickst auf „Verbindung testen“.

## CasaOS direkt (ohne Glances)

Aegis meldet sich an `POST /v1/users/login` an und liest danach
`GET /v1/sys/utilization`. Darin steht CPU mit Temperatur, Arbeitsspeicher,
Netzwerkkarten und der Speicher unter `sys_disk`. Der Token wird sechs Stunden
im Profil gehalten und nur für diese Adresse verwendet.

Wer die API selbst prüfen will:

```bash
curl -s -X POST -H "Content-Type: application/json" \
  -d '{"username":"DEINUSER","password":"DEINPASSWORT"}' \
  http://SERVER-IP/v1/users/login
# Antwort: data.token.access_token

curl -s -H "Authorization: DEINTOKEN" http://SERVER-IP/v1/sys/utilization
```

Der Header ist das nackte Token, **ohne** `Bearer`. Ältere CasaOS-Versionen
haben keinen `/v1/sys/disk`; der Speicher kommt dann aus `sys_disk` in der
Nutzungsantwort. Fehlt beides, lässt Aegis die Speicherzeile weg.

## Glances (genauer)

Quelle ist Glances 4.5.9 in Docker auf CasaOS.

**Wichtig:** Glances 5.0.0 ist seit Dezember 2026 da, hat aber eine neue API
(`/api/5`) und ein neues Datenmodell. Aegis nutzt bewusst **4.5.9** und `/api/4`.

---

## 1. Ordner auf dem Server anlegen

```
/opt/aegis-glances/
├─ docker-compose.yml      (aus config/glances/)
└─ glances.conf            (aus glances.conf.example kopieren)
```

## 2. Passwort-Hash erzeugen

Auf dem Server:

```bash
docker run --rm -it nicolargo/glances:4.5.9-full --set-password
```

Falls das im Container nicht geht:

```bash
python3 -m pip install --user "glances[web]"
glances --set-password
```

Du bekommst eine Zeile wie `pbkdf2_sha256$...`. Benutzer ist standardmäßig `glances`.

## 3. glances.conf eintragen

In `glances.conf`:

```ini
[outputs]
username=glances
password=pbkdf2_sha256$...
cors_origins=
```

`cors_origins` bleibt leer. Aegis liest die Werte im Hintergrund der Erweiterung;
dort gilt CORS nicht. Nur wenn du später eine normale Webseite als Quelle baust,
trägst du dort deren Adresse ein.

## 4. Starten

```bash
cd /opt/aegis-glances
docker compose up -d
docker logs -f glances
```

## 5. Prüfen

```bash
curl -u glances:DEINPASSWORT http://127.0.0.1:61208/api/4/version
# -> "4.5.9"

curl -u glances:DEINPASSWORT http://127.0.0.1:61208/api/4/cpu
curl -u glances:DEINPASSWORT http://127.0.0.1:61208/api/4/sensors
```

Leere Sensor-Liste? Dann fehlen Rechte oder lm-sensors. Temperatur ist optional,
das Widget zeigt dann `–`.

## 6. Erreichbarkeit

- Im Heimnetz: `http://SERVER-IP:61208`
- Über Tailscale: `http://TAILSCALE-IP:61208` oder der MagicDNS-Name
- **Keine Portfreigabe im Router.** Kein Zugriff aus dem Internet.
- Firewall: Port 61208 nur für das Heimnetz und `tailscale0` öffnen.

## 7. In Aegis eintragen

Aegis → Einstellungen → Server:

| Feld | Wert |
|---|---|
| Adresse | `http://192.168.1.10:61208` (ohne `/api`) |
| Benutzer | `glances` |
| Passwort | dein Passwort |
| Aktualisierung | 10 Sekunden |

Dann „Verbindung testen“. Es muss „Glances 4.5.9“ erscheinen.

## 8. Was das Widget zeigt

| Wert | Quelle | Hinweis |
|---|---|---|
| CPU | `/api/4/cpu` → `total` | Host-Werte durch `pid: host` |
| RAM | `/api/4/mem` | Prozent und GB |
| Speicher | `/api/4/fs` | bevorzugt `/host`, dann `/` |
| Temperatur | `/api/4/sensors` | erster CPU-Sensor, sonst `–` |
| Uptime | `/api/4/uptime` | Text von Glances |
| Traffic | `/api/4/network` | Hauptschnittstelle, Byte pro Sekunde |
| Offline | Fehler oder Zeitüberschreitung | letzte Werte bleiben grau stehen |

## 9. Wenn etwas nicht stimmt

| Problem | Ursache | Lösung |
|---|---|---|
| HTTP 401 | Passwort oder Hash falsch | Hash neu erzeugen, `glances.conf` prüfen |
| HTTP 403 | CORS oder Proxy | `cors_origins` leer lassen, Proxy prüfen |
| „Zeitüberschreitung“ | Firewall oder falscher Port | `curl` auf dem Server testen |
| RAM zeigt Container-Werte | `pid: host` fehlt | Compose-Datei prüfen |
| Speicher zeigt Container-Werte | `/:/host` fehlt | Volume prüfen |
| Keine Temperatur | kein `/sys`-Zugriff | lm-sensors installieren, Container neu starten |

## 10. Sicherheit

- Benutzer und Passwort sind Pflicht, sobald der Port nicht nur auf `127.0.0.1` lauscht.
- Glances liefert Prozesslisten. Behandle die API wie einen Admin-Zugang.
- Für unterwegs: Tailscale, nicht Portfreigabe.
- Glances 4.5.9 enthält die Sicherheitskorrekturen von November 2026.
