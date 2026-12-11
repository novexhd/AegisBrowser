/* Aegis – Logik der Startseite. */

(() => {
  const $ = (sel) => document.querySelector(sel);
  const MAX_IMAGE = 8 * 1024 * 1024;
  const MAX_VIDEO = 40 * 1024 * 1024;

  let settings = null;
  let gaming = false;
  let lastFocus = null;

  /* ---------- Uhr ---------- */

  function tick() {
    const now = new Date();
    const hour = now.getHours();
    $("#clock-time").textContent = now.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
    $("#clock-date").textContent = now.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" });
    $("#greeting").textContent = hour < 11 ? "Guten Morgen" : hour < 18 ? "Guten Tag" : "Guten Abend";
  }

  /* ---------- Suche ---------- */

  $("#search").addEventListener("submit", (event) => {
    event.preventDefault();
    const q = $("#search-input").value.trim();
    if (!q) return;
    location.href = "https://duckduckgo.com/?q=" + encodeURIComponent(q);
  });

  /* ---------- Schnellstart ---------- */

  function renderQuick() {
    const nav = $("#quick");
    nav.textContent = "";
    for (const id of settings.quickstart) {
      const app = settings.apps.find((a) => a.id === id);
      if (!app) continue;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "chip";

      const dot = document.createElement("span");
      dot.className = "dot-app";
      dot.style.setProperty("--c", app.color || "#3b82f6");
      dot.textContent = (app.letter || app.name[0] || "?").toUpperCase();

      button.append(dot, document.createTextNode(app.name));
      button.addEventListener("click", () => {
        if (app.id === "spotify") browser.runtime.sendMessage({ type: "media:show" });
        else location.href = app.url;
      });
      nav.appendChild(button);
    }
  }

  function renderFoot() {
    $("#foot-addons").textContent =
      settings.apps.length + " Dienste · " + settings.tiles.length + " Kacheln";
  }

  /* ---------- Schublade ---------- */

  function openDrawer() {
    lastFocus = document.activeElement;
    $("#drawer").classList.add("open");
    $("#drawer").setAttribute("aria-hidden", "false");
    $("#scrim").classList.add("on");
    $("#drawer-close").focus();
  }

  function closeDrawer() {
    $("#drawer").classList.remove("open");
    $("#drawer").setAttribute("aria-hidden", "true");
    $("#scrim").classList.remove("on");
    if (lastFocus) lastFocus.focus();
  }

  $("#btn-drawer").addEventListener("click", openDrawer);
  $("#drawer-close").addEventListener("click", closeDrawer);
  $("#scrim").addEventListener("click", closeDrawer);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeDrawer();
  });

  /* ---------- Hintergrund ---------- */

  function rememberBackground(background) {
    settings.background = background;
    AegisBackdrop.apply(background);
    paintBackgroundLabel();
  }

  function paintBackgroundLabel() {
    const bg = settings.background;
    const isDefault = bg && bg.type === "image" && bg.image === AEGIS_DEFAULT.background.image;
    const label = !bg || bg.type === "gradient" ? "Verlauf"
      : isDefault ? "Aegis-Hintergrund"
      : bg.type === "image" ? "Eigenes Bild" : "Eigenes Video";
    $("#bg-current").textContent = label;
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

  $("#bg-pick-image").addEventListener("click", () => $("#file-image").click());
  $("#bg-pick-video").addEventListener("click", () => $("#file-video").click());

  $("#file-image").addEventListener("change", async (event) => {
    try {
      const data = await readFile(event.target, MAX_IMAGE);
      if (!data) return;
      const next = await AegisPrefs.set({ background: { ...settings.background, type: "image", image: data } });
      settings = next;
      rememberBackground(next.background);
      $("#bg-hint").textContent = "Bild gespeichert. Es bleibt lokal.";
    } catch (err) {
      $("#bg-hint").textContent = err.message;
    }
  });

  $("#file-video").addEventListener("change", async (event) => {
    try {
      const data = await readFile(event.target, MAX_VIDEO);
      if (!data) return;
      const next = await AegisPrefs.set({ background: { ...settings.background, type: "video", video: data } });
      settings = next;
      rememberBackground(next.background);
      $("#bg-hint").textContent = "Video gespeichert. Es läuft stumm und hält an, wenn der Tab unsichtbar ist.";
    } catch (err) {
      $("#bg-hint").textContent = err.message;
    }
  });

  $("#bg-reset").addEventListener("click", async () => {
    const next = await AegisPrefs.set({ background: AegisUtil.clone(AEGIS_DEFAULT.background) });
    settings = next;
    rememberBackground(next.background);
    $("#bg-hint").textContent = "Aegis-Hintergrund ist wieder aktiv.";
  });

  /* ---------- Gaming ---------- */

  function paintGaming() {
    $("#btn-gaming").classList.toggle("on", gaming);
    $("#gaming-label").textContent = gaming ? "Gaming-Modus an" : "Gaming-Modus";
  }

  async function toggleGaming(enable) {
    const res = await browser.runtime.sendMessage({ type: "gaming:run", enable });
    gaming = !!(res && res.active);
    paintGaming();
    $("#gaming-result").textContent = res && res.ok
      ? (gaming
        ? res.discarded + " Tabs entladen, " + res.calmed + " Seiten beruhigt. Spotify bleibt an."
        : "Gaming-Modus aus. Seiten laufen wieder normal.")
      : "Das hat nicht funktioniert.";
  }

  $("#btn-gaming").addEventListener("click", () => toggleGaming(!gaming));
  $("#gaming-run").addEventListener("click", () => toggleGaming(true));

  /* ---------- Spotify-Tab ---------- */

  $("#spotify-show").addEventListener("click", () => browser.runtime.sendMessage({ type: "media:show" }));
  $("#spotify-hide").addEventListener("click", async () => {
    const s = await browser.runtime.sendMessage({ type: "media:state" });
    if (s && s.tabId) {
      await browser.runtime.sendMessage({ type: "media:hide", tabId: s.tabId });
    }
    $("#gaming-result").textContent = "";
  });

  /* ---------- Sicherung ---------- */

  $("#backup-now").addEventListener("click", async () => {
    $("#backup-result").textContent = "Sicherung wird erstellt …";
    const res = await browser.runtime.sendMessage({ type: "backup:create" });
    $("#backup-result").textContent = res && res.ok
      ? "Gespeichert: " + res.name + " (" + Math.round(res.bytes / 1024) + " KB, " + res.addons + " Add-ons)."
      : "Sicherung fehlgeschlagen.";
  });

  $("#open-settings").addEventListener("click", () => browser.runtime.openOptionsPage());

  /* ---------- Start ---------- */

  (async () => {
    settings = await AegisPrefs.get();

    tick();
    setInterval(tick, 15000);
    renderQuick();
    renderFoot();
    paintBackgroundLabel();
    AegisBackdrop.apply(settings.background);

    await AegisTiles.init();
    AegisMediaWidget.start();
    AegisServerWidget.start();

    try {
      const state = await browser.runtime.sendMessage({ type: "gaming:state" });
      gaming = !!(state && state.active);
    } catch (e) {
      gaming = false;
    }
    paintGaming();

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        AegisMediaWidget.stop();
        AegisServerWidget.stop();
      } else {
        AegisMediaWidget.start();
        AegisServerWidget.start();
      }
    });

    browser.storage.onChanged.addListener((changes, area) => {
      if (area !== "local" || !changes.settings) return;
      settings = AegisUtil.merge(AegisUtil.clone(AEGIS_DEFAULT), changes.settings.newValue || {});
      renderQuick();
      renderFoot();
      paintBackgroundLabel();
      AegisBackdrop.apply(settings.background);
    });
  })();
})();
