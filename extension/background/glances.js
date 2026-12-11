/* Aegis – Server-Werte lesen.
   Zwei Wege, beide im Hintergrund. Mit Host-Rechten umgeht Firefox CORS:

   1. Glances (API 4 oder 3), oft Port 61208.
   2. CasaOS selbst (/v1/sys/utilization). Das ist der Fall, wenn nur die
      CasaOS-Adresse und das CasaOS-Login eingetragen sind.

   Aegis probiert beide Wege und merkt sich den, der funktioniert. */

var AegisGlances = (() => {
  const CACHE_KEY = "glancesCache";
  const BASE_KEY = "glancesBase";
  const AUTH_KEY = "casaosAuth";
  const NET_KEY = "netSample";
  const TIMEOUT_MS = 8000;
  const VERSIONS = ["4", "3"];

  /* Benutzername und Passwort als HTTP-Basic-Header, auch mit Umlauten. */
  function basicAuth(user, pass) {
    const bytes = new TextEncoder().encode(user + ":" + (pass || ""));
    let bin = "";
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return "Basic " + btoa(bin);
  }

  /* "casaos.local/#/dashboard" -> "http://casaos.local" */
  function normalize(url) {
    let text = String(url || "").trim();
    if (!text) return "";
    if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(text)) text = "http://" + text;
    try {
      const parsed = new URL(text);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return "";
      const path = parsed.pathname && parsed.pathname !== "/" ? parsed.pathname.replace(/\/+$/, "") : "";
      return parsed.origin + path;
    } catch (e) {
      return "";
    }
  }

  /* Alle Adressen, die Aegis probiert. */
  function candidates(url) {
    const base = normalize(url);
    if (!base) return [];
    const list = [base];
    try {
      const parsed = new URL(base);
      if (!parsed.port) {
        const host = parsed.hostname;
        list.push(parsed.protocol + "//" + host + ":61208");
        list.push(parsed.protocol + "//" + host + ":61208/glances");
      }
    } catch (e) {
      /* Adresse ist schon geprüft. */
    }
    return list.filter((u, i) => u && list.indexOf(u) === i);
  }

  async function requestJson(url, options) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(url, { ...options, signal: ctrl.signal, cache: "no-store" });
      if (res.status === 401 || res.status === 403) throw new Error("Anmeldung abgelehnt");
      if (!res.ok) throw new Error("HTTP " + res.status);
      const text = await res.text();
      try {
        return JSON.parse(text);
      } catch (e) {
        throw new Error("keine Server-Antwort");
      }
    } finally {
      clearTimeout(timer);
    }
  }

  /* ---------- Glances ---------- */

  function mapGlances(all) {
    const list = (v) => (Array.isArray(v) ? v : []);
    const fsList = list(all.fs);
    const disk =
      fsList.find((f) => f.mnt_point === "/host") ||
      fsList.find((f) => f.mnt_point === "/") ||
      fsList[0] || null;

    const sensors = list(all.sensors);
    const temps = sensors.filter(
      (s) => String(s.unit || "").toUpperCase().indexOf("C") === 0 || /temp/i.test(String(s.type || ""))
    );
    const temp =
      temps.find((t) => /package|cpu|core/i.test(String(t.label || ""))) ||
      temps[0] || null;

    const nets = list(all.network);
    const net =
      nets.slice().sort((a, b) => (b.bytes_all_gauge || 0) - (a.bytes_all_gauge || 0))[0] || null;

    const mem = all.mem || {};
    return {
      host: (all.system && all.system.hostname) || "",
      os: (all.system && (all.system.hr_name || all.system.linux_distro)) || "",
      cpu: typeof all.cpu === "object" ? Number(all.cpu.total) || 0 : Number(all.cpu) || 0,
      mem: {
        percent: Number(mem.percent) || 0,
        used: Number(mem.used) || 0,
        total: Number(mem.total) || 0
      },
      disk: disk
        ? { percent: Number(disk.percent) || 0, used: Number(disk.used) || 0, total: Number(disk.size) || 0, mount: disk.mnt_point || "" }
        : null,
      temp: temp ? { value: Number(temp.value) || 0, label: temp.label || "" } : null,
      uptime: typeof all.uptime === "string" ? all.uptime : "",
      net: net
        ? { rx: Number(net.bytes_recv_rate_per_sec) || 0, tx: Number(net.bytes_sent_rate_per_sec) || 0 }
        : null,
      ts: Date.now()
    };
  }

  async function tryGlances(base, cfg) {
    for (const version of VERSIONS) {
      const headers = { Accept: "application/json" };
      if (cfg.user) headers.Authorization = basicAuth(cfg.user, cfg.pass);
      try {
        const all = await requestJson(base + "/api/" + version + "/all", { headers });
        return { ok: true, data: mapGlances(all), base, provider: "Glances API " + version };
      } catch (err) {
        if (version === VERSIONS[VERSIONS.length - 1]) throw err;
      }
    }
    throw new Error("keine Glances-Antwort");
  }

  /* ---------- CasaOS ---------- */

  async function casaosToken(base, cfg, force) {
    const stored = (await browser.storage.local.get(AUTH_KEY))[AUTH_KEY];
    const fresh = stored && stored.base === base && Date.now() - stored.at < 6 * 3600 * 1000;
    if (fresh && !force) return stored.token;

    const data = await requestJson(base + "/v1/users/login", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ username: cfg.user, password: cfg.pass })
    });

    const token =
      (data && data.data && data.data.token && (data.data.token.access_token || data.data.token)) || null;
    if (!token) throw new Error("CasaOS-Login ohne Token");
    await browser.storage.local.set({ [AUTH_KEY]: { base, token: String(token), at: Date.now() } });
    return String(token);
  }

  /* Datenrate aus zwei Messungen berechnen. */
  async function netRate(counters) {
    if (!counters) return null;
    const now = Date.now();
    const old = (await browser.storage.local.get(NET_KEY))[NET_KEY];
    await browser.storage.local.set({ [NET_KEY]: { ...counters, at: now } });
    if (!old || !old.at) return null;
    const seconds = Math.max(1, (now - old.at) / 1000);
    return {
      rx: Math.max(0, (counters.rx - old.rx) / seconds),
      tx: Math.max(0, (counters.tx - old.tx) / seconds)
    };
  }

  async function tryCasaOS(base, cfg) {
    if (!cfg.user) throw new Error("CasaOS braucht Benutzer und Passwort");
    let token = await casaosToken(base, cfg, false);
    let util;
    try {
      util = await requestJson(base + "/v1/sys/utilization", {
        headers: { Accept: "application/json", Authorization: token }
      });
    } catch (err) {
      token = await casaosToken(base, cfg, true);
      util = await requestJson(base + "/v1/sys/utilization", {
        headers: { Accept: "application/json", Authorization: token }
      });
    }

    const data = util.data || util;
    const cpu = data.cpu || {};
    const mem = data.mem || {};

    /* Speicher steckt je nach Version in disk, storage oder sys_disk. */
    let disk = null;
    for (const value of [data.sys_disk, data.disk, data.storage]) {
      const entry = Array.isArray(value)
        ? value.slice().sort((a, b) => (Number(b.size || b.total) || 0) - (Number(a.size || a.total) || 0))[0]
        : value;
      disk = mapDisk(entry);
      if (disk) break;
    }

    if (!disk) {
      try {
        const raw = await requestJson(base + "/v1/sys/disk", {
          headers: { Accept: "application/json", Authorization: token }
        });
        const list = raw.data || raw;
        disk = mapDisk(Array.isArray(list) ? list[0] : list);
      } catch (e) {
        /* Ältere CasaOS-Versionen haben den Pfad nicht. */
      }
    }

    const counters = Array.isArray(data.net)
      ? data.net.reduce((sum, n) => ({
        rx: sum.rx + (Number(n.bytesRecv) || 0),
        tx: sum.tx + (Number(n.bytesSent) || 0)
      }), { rx: 0, tx: 0 })
      : null;

    return {
      ok: true,
      base,
      provider: "CasaOS",
      data: {
        host: (data.hostname || new URL(base).hostname) + "",
        os: data.os || "CasaOS",
        cpu: Number(cpu.percent) || 0,
        mem: {
          percent: Number(mem.usedPercent) || 0,
          used: Number(mem.used) || 0,
          total: Number(mem.total) || 0
        },
        disk,
        temp: Number(cpu.temperature) > 0 ? { value: Number(cpu.temperature), label: "CPU" } : null,
        uptime: formatUptime(data.uptime),
        net: await netRate(counters),
        ts: Date.now()
      }
    };
  }

  /* Speicherangabe einer CasaOS-Antwort in die Aegis-Form bringen. */
  function mapDisk(d) {
    if (!d) return null;
    const total = Number(d.total || d.size) || 0;
    if (total <= 0) return null;
    const used = Number(d.used) || 0;
    return {
      percent: Number(d.usedPercent) || (used ? Math.round((used / total) * 1000) / 10 : 0),
      used,
      total,
      mount: d.path || d.mount || "/"
    };
  }

  /* ---------- Probe ---------- */

  async function remembered() {
    const raw = await browser.storage.local.get(BASE_KEY);
    return raw[BASE_KEY] || "";
  }

  async function probe(cfg) {
    const tried = [];
    const known = await remembered();
    const list = candidates(cfg.url);
    const ordered = known && list.includes(known) ? [known].concat(list.filter((u) => u !== known)) : list;

    for (const base of ordered) {
      /* Glances zuerst, dann CasaOS. */
      try {
        const res = await tryGlances(base, cfg);
        await browser.storage.local.set({ [BASE_KEY]: base, [CACHE_KEY]: res.data });
        return res;
      } catch (err) {
        tried.push(base + " (Glances): " + reason(err));
      }

      try {
        const res = await tryCasaOS(base, cfg);
        await browser.storage.local.set({ [BASE_KEY]: base, [CACHE_KEY]: res.data });
        return res;
      } catch (err) {
        tried.push(base + " (CasaOS): " + reason(err));
      }
    }

    const hint = tried.length
      ? "Keine Antwort. Geprüft: " + tried.join(" · ")
      : "Bitte eine Adresse eintragen.";
    return { ok: false, error: hint, tried };
  }

  /* Sekunden in "12 T 4 h" umrechnen, Text unverändert lassen. */
  function formatUptime(value) {
    if (typeof value === "string") return value;
    const sec = Number(value);
    if (!sec || sec < 0) return "";
    const days = Math.floor(sec / 86400);
    const hours = Math.floor((sec % 86400) / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    if (days > 0) return days + " T " + hours + " h";
    if (hours > 0) return hours + " h " + mins + " min";
    return mins + " min";
  }

  function reason(err) {
    if (!err) return "unbekannt";
    if (err.name === "AbortError") return "Zeitüberschreitung";
    return String(err.message || err);
  }

  async function readCache() {
    const raw = await browser.storage.local.get(CACHE_KEY);
    return raw[CACHE_KEY] || null;
  }

  async function fetchAll(force) {
    const cfg = (await AegisStore.get()).server;
    if (!normalize(cfg.url)) return { ok: false, error: "Keine Server-Adresse", data: null };

    if (!force) {
      const cached = await readCache();
      if (cached && Date.now() - cached.ts < 4000) return { ok: true, data: cached, cached: true };
    }

    const res = await probe(cfg);
    if (res.ok) return res;

    const cached = await readCache();
    return { ok: false, error: res.error, data: cached, cached: !!cached };
  }

  async function test(cfg) {
    if (!normalize(cfg.url)) return { ok: false, error: "Bitte eine Adresse eintragen." };
    const res = await probe(cfg);
    if (!res.ok) return res;
    return {
      ok: true,
      base: res.base,
      provider: res.provider,
      host: res.data.host,
      cpu: res.data.cpu,
      mem: res.data.mem.percent
    };
  }

  return { fetchAll, test, baseUrl: normalize, candidates };
})();
