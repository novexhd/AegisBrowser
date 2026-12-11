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

  /* ---------- Widget-Bibliothek ---------- */

  function renderLibrary() {
    const list = $("#lib-list");
    if (!list) return;
    list.textContent = "";
    const on = Array.isArray(settings.widgets) ? settings.widgets : [];

    for (const widget of AEGIS_WIDGETS) {
      const used = on.includes(widget.id);

      const item = document.createElement("div");
      item.className = "lib-item" + (used ? " on" : "");

      const text = document.createElement("div");
      const title = document.createElement("b");
      title.textContent = widget.name;
      const desc = document.createElement("p");
      desc.textContent = widget.text;
      text.append(title, desc);

      const button = document.createElement("button");
      button.className = "btn" + (used ? " ghost" : "");
      button.textContent = used ? "Entfernen" : "Hinzufügen";
      button.addEventListener("click", async () => {
        button.disabled = true;
        try {
          const next = used ? await AegisBoard.remove(widget.id) : await AegisBoard.add(widget.id);
          if (next) settings = next;
        } finally {
          button.disabled = false;
          renderLibrary();
        }
      });

      item.append(text, button);
      list.appendChild(item);
    }
  }

  function setLibrary(open) {
    const panel = $("#library");
    panel.classList.toggle("open", open);
    panel.setAttribute("aria-hidden", open ? "false" : "true");
    if (open) renderLibrary();
  }

  $("#lib-open").addEventListener("click", (event) => {
    event.stopPropagation();
    setLibrary(!$("#library").classList.contains("open"));
  });
  $("#lib-close").addEventListener("click", () => setLibrary(false));
  document.addEventListener("click", (event) => {
    const panel = $("#library");
    if (!panel.classList.contains("open")) return;
    if (panel.contains(event.target) || event.target.closest("#lib-open")) return;
    setLibrary(false);
  });

  /* ---------- Notizen ---------- */

  let notesTimer = null;

  function startNotes() {
    const area = $("#notes-text");
    area.value = settings.notes || "";
    area.addEventListener("input", () => {
      $("#notes-state").textContent = "wird gespeichert …";
      clearTimeout(notesTimer);
      notesTimer = setTimeout(async () => {
        settings = await AegisPrefs.set({ notes: area.value });
        $("#notes-state").textContent = "gespeichert";
      }, 500);
    });
  }

  /* ---------- Countdown ---------- */

  let cdLeft = 300;
  let cdTimer = null;

  function paintCountdown() {
    const minutes = Math.floor(cdLeft / 60);
    const seconds = cdLeft % 60;
    $("#cd-time").textContent =
      String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0");
    const running = cdTimer !== null;
    $("#cd-state-text").textContent = cdLeft === 0 ? "fertig" : running ? "läuft" : "bereit";
    $("#cd-state").className = "badge " + (cdLeft === 0 ? "warn" : running ? "ok" : "");
    $("#cd-start").textContent = running ? "Pause" : "Start";
  }

  function stopCountdown() {
    clearInterval(cdTimer);
    cdTimer = null;
  }

  $("#cd-start").addEventListener("click", () => {
    if (cdTimer !== null) {
      stopCountdown();
      paintCountdown();
      return;
    }
    if (cdLeft <= 0) return;
    cdTimer = setInterval(() => {
      cdLeft -= 1;
      if (cdLeft <= 0) {
        cdLeft = 0;
        stopCountdown();
      }
      paintCountdown();
    }, 1000);
    paintCountdown();
  });

  $("#cd-reset").addEventListener("click", () => {
    stopCountdown();
    cdLeft = Math.max(1, Math.min(180, Number($("#cd-min").value) || 5)) * 60;
    paintCountdown();
  });

  $("#cd-min").addEventListener("change", () => {
    if (cdTimer !== null) return;
    cdLeft = Math.max(1, Math.min(180, Number($("#cd-min").value) || 5)) * 60;
    paintCountdown();
  });

  /* ---------- Kalender ---------- */

  function paintCalendar() {
    const box = $("#cal");
    const now = new Date();
    box.textContent = "";

    $("#cal-month").textContent = now.toLocaleDateString("de-DE", { month: "long", year: "numeric" });

    for (const label of ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"]) {
      const cell = document.createElement("span");
      cell.className = "wd";
      cell.textContent = label;
      box.appendChild(cell);
    }

    const year = now.getFullYear();
    const month = now.getMonth();
    const first = new Date(year, month, 1);
    const offset = (first.getDay() + 6) % 7;
    const days = new Date(year, month + 1, 0).getDate();

    for (let i = 0; i < offset; i++) {
      const blank = document.createElement("span");
      blank.className = "day blank";
      box.appendChild(blank);
    }
    for (let day = 1; day <= days; day++) {
      const cell = document.createElement("span");
      cell.className = "day" + (day === now.getDate() ? " today" : "");
      cell.textContent = String(day);
      box.appendChild(cell);
    }
  }

  /* ---------- Weltzeit ---------- */

  const CITIES = [
    { name: "Berlin", zone: "Europe/Berlin" },
    { name: "New York", zone: "America/New_York" },
    { name: "Tokio", zone: "Asia/Tokyo" }
  ];

  function paintWorld() {
    const box = $("#world");
    if (!box) return;
    box.textContent = "";
    for (const city of CITIES) {
      const row = document.createElement("div");
      row.className = "rowz";
      const name = document.createElement("span");
      name.className = "city";
      name.textContent = city.name;
      const time = document.createElement("span");
      time.className = "time";
      try {
        time.textContent = new Date().toLocaleTimeString("de-DE", {
          hour: "2-digit", minute: "2-digit", timeZone: city.zone
        });
      } catch (e) {
        time.textContent = "–";
      }
      row.append(name, time);
      box.appendChild(row);
    }
  }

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
    step("Bibliothek", renderLibrary);
    step("Notizen", startNotes);
    step("Countdown", paintCountdown);
    step("Kalender", paintCalendar);
    step("Weltzeit", paintWorld);
    setInterval(() => { tick(); paintWorld(); paintCalendar(); }, 30000);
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
