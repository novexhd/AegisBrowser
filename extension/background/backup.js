/* Aegis – Sicherung als JSON-Datei.
   Es werden keine Passwörter, Cookies oder Tokens geschrieben. */

var AegisBackup = (() => {
  const MAX_BACKGROUND = 2 * 1024 * 1024; /* 2 MB, darüber wird der Hintergrund weggelassen */

  function stamp() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, "0");
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) +
      "-" + p(d.getHours()) + p(d.getMinutes());
  }

  async function create() {
    const settings = await AegisStore.get();
    const clean = structuredClone(settings);

    /* Geheimnisse entfernen. */
    if (clean.server) delete clean.server.pass;

    /* Hintergrund nur mitsichern, wenn er klein genug ist. */
    let backgroundNote = null;
    const bg = clean.background || {};
    const bgSize = String(bg.image || "").length + String(bg.video || "").length;
    if (bgSize > MAX_BACKGROUND) {
      clean.background = { ...bg, image: "", video: "" };
      backgroundNote = "Hintergrund war zu groß und ist nicht enthalten.";
    }

    let addons = [];
    try {
      const all = await browser.management.getAll();
      addons = all
        .filter((a) => a.type === "extension")
        .map((a) => ({ name: a.name, version: a.version, id: a.id, enabled: a.enabled }))
        .sort((a, b) => a.name.localeCompare(b.name));
    } catch (e) {
      addons = [];
    }

    const data = {
      aegis: "backup",
      schema: 1,
      createdAt: new Date().toISOString(),
      aegisVersion: AEGIS_VERSION,
      firefox: navigator.userAgent,
      notice: "Keine Passwörter, Cookies oder Tokens enthalten.",
      backgroundNote,
      settings: clean,
      addons
    };

    const json = JSON.stringify(data, null, 2);
    const url = "data:application/json;charset=utf-8," + encodeURIComponent(json);
    const name = "aegis-backup-" + stamp() + ".json";

    await browser.downloads.download({ url, filename: name, saveAs: true });
    return { ok: true, name, bytes: json.length, addons: addons.length, backgroundNote };
  }

  /* Beim Einspielen nur bekannte Bereiche übernehmen. */
  function sanitize(input) {
    if (!input || input.aegis !== "backup" || !input.settings) {
      throw new Error("Das ist keine Aegis-Sicherung.");
    }
    const s = input.settings;
    const patch = {};
    if (Array.isArray(s.apps)) patch.apps = s.apps;
    if (Array.isArray(s.tiles)) patch.tiles = s.tiles;
    if (Array.isArray(s.quickstart)) patch.quickstart = s.quickstart;
    if (s.background) patch.background = s.background;
    if (s.media) patch.media = s.media;
    if (s.appearance) patch.appearance = s.appearance;
    if (s.server) patch.server = { url: s.server.url || "", user: s.server.user || "", intervalSec: s.server.intervalSec || 10 };
    return patch;
  }

  /* Sicherung einspielen. Das lokale Passwort bleibt erhalten. */
  async function restore(input) {
    const patch = sanitize(input);
    const current = await AegisStore.get();
    if (patch.server) patch.server.pass = current.server.pass || "";
    await AegisStore.set(patch);
    return { ok: true };
  }

  return { create, restore, sanitize };
})();
