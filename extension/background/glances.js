/* Aegis – Server-Werte von Glances lesen (API-Version 4, Glances 4.5.x).
   Der Abruf läuft im Hintergrund. Mit Host-Rechten umgeht Firefox CORS. */

var AegisGlances = (() => {
  const CACHE_KEY = "glancesCache";
  const API = "/api/4";
  const TIMEOUT_MS = 6000;

  /* Benutzername und Passwort als HTTP-Basic-Header, auch mit Umlauten. */
  function basicAuth(user, pass) {
    const bytes = new TextEncoder().encode(user + ":" + (pass || ""));
    let bin = "";
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return "Basic " + btoa(bin);
  }

  function baseUrl(url) {
    const safe = AegisUtil.safeUrl(url);
    return safe ? safe.replace(/\/+$/, "") : "";
  }

  async function request(url, cfg) {
    const headers = { Accept: "application/json" };
    if (cfg.user) headers.Authorization = basicAuth(cfg.user, cfg.pass);

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(url, { headers, signal: ctrl.signal, cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }

  /* Rohdaten von /all in eine kleine, feste Form bringen. */
  function mapAll(all) {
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

    /* Hauptschnittstelle: die mit dem größten Zähler. */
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

  async function readCache() {
    const raw = await browser.storage.local.get(CACHE_KEY);
    return raw[CACHE_KEY] || null;
  }

  async function fetchAll(force) {
    const cfg = (await AegisStore.get()).server;
    const base = baseUrl(cfg.url);
    if (!base) return { ok: false, error: "Keine Server-Adresse", data: null };

    if (!force) {
      const cached = await readCache();
      if (cached && Date.now() - cached.ts < 5000) return { ok: true, data: cached, cached: true };
    }

    try {
      const all = await request(base + API + "/all", cfg);
      const data = mapAll(all);
      await browser.storage.local.set({ [CACHE_KEY]: data });
      return { ok: true, data };
    } catch (err) {
      const cached = await readCache();
      const reason = err && err.name === "AbortError" ? "Zeitüberschreitung" : String(err.message || err);
      return { ok: false, error: reason, data: cached, cached: !!cached };
    }
  }

  async function test(cfg) {
    const base = baseUrl(cfg.url);
    if (!base) return { ok: false, error: "Bitte eine Adresse eintragen." };
    try {
      const version = await request(base + API + "/version", cfg);
      return { ok: true, version: String(version) };
    } catch (err) {
      const reason = err && err.name === "AbortError" ? "Zeitüberschreitung" : String(err.message || err);
      return { ok: false, error: reason };
    }
  }

  return { fetchAll, test, baseUrl };
})();
