/* Aegis – Demo-Modus.
   Nur für die Vorschau im Browser ohne Firefox-Erweiterung.
   In Firefox ist "browser" vorhanden, dann macht diese Datei nichts. */

/* Auf echten Erweiterungsseiten nie Demo-Daten zeigen. */
if (typeof browser === "undefined" && location.protocol !== "moz-extension:") {
  const KEY = "aegis-demo-settings";

  const demoCover =
    "data:image/svg+xml;charset=utf-8," +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
      '<stop stop-color="#22d3ee"/><stop offset="1" stop-color="#7c6cff"/></linearGradient></defs>' +
      '<rect width="160" height="160" fill="url(#g)"/>' +
      '<circle cx="80" cy="80" r="34" fill="none" stroke="rgba(255,255,255,.85)" stroke-width="6"/>' +
      '<circle cx="80" cy="80" r="8" fill="#fff"/></svg>'
    );

  const mediaState = {
    ready: true,
    exists: true,
    hidden: true,
    playing: true,
    title: "Demo-Titel – Aegis",
    artist: "Vorschau ohne Firefox",
    art: demoCover,
    position: 42,
    duration: 210
  };

  const serverData = {
    ok: true,
    age: 0,
    data: {
      host: "casaos",
      os: "Ubuntu 24.04",
      cpu: 23,
      mem: { percent: 61, used: 9.7e9, total: 16e9 },
      disk: { percent: 47, used: 470e9, total: 1000e9, mount: "/host" },
      temp: { value: 48, label: "Package id 0" },
      uptime: "12 days, 4:31:20",
      net: { rx: 1.4e6, tx: 220e3 }
    }
  };

  const memory = {
    get() {
      try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; }
    },
    set(value) {
      localStorage.setItem(KEY, JSON.stringify(value));
    }
  };

  /* Beispieldaten, damit die Vorschau etwas zeigt. */
  if (!memory.get()) {
    const seed = structuredClone(AEGIS_DEFAULT);
    seed.server.url = "http://casaos.local:61208";
    seed.server.user = "glances";
    memory.set({ settings: seed });
  }

  window.browser = {
    runtime: {
      getManifest: () => ({ version: AEGIS_VERSION }),
      getURL: (path) => path,
      openOptionsPage: () => { window.open("settings.html", "_blank"); },
      sendMessage: async (msg) => {
        if (msg.type === "media:state") return mediaState;
        if (msg.type === "media:command") {
          if (msg.cmd === "playpause") mediaState.playing = !mediaState.playing;
          return { ok: true };
        }
        if (msg.type === "media:show") return { ok: true };
        if (msg.type === "glances:test") return { ok: true, version: "4.5.9" };
        if (msg.type === "glances:get") {
          return { ...serverData, data: { ...serverData.data, ts: Date.now() } };
        }
        if (msg.type === "backup:create") return { ok: true, name: "aegis-backup-demo.json", bytes: 2048, addons: 3 };
        if (msg.type === "backup:restore") return { ok: true };
        if (msg.type === "gaming:state") return { active: false };
        if (msg.type === "media:hide") return { ok: true };
        if (msg.type === "gaming:run") {
          return { ok: true, discarded: 7, calmed: 4, kept: ["Spotify"] };
        }
        return { ok: false, error: "Demo" };
      }
    },
    storage: {
      local: {
        get: async (key) => {
          const all = memory.get() || {};
          if (typeof key === "string") return { [key]: all[key] };
          return all;
        },
        set: async (obj) => {
          const all = memory.get() || {};
          memory.set({ ...all, ...obj });
        }
      },
      onChanged: { addListener: () => {} }
    },
    tabs: {
      create: async ({ url }) => { window.open(url, "_blank", "noopener"); return {}; },
      query: async () => [],
      update: async () => {},
      hide: async () => [],
      show: async () => [],
      reload: async () => {}
    },
    sidebarAction: { close: async () => {} },
    downloads: { download: async () => 1 },
    permissions: {
      request: async () => true,
      contains: async () => true
    }
  };
}
