/* Aegis – Widgets auf dem neuen Tab: Spotify, Server, Hintergrund. */

var AegisMediaWidget = (() => {
  const art = document.getElementById("m-art");
  const title = document.getElementById("m-title");
  const artist = document.getElementById("m-artist");
  const stateText = document.getElementById("m-state-text");
  const stateBadge = document.getElementById("m-state");
  const playIcon = document.getElementById("m-pp-icon");
  const playBtn = document.getElementById("m-playpause");

  const PLAY = '<path d="M8 5v14l11-7z"></path>';
  const PAUSE = '<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"></path>';

  let timer = null;
  let playing = false;

  function paint(s) {
    playing = !!s.playing;
    title.textContent = s.title || "Nicht gestartet";
    artist.textContent = s.artist || (s.exists ? "Spotify" : "Klick auf Play startet Spotify.");
    if (s.art) { art.src = s.art; art.classList.add("ready"); }
    else { art.removeAttribute("src"); art.classList.remove("ready"); }

    playIcon.innerHTML = playing ? PAUSE : PLAY;
    playBtn.title = playing ? "Pause" : "Play";

    stateBadge.className = "badge " + (s.exists ? (s.ready ? "ok" : "warn") : "");
    stateText.textContent = !s.exists ? "nicht gestartet" : !s.ready ? "lädt" : s.hidden ? "versteckt" : "im Tab";
  }

  async function poll() {
    try {
      const s = await browser.runtime.sendMessage({ type: "media:state" });
      if (s) paint(s);
    } catch (e) { /* Hintergrund schläft noch. */ }
  }

  function start() {
    if (timer) return;
    poll();
    timer = setInterval(poll, 1500);
  }

  function stop() {
    clearInterval(timer);
    timer = null;
  }

  document.querySelectorAll("[data-cmd]").forEach((button) => {
    button.addEventListener("click", async () => {
      const cmd = button.getAttribute("data-cmd");
      if (cmd === "playpause") await browser.runtime.sendMessage({ type: "media:ensure" });
      const s = await browser.runtime.sendMessage({ type: "media:command", cmd });
      if (s && s.title) paint(s);
      else poll();
    });
  });

  document.getElementById("m-open").addEventListener("click", () => {
    browser.runtime.sendMessage({ type: "media:show" });
  });

  return { start, stop };
})();

var AegisServerWidget = (() => {
  const card = document.getElementById("server-card");
  const badge = document.getElementById("srv-state");
  const badgeText = document.getElementById("srv-state-text");
  const note = document.getElementById("srv-note");
  const host = document.getElementById("srv-host");

  const els = {
    cpu: document.getElementById("srv-cpu"),
    cpuBar: document.getElementById("srv-cpu-bar"),
    mem: document.getElementById("srv-mem"),
    memBar: document.getElementById("srv-mem-bar"),
    disk: document.getElementById("srv-disk"),
    diskBar: document.getElementById("srv-disk-bar"),
    temp: document.getElementById("srv-temp"),
    uptime: document.getElementById("srv-uptime"),
    net: document.getElementById("srv-net")
  };

  let timer = null;
  let interval = 10;

  function setBar(el, percent) {
    const p = Math.max(0, Math.min(100, percent || 0));
    el.style.width = p + "%";
    el.parentElement.classList.toggle("hot", p >= 85);
  }

  function paint(res) {
    const d = res && res.data;
    const online = !!(res && res.ok);

    card.classList.toggle("offline", !online);
    badge.className = "badge " + (online ? "ok" : "bad");
    badgeText.textContent = online ? "online" : "offline";

    if (!d) {
      host.textContent = "Noch keine Verbindung";
      note.textContent = res && res.error ? res.error : "Glances nicht eingerichtet";
      return;
    }

    host.textContent = (d.host || "CasaOS") + (d.os ? " · " + d.os : "");
    els.cpu.textContent = Math.round(d.cpu) + " %";
    setBar(els.cpuBar, d.cpu);

    els.mem.textContent = Math.round(d.mem.percent) + " %";
    setBar(els.memBar, d.mem.percent);
    els.mem.title = AegisUtil.bytes(d.mem.used) + " von " + AegisUtil.bytes(d.mem.total);

    if (d.disk) {
      els.disk.textContent = Math.round(d.disk.percent) + " %";
      setBar(els.diskBar, d.disk.percent);
      els.disk.title = AegisUtil.bytes(d.disk.used) + " von " + AegisUtil.bytes(d.disk.total) + " (" + (d.disk.mount || "") + ")";
    } else {
      els.disk.textContent = "–";
      setBar(els.diskBar, 0);
    }

    els.temp.textContent = d.temp ? Math.round(d.temp.value) + " °C" : "–";
    els.temp.title = d.temp ? d.temp.label : "Kein Sensor gefunden";
    els.uptime.textContent = d.uptime ? AegisUtil.uptime(d.uptime) : "–";
    els.uptime.title = d.uptime || "";
    /* Zwei Zeilen, damit der Wert auch in der schmalen Spalte passt. */
    if (d.net) {
      els.net.replaceChildren(
        document.createTextNode("↓ " + AegisUtil.rate(d.net.rx)),
        document.createElement("br"),
        document.createTextNode("↑ " + AegisUtil.rate(d.net.tx))
      );
      els.net.title = "Download " + AegisUtil.rate(d.net.rx) + " · Upload " + AegisUtil.rate(d.net.tx);
    } else {
      els.net.textContent = "–";
      els.net.title = "";
    }

    const ts = d.ts || Date.now();
    note.textContent = online
      ? (res.cached ? "Letzter Stand " + AegisUtil.ago(ts) : "Aktualisiert " + AegisUtil.ago(ts))
      : "Offline · letzter Stand " + AegisUtil.ago(ts);
  }

  async function refresh(force) {
    try {
      const res = await browser.runtime.sendMessage({ type: "glances:get", force: !!force });
      paint(res);
    } catch (e) {
      paint({ ok: false, error: "Hintergrund nicht erreichbar" });
    }
  }

  async function start() {
    const settings = await AegisPrefs.get();
    interval = Math.max(5, Number(settings.server.intervalSec) || 10);
    if (!settings.server.url) {
      paint({ ok: false, error: "Noch keine Server-Adresse" });
      note.textContent = "Adresse in den Einstellungen eintragen";
      return;
    }
    refresh(false);
    if (timer) clearInterval(timer);
    timer = setInterval(() => refresh(false), interval * 1000);
  }

  function stop() {
    clearInterval(timer);
    timer = null;
  }

  document.getElementById("srv-refresh").addEventListener("click", () => refresh(true));

  return { start, stop, refresh };
})();

var AegisBackdrop = (() => {
  const image = document.getElementById("bg-image");
  const video = document.getElementById("bg-video");
  const veil = document.getElementById("veil");
  let settings = null;

  function apply(background) {
    settings = background;
    const type = background.type || "gradient";

    image.classList.remove("ready");
    video.classList.remove("ready");
    video.pause();

    if (type === "image" && background.image) {
      image.src = background.image;
      image.classList.add("ready");
      veil.style.opacity = "";
    } else if (type === "video" && background.video) {
      video.src = background.video;
      video.classList.add("ready");
      const p = video.play();
      if (p && p.catch) p.catch(() => {});
      veil.style.opacity = "";
    }

    veil.classList.toggle("on", type !== "gradient");
    veil.style.background = "rgba(4, 7, 13, " + Math.min(80, Math.max(0, Number(background.dim) || 0)) / 100 + ")";
  }

  /* Video anhalten, wenn der Tab nicht sichtbar ist. */
  document.addEventListener("visibilitychange", () => {
    if (!settings || settings.type !== "video") return;
    if (document.hidden) video.pause();
    else video.play().catch(() => {});
  });

  return { apply };
})();
