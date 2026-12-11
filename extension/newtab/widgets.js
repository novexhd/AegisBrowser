/* Aegis – Spotify und Server auf der Startseite. */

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
    timer = setInterval(poll, 4000);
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
    cpuRing: document.getElementById("srv-cpu-ring"),
    mem: document.getElementById("srv-mem"),
    memRing: document.getElementById("srv-mem-ring"),
    disk: document.getElementById("srv-disk"),
    diskBar: document.getElementById("srv-disk-bar"),
    temp: document.getElementById("srv-temp"),
    uptime: document.getElementById("srv-uptime"),
    net: document.getElementById("srv-net")
  };
  const ringCpu = document.getElementById("ring-cpu");
  const ringRam = document.getElementById("ring-ram");

  const LENGTH = 2 * Math.PI * 26;
  let timer = null;
  let interval = 10;

  /* Ring füllen: 0 % = leer, 100 % = voll. */
  function setRing(circle, box, percent) {
    const p = Math.max(0, Math.min(100, Number(percent) || 0));
    circle.style.strokeDashoffset = String(LENGTH * (1 - p / 100));
    if (box) box.classList.toggle("hot", p >= 85);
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
    setRing(els.cpuRing, ringCpu, d.cpu);

    els.mem.textContent = Math.round(d.mem.percent) + " %";
    setRing(els.memRing, ringRam, d.mem.percent);
    els.mem.title = AegisUtil.bytes(d.mem.used) + " von " + AegisUtil.bytes(d.mem.total);

    if (d.disk) {
      els.disk.textContent = Math.round(d.disk.percent) + " %";
      els.diskBar.style.width = Math.max(0, Math.min(100, d.disk.percent)) + "%";
      els.diskBar.parentElement.classList.toggle("hot", d.disk.percent >= 85);
      els.disk.title = AegisUtil.bytes(d.disk.used) + " von " + AegisUtil.bytes(d.disk.total);
    } else {
      els.disk.textContent = "–";
      els.diskBar.style.width = "0%";
    }

    els.temp.textContent = d.temp ? Math.round(d.temp.value) + " °C" : "–";
    els.temp.title = d.temp ? d.temp.label : "";
    els.uptime.textContent = d.uptime ? AegisUtil.uptime(d.uptime) : "–";
    els.uptime.title = d.uptime || "";

    if (d.net) {
      els.net.replaceChildren(
        document.createTextNode("↓ " + AegisUtil.rate(d.net.rx)),
        document.createElement("br"),
        document.createTextNode("↑ " + AegisUtil.rate(d.net.tx))
      );
    } else {
      els.net.textContent = "–";
    }

    const ts = d.ts || Date.now();
    note.textContent = online
      ? (res.cached ? "Stand " + AegisUtil.ago(ts) : "Aktualisiert " + AegisUtil.ago(ts))
      : "Offline · Stand " + AegisUtil.ago(ts);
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
    settings = background || {};
    const type = settings.type || "gradient";

    image.classList.remove("ready");
    video.classList.remove("ready");
    video.pause();

    if (type === "image" && settings.image) {
      image.src = settings.image;
      image.classList.add("ready");
    } else if (type === "video" && settings.video) {
      video.src = settings.video;
      video.classList.add("ready");
      const p = video.play();
      if (p && p.catch) p.catch(() => {});
    }

    veil.style.background = "rgba(8, 10, 22, " + Math.min(80, Math.max(0, Number(settings.dim) || 0)) / 100 + ")";
  }

  document.addEventListener("visibilitychange", () => {
    if (!settings || settings.type !== "video") return;
    if (document.hidden) video.pause();
    else video.play().catch(() => {});
  });

  return { apply };
})();
