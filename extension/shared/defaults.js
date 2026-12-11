/* Aegis – Standardwerte und kleine Helfer.
   Diese Datei wird vom Hintergrund und von allen Seiten geladen. */

var AEGIS_VERSION = "0.6.0";

/* Raster der Startseite: 12 Spalten. Die Zeilen wachsen bei Bedarf. */
var AEGIS_GRID = { cols: 12, rows: 9 };

/* Alle Widgets, die Aegis kennt. Die Bibliothek zeigt diese Liste. */
var AEGIS_WIDGETS = [
  { id: "clock", name: "Uhr & Datum", text: "Uhrzeit, Wochentag und Datum.", w: 4, h: 2 },
  { id: "search", name: "Suche", text: "Suchfeld mit Adresszeile.", w: 8, h: 1 },
  { id: "status", name: "Systemstatus", text: "CPU, RAM, Temperatur, Speicher und Netzwerk deines Servers.", w: 4, h: 5 },
  { id: "apps", name: "Apps", text: "Deine Kacheln mit den echten Symbolen.", w: 8, h: 2 },
  { id: "spotify", name: "Spotify", text: "Was gerade läuft, mit Play und Weiter.", w: 4, h: 2 },
  { id: "quick", name: "Schnellstart", text: "Vier Dienste als kleine Knöpfe.", w: 8, h: 1 },
  { id: "notes", name: "Notizen", text: "Ein Zettel, der lokal gespeichert bleibt.", w: 4, h: 3 },
  { id: "countdown", name: "Countdown", text: "Minuten einstellen und herunterzählen lassen.", w: 3, h: 2 },
  { id: "calendar", name: "Kalender", text: "Der laufende Monat, heute markiert.", w: 4, h: 4 },
  { id: "worldclock", name: "Weltzeit", text: "Berlin, New York und Tokio auf einen Blick.", w: 3, h: 2 }
];

/* Diese Widgets sind beim ersten Start da. */
var AEGIS_WIDGETS_DEFAULT = ["clock", "search", "status", "apps", "spotify"];

var AEGIS_CARDS = AEGIS_WIDGETS.map((w) => w.id);

/* Kleinste Größe je Karte: Breite und Höhe in Feldern. */
var AEGIS_MIN = {
  clock: { w: 2, h: 1 },
  status: { w: 2, h: 2 },
  spotify: { w: 2, h: 1 },
  search: { w: 2, h: 1 },
  quick: { w: 2, h: 1 },
  apps: { w: 2, h: 1 },
  notes: { w: 2, h: 2 },
  countdown: { w: 2, h: 1 },
  calendar: { w: 2, h: 2 },
  worldclock: { w: 2, h: 1 }
};

/* Alle Einstellungen liegen in einem Objekt im lokalen Speicher. */
var AEGIS_DEFAULT = {
  schema: 4,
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
  /* Welche Widgets sind auf der Startseite? */
  widgets: ["clock", "search", "status", "apps", "spotify"],
  notes: "",
  /* Position der Widgets im Raster. Gilt auch für entfernte Widgets. */
  layout: {
    clock: { col: 1, row: 1, w: 4, h: 2 },
    status: { col: 1, row: 3, w: 4, h: 5 },
    spotify: { col: 1, row: 8, w: 4, h: 2 },
    search: { col: 5, row: 1, w: 8, h: 1 },
    quick: { col: 5, row: 2, w: 8, h: 1 },
    apps: { col: 5, row: 2, w: 8, h: 4 },
    notes: { col: 5, row: 6, w: 4, h: 3 },
    countdown: { col: 9, row: 6, w: 3, h: 2 },
    calendar: { col: 1, row: 7, w: 4, h: 4 },
    worldclock: { col: 9, row: 8, w: 3, h: 2 }
  },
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
      merged.layout = base.layout;
      merged.widgets = base.widgets;
      merged.notes = "";
    }

    /* Widgets: nur bekannte Namen, höchstens einmal. */
    if (!Array.isArray(merged.widgets)) merged.widgets = base.widgets.slice();
    merged.widgets = merged.widgets.filter(
      (id, index) => typeof id === "string" && AEGIS_CARDS.includes(id) && merged.widgets.indexOf(id) === index
    );

    if (typeof merged.notes !== "string") merged.notes = "";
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

    /* Raster: jede Karte bekommt vier ganze Zahlen im Feld. */
    const storedLayout = merged.layout && typeof merged.layout === "object" ? merged.layout : {};
    merged.layout = {};
    for (const id of AEGIS_CARDS) {
      const fallback = base.layout[id];
      const item = storedLayout[id] || {};
      const num = (name, min, max, def) => {
        const value = Math.round(Number(item[name]));
        return Number.isFinite(value) ? Math.min(Math.max(value, min), max) : def;
      };
      const min = AEGIS_MIN[id] || { w: 2, h: 1 };
      const w = num("w", min.w, AEGIS_GRID.cols, fallback.w);
      const h = num("h", min.h, AEGIS_GRID.rows, fallback.h);
      merged.layout[id] = {
        col: num("col", 1, AEGIS_GRID.cols - w + 1, fallback.col),
        row: num("row", 1, AEGIS_GRID.rows - h + 1, fallback.row),
        w,
        h
      };
    }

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
