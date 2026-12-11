/* Aegis – Einstellungen: speichern, testen, sichern, wiederherstellen. */

(() => {
  const $ = (sel) => document.querySelector(sel);
  const MAX_IMAGE = 8 * 1024 * 1024;
  const MAX_VIDEO = 40 * 1024 * 1024;

  let settings = null;
  let toastTimer = null;

  function toast(text) {
    const el = $("#toast");
    el.textContent = text;
    el.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("on"), 3200);
  }

  function saved(text) {
    $("#save-text").textContent = text || "gespeichert";
    const badge = $("#save-state");
    badge.className = "badge ok";
    setTimeout(() => {
      $("#save-text").textContent = "bereit";
      badge.className = "badge";
    }, 2200);
  }

  async function save(patch) {
    settings = await AegisPrefs.set(patch);
    saved();
    return settings;
  }

  /* ---------- Server ---------- */

  function fillServer() {
    $("#srv-url").value = settings.server.url || "";
    $("#srv-user").value = settings.server.user || "";
    $("#srv-pass").value = settings.server.pass || "";
    $("#srv-interval").value = settings.server.intervalSec || 10;
  }

  async function saveServer() {
    const server = {
      url: $("#srv-url").value.trim(),
      user: $("#srv-user").value.trim(),
      pass: $("#srv-pass").value,
      intervalSec: Math.max(5, Math.min(300, Number($("#srv-interval").value) || 10))
    };
    await save({ server });
    $("#srv-result").textContent = "Gespeichert.";
  }

  ["srv-url", "srv-user", "srv-pass", "srv-interval"].forEach((id) => {
    $("#" + id).addEventListener("change", saveServer);
  });

  $("#srv-test").addEventListener("click", async () => {
    $("#srv-result").textContent = "Teste Verbindung …";
    const badge = $("#server-badge");
    const res = await browser.runtime.sendMessage({
      type: "glances:test",
      server: {
        url: $("#srv-url").value.trim(),
        user: $("#srv-user").value.trim(),
        pass: $("#srv-pass").value
      }
    });

    if (res && res.ok) {
      badge.className = "badge ok";
      $("#server-badge-text").textContent = "online";
      /* Die funktionierende Adresse übernehmen, damit sie gespeichert bleibt. */
      if (res.base) {
        $("#srv-url").value = res.base;
        await saveServer();
      }
      $("#srv-result").textContent = "Verbindung steht." +
        (res.provider ? " " + res.provider + "." : "") +
        " Adresse: " + res.base + (res.host ? " · " + res.host : "");
    } else {
      badge.className = "badge bad";
      $("#server-badge-text").textContent = "Fehler";
      $("#srv-result").textContent = "Keine Verbindung: " + ((res && res.error) || "unbekannter Fehler");
    }
  });

  $("#srv-clear-pass").addEventListener("click", async () => {
    $("#srv-pass").value = "";
    await saveServer();
    toast("Passwort gelöscht.");
  });

  /* ---------- Startseite ---------- */

  function fillBackground() {
    const bg = settings.background;
    $("#bg-dim").value = bg.dim ?? 44;
    $("#bg-info").textContent = !bg || bg.type === "gradient"
      ? "Aktuell: Verlauf"
      : bg.type === "image" ? "Aktuell: eigenes Bild" : "Aktuell: eigenes Video";
  }

  function readFile(input, maxBytes) {
    return new Promise((resolve, reject) => {
      const file = input.files && input.files[0];
      if (!file) return resolve(null);
      if (file.size > maxBytes) {
        reject(new Error("Die Datei ist zu groß (max. " + Math.round(maxBytes / 1024 / 1024) + " MB)."));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Datei konnte nicht gelesen werden."));
      reader.readAsDataURL(file);
    });
  }

  $("#bg-image").addEventListener("click", () => $("#file-image").click());
  $("#bg-video").addEventListener("click", () => $("#file-video").click());

  $("#file-image").addEventListener("change", async (event) => {
    try {
      const data = await readFile(event.target, MAX_IMAGE);
      if (!data) return;
      await save({ background: { ...settings.background, type: "image", image: data } });
      fillBackground();
      toast("Bild gespeichert.");
    } catch (err) { toast(err.message); }
  });

  $("#file-video").addEventListener("change", async (event) => {
    try {
      const data = await readFile(event.target, MAX_VIDEO);
      if (!data) return;
      await save({ background: { ...settings.background, type: "video", video: data } });
      fillBackground();
      toast("Video gespeichert.");
    } catch (err) { toast(err.message); }
  });

  $("#bg-none").addEventListener("click", async () => {
    const background = JSON.parse(JSON.stringify(AEGIS_DEFAULT.background));
    await save({ background });
    fillBackground();
    toast("Aegis-Hintergrund aktiv.");
  });

  $("#bg-dim").addEventListener("change", async () => {
    await save({ background: { ...settings.background, dim: Number($("#bg-dim").value) || 0 } });
  });

  $("#tiles-reset").addEventListener("click", async () => {
    const ids = new Set(settings.apps.map((a) => a.id));
    const tiles = AegisUtil.clone(AEGIS_DEFAULT.tiles).filter((t) => ids.has(t.app));
    await save({ tiles });
    toast("Kacheln zurückgesetzt.");
  });

  /* ---------- Dienste ---------- */

  function renderApps() {
    const box = $("#apps");
    box.textContent = "";

    settings.apps.forEach((app, index) => {
      const row = document.createElement("div");
      row.className = "app-row";

      const mark = document.createElement("span");
      mark.className = "app-mark";
      mark.style.setProperty("--c", app.color || "#3b82f6");
      mark.textContent = (app.letter || app.name[0] || "?").toUpperCase();

      const name = document.createElement("input");
      name.value = app.name;
      name.maxLength = 24;
      name.setAttribute("aria-label", "Name von " + app.name);
      name.addEventListener("change", () => renameApp(index, name.value.trim()));

      const url = document.createElement("input");
      url.value = app.url;
      url.setAttribute("aria-label", "Adresse von " + app.name);
      url.addEventListener("change", () => changeUrl(index, url.value.trim()));
      if (app.id === "spotify") {
        url.disabled = true;
        url.title = "Spotify ist fest verknüpft.";
      }

      const del = document.createElement("button");
      del.className = "del";
      del.title = "Entfernen";
      del.setAttribute("aria-label", app.name + " entfernen");
      del.textContent = "✕";
      del.addEventListener("click", () => removeApp(index));

      row.append(mark, name, url, del);
      box.appendChild(row);
    });
  }

  async function renameApp(index, name) {
    if (!name) return;
    const apps = settings.apps.slice();
    apps[index] = { ...apps[index], name, letter: name[0].toUpperCase() };
    await save({ apps });
    renderApps();
    toast("Name gespeichert.");
  }

  async function changeUrl(index, url) {
    if (index < 0) return;
    const safe = AegisUtil.safeUrl(url);
    if (!safe) {
      toast("Bitte eine gültige http(s)-Adresse eintragen.");
      renderApps();
      return;
    }
    const apps = settings.apps.slice();
    apps[index] = { ...apps[index], url: safe };
    await save({ apps });
    renderApps();
    toast("Adresse gespeichert.");
  }

  async function removeApp(index) {
    const app = settings.apps[index];
    if (app.id === "spotify") {
      toast("Spotify bleibt fest verknüpft.");
      return;
    }
    if (!confirm(app.name + " wirklich entfernen?")) return;

    const apps = settings.apps.filter((_, i) => i !== index);
    const tiles = settings.tiles.filter((t) => t.app !== app.id);
    const quickstart = settings.quickstart.filter((id) => id !== app.id);
    await save({ apps, tiles, quickstart });
    renderApps();
    toast(app.name + " entfernt.");
  }

  $("#new-add").addEventListener("click", async () => {
    const name = $("#new-name").value.trim();
    const url = AegisUtil.safeUrl($("#new-url").value.trim());
    if (!name || !url) {
      toast("Bitte Name und eine gültige Adresse eintragen.");
      return;
    }

    const colors = ["#3b82f6", "#22d3ee", "#a855f7", "#f97316", "#ef4444", "#14b8a6"];
    const app = {
      id: "custom-" + Date.now().toString(36),
      name,
      url,
      letter: name[0].toUpperCase(),
      color: colors[settings.apps.length % colors.length]
    };
    await save({ apps: settings.apps.concat(app) });
    $("#new-name").value = "";
    $("#new-url").value = "";
    renderApps();
    toast(name + " hinzugefügt.");
  });

  /* ---------- Medien ---------- */

  $("#media-hide").addEventListener("change", async () => {
    await save({ media: { ...settings.media, hideSpotify: $("#media-hide").checked } });
  });

  /* ---------- Gaming ---------- */

  async function paintGaming() {
    const state = await browser.runtime.sendMessage({ type: "gaming:state" });
    const active = !!(state && state.active);
    $("#gaming-badge").className = "badge " + (active ? "ok" : "");
    $("#gaming-badge-text").textContent = active ? "an" : "aus";
  }

  async function runGaming(enable) {
    const res = await browser.runtime.sendMessage({ type: "gaming:run", enable });
    await paintGaming();
    $("#gaming-result").textContent = res && res.ok
      ? (res.active
        ? res.discarded + " Tabs entladen, " + res.calmed + " Seiten beruhigt."
        : "Gaming-Modus aus.")
      : "Das hat nicht funktioniert.";
  }

  $("#gaming-run").addEventListener("click", () => runGaming(true));
  $("#gaming-off").addEventListener("click", () => runGaming(false));

  /* ---------- Sicherung ---------- */

  $("#backup-now").addEventListener("click", async () => {
    $("#backup-result").textContent = "Sicherung wird erstellt …";
    const res = await browser.runtime.sendMessage({ type: "backup:create" });
    $("#backup-result").textContent = res && res.ok
      ? "Gespeichert: " + res.name + " (" + Math.round(res.bytes / 1024) + " KB, " + res.addons + " Add-ons)." +
        (res.backgroundNote ? " Hinweis: " + res.backgroundNote : "")
      : "Sicherung fehlgeschlagen.";
  });

  $("#backup-restore").addEventListener("click", () => $("#restore-file").click());

  $("#restore-file").addEventListener("change", async (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!confirm("Sicherung einspielen? Die aktuellen Einstellungen werden überschrieben.")) return;
      const res = await browser.runtime.sendMessage({ type: "backup:restore", data });
      if (res && res.ok) {
        settings = await AegisPrefs.get();
        fillServer();
        fillBackground();
        renderApps();
        $("#backup-result").textContent = "Sicherung eingespielt. Passwort bleibt erhalten.";
        toast("Sicherung eingespielt.");
      } else {
        $("#backup-result").textContent = "Fehler: " + ((res && res.error) || "unbekannt");
      }
    } catch (err) {
      $("#backup-result").textContent = "Datei nicht lesbar: " + err.message;
    }
  });

  /* ---------- Zurücksetzen ---------- */

  $("#reset-all").addEventListener("click", async () => {
    if (!confirm("Wirklich alle Aegis-Einstellungen zurücksetzen?")) return;
    await AegisPrefs.reset();
    settings = await AegisPrefs.get();
    fillServer();
    fillBackground();
    renderApps();
    toast("Einstellungen zurückgesetzt.");
  });

  $("#open-newtab").addEventListener("click", () => browser.tabs.create({ url: "about:newtab" }));

  /* ---------- Start ---------- */

  (async () => {
    settings = await AegisPrefs.get();
    fillServer();
    fillBackground();
    renderApps();
    $("#media-hide").checked = !!settings.media.hideSpotify;
    await paintGaming();
  })();
})();
