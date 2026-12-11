/* Aegis – Hintergrund: Nachrichten, Knopf, Start, Gaming-Modus. */

(() => {
  /* Nachrichten von Sidebar, neuem Tab und Einstellungen. */
  browser.runtime.onMessage.addListener((msg) => {
    const type = msg && msg.type;

    if (type === "media:state") return AegisMedia.state();
    if (type === "media:command") return AegisMedia.command(msg.cmd);
    if (type === "media:ensure") return AegisMedia.ensure().then(() => AegisMedia.state());
    if (type === "media:hide") return AegisMedia.hide(msg.tabId).then((ok) => ({ ok }));
    if (type === "media:show") {
      return AegisMedia.ensure()
        .then((id) => AegisMedia.show(id))
        .then(() => ({ ok: true }));
    }

    if (type === "glances:get") return AegisGlances.fetchAll(!!msg.force);
    if (type === "glances:test") return AegisGlances.test(msg.server);

    if (type === "backup:create") return AegisBackup.create();
    if (type === "backup:restore") {
      return AegisBackup.restore(msg.data).catch((err) => ({ ok: false, error: String(err.message || err) }));
    }

    if (type === "gaming:run") return runGamingMode(!!msg.enable);
    if (type === "gaming:state") {
      return AegisStore.get().then((s) => ({ active: !!s.gaming.active }));
    }
    if (type === "settings:open") {
      browser.runtime.openOptionsPage();
      return Promise.resolve({ ok: true });
    }
    return Promise.resolve({ ok: false, error: "Unbekannte Nachricht: " + type });
  });

  /* Werkzeugleisten-Knopf öffnet und schließt die Seitenleiste. */
  browser.browserAction.onClicked.addListener(() => {
    browser.sidebarAction.toggle();
  });

  /* Beim Start: versteckten Spotify-Tab wiederherstellen. */
  async function bootstrap() {
    try {
      await AegisMedia.bootstrap();
    } catch (e) {
      /* Kein Spotify-Tab vorhanden. */
    }
  }

  browser.runtime.onStartup.addListener(bootstrap);
  browser.runtime.onInstalled.addListener(bootstrap);

  /* ------------------------------------------------------------------
     Gaming-Modus
     - ungenutzte Tabs entladen (audio bleibt aktiv)
     - Videos, Ton und CSS-Animationen auf allen Seiten anhalten
     - Spotify und der aktive Tab bleiben unberührt
     ------------------------------------------------------------------ */
  async function runGamingMode(enable) {
    await AegisStore.set({ gaming: { active: enable } });

    const tabs = await browser.tabs.query({});
    const spotify = await AegisMedia.findTab();
    const spotifyId = spotify ? spotify.id : -1;

    let discarded = 0;
    let calmed = 0;

    for (const tab of tabs) {
      if (!tab.id || tab.id === spotifyId) continue;
      if (tab.active || tab.pinned || tab.audible) continue;
      if (/^(about|moz-extension|chrome)/.test(tab.url || "")) continue;

      if (enable) {
        if (!tab.discarded) {
          try {
            await browser.tabs.discard(tab.id);
            discarded++;
          } catch (e) {
            /* Tab lässt sich gerade nicht entladen. */
          }
        }
      }

      try {
        const answer = await browser.tabs.sendMessage(tab.id, {
          type: enable ? "aegis:calm:on" : "aegis:calm:off"
        });
        if (answer && answer.ok) calmed++;
      } catch (e) {
        /* Kein Inhalts-Skript in diesem Tab. */
      }
    }

    return {
      ok: true,
      active: enable,
      discarded,
      calmed,
      tabs: tabs.length,
      kept: spotify ? ["Spotify"] : []
    };
  }

  bootstrap();
})();
