/* Aegis – Logik der Startseite. */

(() => {
  const $ = (sel) => document.querySelector(sel);
  const MAX_IMAGE = 8 * 1024 * 1024;
  const MAX_VIDEO = 40 * 1024 * 1024;

  let settings = null;
  let lastFocus = null;

  /* Jeder Schritt läuft einzeln. Ein Fehler darf die Seite nicht leer machen. */
  function step(name, fn) {
    try {
      fn();
    } catch (err) {
      console.warn("Aegis:", name, err);
    }
  }

  /* ---------- Uhr ---------- */

  function tick() {
    const now = new Date();
    $("#clock-time").textContent = now.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
    $("#clock-date").textContent = now.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" });
    const hour = now.getHours();
    $("#greeting").textContent = hour < 11 ? "Guten Morgen" : hour < 18 ? "Guten Tag" : "Guten Abend";
  }

  /* ---------- Suche ---------- */

  $("#search").addEventListener("submit", (event) => {
    event.preventDefault();
    const q = $("#search-input").value.trim();
    if (!q) return;
    const isUrl = /^(https?:\/\/|[\w-]+\.[a-z]{2,})(\/|$)/i.test(q);
    location.href = isUrl
      ? (/^https?:\/\//i.test(q) ? q : "https://" + q)
      : "https://duckduckgo.com/?q=" + encodeURIComponent(q);
  });

  /* ---------- Schnellstart ---------- */

  function renderQuick() {
    const nav = $("#quick");
    nav.textContent = "";
    const ids = Array.isArray(settings.quickstart) ? settings.quickstart : [];
    for (const id of ids) {
      const app = (settings.apps || []).find((a) => a.id === id);
      if (!app) continue;

      const button = document.createElement("button");
      button.type = "button";
      button.className = "chip";

      const img = document.createElement("img");
      img.alt = "";
      const fallback = document.createElement("span");
      fallback.className = "chip-letter";
      fallback.textContent = (app.letter || app.name[0] || "?").toUpperCase();

      const src = AegisUtil.appIcon(app);
      if (!src) {
        img.remove();
      } else {
        if (app.mono) img.classList.add("mono");
        img.addEventListener("load", () => fallback.remove(), { once: true });
        img.addEventListener("error", () => img.remove(), { once: true });
        img.src = src;
      }

      button.append(img, fallback, document.createTextNode(app.name));
      button.addEventListener("click", () => {
        if (app.id === "spotify") browser.runtime.sendMessage({ type: "media:show" });
        else location.href = app.url;
      });
      nav.appendChild(button);
    }
  }

  function renderFoot() {
    const count = (settings.tiles || []).length;
    $("#foot-state").textContent = "lokal · " + count + " Dienste · ohne Werbung";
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

  /* ---------- Bearbeiten (Karten und Kacheln verschieben) ---------- */

  function setEdit(on) {
    const button = $("#btn-edit");
    button.classList.toggle("on", on);
    button.textContent = on ? "Fertig" : "Bearbeiten";
    $("#edit-hint").hidden = !on;
    AegisBoard.setEdit(on);
    AegisTiles.setEdit(on);
  }

  $("#btn-edit").addEventListener("click", () => setEdit(!AegisBoard.editing));
  $("#layout-reset").addEventListener("click", async () => {
    await AegisBoard.reset();
    $("#bg-hint").textContent = "";
  });
  $("#edit-done").addEventListener("click", () => setEdit(false));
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
    const bg = settings.background || {};
    const isDefault = bg.type === "image" && bg.image === AEGIS_DEFAULT.background.image;
    $("#bg-current").textContent =
      bg.type === "gradient" ? "Verlauf"
        : isDefault ? "Aegis-Hintergrund"
          : bg.type === "image" ? "Eigenes Bild" : "Eigenes Video";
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
      settings = await AegisPrefs.set({ background: { ...settings.background, type: "image", image: data } });
      rememberBackground(settings.background);
      $("#bg-hint").textContent = "Bild gespeichert. Es bleibt lokal.";
    } catch (err) {
      $("#bg-hint").textContent = err.message;
    }
  });

  $("#file-video").addEventListener("change", async (event) => {
    try {
      const data = await readFile(event.target, MAX_VIDEO);
      if (!data) return;
      settings = await AegisPrefs.set({ background: { ...settings.background, type: "video", video: data } });
      rememberBackground(settings.background);
      $("#bg-hint").textContent = "Video gespeichert. Es läuft stumm und hält an, wenn der Tab unsichtbar ist.";
    } catch (err) {
      $("#bg-hint").textContent = err.message;
    }
  });

  $("#bg-reset").addEventListener("click", async () => {
    settings = await AegisPrefs.set({ background: AegisUtil.clone(AEGIS_DEFAULT.background) });
    rememberBackground(settings.background);
    $("#bg-hint").textContent = "Aegis-Hintergrund ist wieder aktiv.";
  });

  /* ---------- Gaming ---------- */

  $("#gaming-run").addEventListener("click", async () => {
    const button = $("#gaming-run");
    button.disabled = true;
    try {
      const res = await browser.runtime.sendMessage({ type: "gaming:run", enable: true });
      $("#gaming-result").textContent = res && res.ok
        ? res.discarded + " Tabs entladen, " + res.calmed + " Seiten beruhigt. Spotify bleibt an."
        : "Das hat nicht funktioniert.";
    } catch (err) {
      $("#gaming-result").textContent = "Das hat nicht funktioniert.";
    } finally {
      button.disabled = false;
    }
  });

  /* ---------- Spotify-Tab ---------- */

  $("#spotify-show").addEventListener("click", () => browser.runtime.sendMessage({ type: "media:show" }));
  $("#spotify-hide").addEventListener("click", async () => {
    try {
      const s = await browser.runtime.sendMessage({ type: "media:state" });
      if (s && s.tabId) await browser.runtime.sendMessage({ type: "media:hide", tabId: s.tabId });
      $("#gaming-result").textContent = "";
    } catch (err) { /* Nichts zu tun. */ }
  });

  /* ---------- Sicherung ---------- */

  $("#backup-now").addEventListener("click", async () => {
    $("#backup-result").textContent = "Sicherung wird erstellt …";
    try {
      const res = await browser.runtime.sendMessage({ type: "backup:create" });
      $("#backup-result").textContent = res && res.ok
        ? "Gespeichert: " + res.name + " (" + Math.round(res.bytes / 1024) + " KB, " + res.addons + " Add-ons)."
        : "Sicherung fehlgeschlagen.";
    } catch (err) {
      $("#backup-result").textContent = "Sicherung fehlgeschlagen.";
    }
  });

  $("#open-settings").addEventListener("click", () => browser.runtime.openOptionsPage());

  /* ---------- Start ---------- */

  (async () => {
    settings = await AegisPrefs.get();

    step("Uhr", () => {
      tick();
      setInterval(tick, 15000);
    });
    step("Suche fokussieren", () => {
      if (!document.hasFocus()) return;
      $("#search-input").focus({ preventScroll: true });
    });
    step("Schnellstart", renderQuick);
    step("Fuß", renderFoot);
    step("Hintergrund", () => {
      paintBackgroundLabel();
      AegisBackdrop.apply(settings.background);
    });

    await AegisBoard.init(settings);
    await AegisTiles.init();
    AegisMediaWidget.start();
    AegisServerWidget.start();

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
      settings = AegisUtil.normalize(changes.settings.newValue || {});
      step("Schnellstart", renderQuick);
      step("Fuß", renderFoot);
      step("Hintergrund", () => {
        paintBackgroundLabel();
        AegisBackdrop.apply(settings.background);
      });
    });
  })();
})();
