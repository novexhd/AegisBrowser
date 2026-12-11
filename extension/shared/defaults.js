/* Aegis – Standardwerte und kleine Helfer.
   Diese Datei wird vom Hintergrund und von allen Seiten geladen. */

var AEGIS_VERSION = "0.4.0";

/* Alle Einstellungen liegen in einem Objekt im lokalen Speicher. */
var AEGIS_DEFAULT = {
  schema: 2,
  apps: [
    { id: "chatgpt",   name: "ChatGPT",   url: "https://chatgpt.com/",      color: "#10a37f", letter: "C", icon: "../assets/apps/chatgpt.png" },
    { id: "claude",    name: "Claude",    url: "https://claude.ai/",         color: "#d97757", letter: "C", icon: "../assets/apps/anthropic.svg" },
    { id: "gmail",     name: "Gmail",     url: "https://mail.google.com/",   color: "#ea4335", letter: "G", icon: "../assets/apps/gmail.svg" },
    { id: "whatsapp",  name: "WhatsApp",  url: "https://web.whatsapp.com/",  color: "#25d366", letter: "W", icon: "../assets/apps/whatsapp.svg" },
    { id: "spotify",   name: "Spotify",   url: "https://open.spotify.com/",  color: "#1db954", letter: "S", icon: "../assets/apps/spotify.svg" },
    { id: "tiktok",    name: "TikTok",    url: "https://www.tiktok.com/",    color: "#ff2d55", letter: "T", icon: "../assets/apps/tiktok.svg" },
    { id: "instagram", name: "Instagram", url: "https://www.instagram.com/", color: "#e1306c", letter: "I", icon: "../assets/apps/instagram.svg" },
    { id: "casaos",    name: "CasaOS",    url: "http://casaos.local/",       color: "#67e8f9", letter: "C", icon: "../assets/apps/casaos.png" }
  ],
  quickstart: ["whatsapp", "gmail", "tiktok", "instagram"],
  tiles: [
    { app: "chatgpt" },
    { app: "claude" },
    { app: "gmail" },
    { app: "whatsapp" },
    { app: "spotify" },
    { app: "tiktok" },
    { app: "instagram" },
    { app: "casaos" }
  ],
  background: { type: "image", image: "../assets/wallpaper.jpg", video: "", dim: 34 },
  server: { url: "", user: "", pass: "", intervalSec: 10 },
  media: { hideSpotify: true },
  gaming: { active: false },
  appearance: { glass: true }
};

var AegisUtil = {
  /* Kopie eines Objekts, damit Standardwerte nicht verändert werden. */
  clone(value) {
    return structuredClone(value);
  },

  /* Einstellungen zusammenführen: Objekte tief, Listen komplett ersetzen. */
  merge(base, patch) {
    if (!patch || typeof patch !== "object" || Array.isArray(patch)) {
      return patch === undefined ? base : patch;
    }
    const out = Array.isArray(base) ? [] : { ...base };
    for (const key of Object.keys(patch)) {
      const oldValue = base ? base[key] : undefined;
      const newValue = patch[key];
      const bothObjects =
        oldValue && newValue &&
        typeof oldValue === "object" && typeof newValue === "object" &&
        !Array.isArray(oldValue) && !Array.isArray(newValue);
      out[key] = bothObjects ? AegisUtil.merge(oldValue, newValue) : newValue;
    }
    return out;
  },

  /* Gespeicherte Einstellungen prüfen und reparieren.
     Alte oder kaputte Daten dürfen die Startseite nie leer machen. */
  normalize(stored) {
    const base = AegisUtil.clone(AEGIS_DEFAULT);
    const data = stored && typeof stored === "object" && !Array.isArray(stored) ? stored : {};
    const merged = AegisUtil.merge(base, data);

    /* Altes Schema: Layout und Dienste neu aufbauen. Server-Zugang bleibt. */
    if (Number(merged.schema) !== AEGIS_DEFAULT.schema) {
      merged.apps = base.apps;
      merged.tiles = base.tiles;
      merged.quickstart = base.quickstart;
      merged.background = base.background;
      merged.gaming = base.gaming;
      merged.media = base.media;
      merged.appearance = base.appearance;
    }
    merged.schema = AEGIS_DEFAULT.schema;

    /* Dienste: nur Einträge mit id und http(s)-Adresse. */
    if (!Array.isArray(merged.apps)) merged.apps = base.apps;
    merged.apps = merged.apps.filter(
      (a) => a && typeof a.id === "string" && typeof a.url === "string" && /^https?:\/\//i.test(a.url)
    );
    if (merged.apps.length === 0) merged.apps = base.apps;

    /* Bekannte Dienste bekommen ihr echtes Symbol, auch nach einem Update. */
    merged.apps = merged.apps.map((app) => {
      const known = base.apps.find((b) => b.id === app.id);
      if (!known) return app;
      return { ...app, icon: app.icon || known.icon, mono: app.mono === undefined ? !!known.mono : app.mono };
    });

    /* Kacheln: nur bekannte Dienste, alle gleich groß. */
    if (!Array.isArray(merged.tiles)) merged.tiles = base.tiles;
    merged.tiles = merged.tiles
      .filter((t) => t && typeof t.app === "string")
      .map((t) => ({ app: t.app }))
      .filter((t) => merged.apps.some((a) => a.id === t.app));
    if (merged.tiles.length === 0) merged.tiles = base.tiles;

    /* Schnellstart: nur bekannte Dienste. */
    if (!Array.isArray(merged.quickstart)) merged.quickstart = base.quickstart;
    merged.quickstart = merged.quickstart.filter((id) => merged.apps.some((a) => a.id === id));

    /* Hintergrund und Server immer als Objekt. */
    if (!merged.background || typeof merged.background !== "object") merged.background = base.background;
    if (!["image", "video", "gradient"].includes(merged.background.type)) merged.background.type = "image";
    if (!Number.isFinite(Number(merged.background.dim))) merged.background.dim = base.background.dim;

    if (!merged.server || typeof merged.server !== "object") merged.server = base.server;
    if (!merged.media || typeof merged.media !== "object") merged.media = base.media;
    if (!merged.gaming || typeof merged.gaming !== "object") merged.gaming = base.gaming;

    return merged;
  },

  /* 1536 -> "1,5 GB" */
  bytes(n) {
    if (!Number.isFinite(n)) return "–";
    const units = ["B", "KB", "MB", "GB", "TB"];
    let i = 0;
    let v = n;
    while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
    return v.toFixed(v >= 10 || i === 0 ? 0 : 1).replace(".", ",") + " " + units[i];
  },

  /* Byte pro Sekunde -> lesbare Rate */
  rate(n) {
    if (!Number.isFinite(n)) return "–";
    return AegisUtil.bytes(n) + "/s";
  },

  /* Sekunden -> "3 T 4 Std" bzw. "4 Std 12 Min" */
  duration(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return "–";
    const d = Math.floor(seconds / 86400);
    const h = Math.floor((seconds % 86400) / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    if (d > 0) return d + " T " + h + " Std";
    if (h > 0) return h + " Std " + m + " Min";
    return m + " Min";
  },

  /* Glances-Uptime -> "3 T 4 Std", "5 Std 12 Min" */
  uptime(text) {
    const match = /^(?:(\d+)\s+days?,\s*)?(\d+):(\d+)(?::(\d+))?$/.exec(String(text || "").trim());
    if (!match) return text || "–";
    const days = Number(match[1] || 0);
    const hours = Number(match[2] || 0);
    const minutes = Number(match[3] || 0);
    if (days > 0) return days + " T " + hours + " Std";
    if (hours > 0) return hours + " Std " + minutes + " Min";
    return minutes + " Min";
  },

  /* Zeitstempel -> "vor 12 s" */
  ago(ts) {
    if (!ts) return "–";
    const s = Math.max(0, Math.round((Date.now() - ts) / 1000));
    if (s < 5) return "gerade eben";
    if (s < 60) return "vor " + s + " s";
    if (s < 3600) return "vor " + Math.round(s / 60) + " Min";
    return "vor " + Math.round(s / 3600) + " Std";
  },

  /* Nur http und https erlauben. */
  safeUrl(url) {
    try {
      const u = new URL(url);
      return u.protocol === "http:" || u.protocol === "https:" ? u.href : "";
    } catch (e) {
      return "";
    }
  },

  /* Symbol für eine App: eigenes Bild, sonst das Favicon der Seite. */
  appIcon(app) {
    if (app && app.icon) return app.icon;
    try {
      const host = new URL(app.url).host;
      return "https://www.google.com/s2/favicons?domain=" + encodeURIComponent(host) + "&sz=128";
    } catch (e) {
      return "";
    }
  },

  escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
  }
};
