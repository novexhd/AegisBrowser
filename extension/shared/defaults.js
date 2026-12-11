/* Aegis – Standardwerte und kleine Helfer.
   Diese Datei wird vom Hintergrund und von allen Seiten geladen. */

var AEGIS_VERSION = "0.2.3";

/* Alle Einstellungen liegen in einem Objekt im lokalen Speicher. */
var AEGIS_DEFAULT = {
  schema: 1,
  apps: [
    { id: "chatgpt",   name: "ChatGPT",   url: "https://chatgpt.com/",          color: "#10a37f", letter: "C" },
    { id: "claude",    name: "Claude",    url: "https://claude.ai/",             color: "#d97757", letter: "C" },
    { id: "gmail",     name: "Gmail",     url: "https://mail.google.com/",       color: "#ea4335", letter: "G" },
    { id: "whatsapp",  name: "WhatsApp",  url: "https://web.whatsapp.com/",      color: "#25d366", letter: "W" },
    { id: "spotify",   name: "Spotify",   url: "https://open.spotify.com/",      color: "#1db954", letter: "S" },
    { id: "tiktok",    name: "TikTok",    url: "https://www.tiktok.com/",        color: "#ff2d55", letter: "T" },
    { id: "instagram", name: "Instagram", url: "https://www.instagram.com/",     color: "#e1306c", letter: "I" },
    { id: "casaos",    name: "CasaOS",    url: "http://casaos.local/",           color: "#67e8f9", letter: "C" }
  ],
  quickstart: ["whatsapp", "gmail", "tiktok", "instagram"],
  tiles: [
    { app: "chatgpt",   w: 1, h: 1 },
    { app: "claude",    w: 1, h: 1 },
    { app: "gmail",     w: 1, h: 1 },
    { app: "whatsapp",  w: 1, h: 1 },
    { app: "spotify",   w: 1, h: 1 },
    { app: "tiktok",    w: 1, h: 1 },
    { app: "instagram", w: 1, h: 1 },
    { app: "casaos",    w: 1, h: 1 }
  ],
  background: { type: "image", image: "../assets/wallpaper.jpg", video: "", dim: 44 },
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

  escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
  }
};
