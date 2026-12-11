/* Aegis – Seitenleiste: Dienste, eigene Seiten, Mediensteuerung. */

(() => {
  const $ = (sel) => document.querySelector(sel);
  const appsEl = $("#apps");
  const artEl = $("#art");
  const titleEl = $("#title");
  const artistEl = $("#artist");
  const stateEl = $("#state");
  const stateTextEl = $("#state-text");
  const playIcon = $("#pp-icon");

  let settings = null;
  let mediaTimer = null;
  let playing = false;
  let started = false;

  const PAUSE_PATH = '<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"></path>';
  const PLAY_PATH = '<path d="M8 5v14l11-7z"></path>';

  function appById(id) {
    return (settings.apps || []).find((a) => a.id === id);
  }

  function renderApps() {
    appsEl.textContent = "";
    for (const app of settings.apps) {
      const button = document.createElement("button");
      button.className = "app";
      button.type = "button";
      button.title = app.url;
      button.style.setProperty("--c", app.color || "#3b82f6");

      const icon = document.createElement("span");
      icon.className = "app-icon";
      icon.textContent = (app.letter || app.name[0] || "?").toUpperCase();

      const name = document.createElement("span");
      name.className = "app-name";
      name.textContent = app.name;

      button.append(icon, name);
      button.addEventListener("click", () => openApp(app));
      appsEl.appendChild(button);
    }
  }

  function openApp(app) {
    if (app.id === "spotify") {
      browser.runtime.sendMessage({ type: "media:show" });
      return;
    }
    browser.tabs.create({ url: app.url });
  }

  async function pollMedia() {
    let s;
    try {
      s = await browser.runtime.sendMessage({ type: "media:state" });
    } catch (e) {
      return;
    }
    if (!s) return;

    started = true;
    playing = !!s.playing;

    titleEl.textContent = s.title || "Spotify";
    artistEl.textContent = s.artist || (s.exists ? "Spotify" : "Noch nicht gestartet");

    if (s.art) {
      artEl.src = s.art;
      artEl.classList.add("ready");
    } else {
      artEl.removeAttribute("src");
      artEl.classList.remove("ready");
    }

    playIcon.innerHTML = playing ? PAUSE_PATH : PLAY_PATH;
    $("#playpause").title = playing ? "Pause" : "Play";

    stateEl.className = "badge " + (s.exists ? (s.ready ? "ok" : "warn") : "");
    stateTextEl.textContent = !s.exists ? "nicht gestartet" : !s.ready ? "lädt" : s.hidden ? "versteckt" : "im Tab";
  }

  function startPolling() {
    if (mediaTimer) return;
    pollMedia();
    mediaTimer = setInterval(pollMedia, 1500);
  }

  function stopPolling() {
    clearInterval(mediaTimer);
    mediaTimer = null;
  }

  $("#playpause").addEventListener("click", async () => {
    if (!started) {
      await browser.runtime.sendMessage({ type: "media:ensure" });
      started = true;
    }
    const s = await browser.runtime.sendMessage({ type: "media:command", cmd: "playpause" });
    if (s) {
      playing = !!s.playing;
      playIcon.innerHTML = playing ? PAUSE_PATH : PLAY_PATH;
    }
  });

  document.querySelectorAll("[data-cmd]").forEach((button) => {
    const cmd = button.getAttribute("data-cmd");
    if (cmd === "playpause") return;
    button.addEventListener("click", async () => {
      await browser.runtime.sendMessage({ type: "media:command", cmd });
      pollMedia();
    });
  });

  document.querySelectorAll("[data-cmd]").forEach((b) => b.setAttribute("aria-label", b.title));

  $("#btn-settings").addEventListener("click", () => browser.runtime.openOptionsPage());

  $("#btn-close").addEventListener("click", async () => {
    try {
      await browser.sidebarAction.close();
    } catch (e) {
      window.close();
    }
  });

  /* ---------- Eigene Seite hinzufügen ---------- */

  const dialog = $("#add-dialog");

  $("#btn-add").addEventListener("click", () => {
    $("#add-name").value = "";
    $("#add-url").value = "";
    dialog.showModal();
    $("#add-name").focus();
  });

  $("#add-form").addEventListener("submit", async (event) => {
    if (event.submitter && event.submitter.value === "cancel") return;

    const name = $("#add-name").value.trim();
    const url = AegisUtil.safeUrl($("#add-url").value.trim());
    if (!name || !url) {
      event.preventDefault();
      alert("Bitte Name und eine gültige http(s)-Adresse eintragen.");
      return;
    }

    const existing = new Set(settings.apps.map((a) => a.name.toLowerCase()));
    let finalName = name;
    let n = 2;
    while (existing.has(finalName.toLowerCase())) finalName = name + " " + n++;

    const colors = ["#3b82f6", "#22d3ee", "#a855f7", "#f97316", "#ef4444", "#14b8a6"];
    const app = {
      id: "custom-" + Date.now().toString(36),
      name: finalName,
      url,
      letter: finalName[0].toUpperCase(),
      color: colors[Math.floor(Math.random() * colors.length)]
    };

    settings = await AegisPrefs.set({ apps: settings.apps.concat(app) });
    renderApps();
  });

  /* ---------- Start ---------- */

  (async () => {
    settings = await AegisPrefs.get();
    renderApps();
    startPolling();

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stopPolling();
      else startPolling();
    });

    browser.storage.onChanged.addListener((changes, area) => {
      if (area === "local" && changes.settings) {
        settings = AegisUtil.merge(AegisUtil.clone(AEGIS_DEFAULT), changes.settings.newValue || {});
        renderApps();
      }
    });
  })();
})();
