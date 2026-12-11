/* Aegis – Gaming-Modus auf jeder Seite.
   Pausiert Videos und Ton, friert CSS-Animationen ein.
   Das Skript tut nur etwas, wenn Aegis es ausdrücklich einschaltet. */

(() => {
  if (location.host === "open.spotify.com") return;

  const STYLE_ID = "aegis-calm-style";
  let active = false;

  function apply(on) {
    active = on;

    if (on) {
      if (!document.getElementById(STYLE_ID)) {
        const style = document.createElement("style");
        style.id = STYLE_ID;
        style.textContent = `
          *, *::before, *::after {
            animation-play-state: paused !important;
            transition: none !important;
            scroll-behavior: auto !important;
          }`;
        (document.head || document.documentElement).appendChild(style);
      }
      document.querySelectorAll("video, audio").forEach((media) => {
        try {
          if (!media.paused) media.pause();
        } catch (e) { /* Einzelne Seiten erlauben das Pausieren nicht. */ }
      });
    } else {
      const style = document.getElementById(STYLE_ID);
      if (style) style.remove();
    }
  }

  browser.runtime.onMessage.addListener((msg) => {
    if (!msg || msg.type !== "aegis:calm:on" && msg.type !== "aegis:calm:off") return undefined;
    apply(msg.type === "aegis:calm:on");
    return Promise.resolve({ ok: true });
  });

  /* Nach einem Neustart: Zustand aus den Einstellungen übernehmen. */
  (async () => {
    try {
      const raw = await browser.storage.local.get("settings");
      const active = !!(raw.settings && raw.settings.gaming && raw.settings.gaming.active);
      if (active) apply(true);
    } catch (e) {
      /* Nichts zu tun. */
    }
  })();

  /* Neue Videos, die später starten, ebenfalls anhalten. */
  document.addEventListener("play", (event) => {
    if (!active) return;
    const media = event.target;
    if (media && media.tagName && /^(VIDEO|AUDIO)$/.test(media.tagName)) {
      try { media.pause(); } catch (e) { /* ignorieren */ }
    }
  }, true);
})();
