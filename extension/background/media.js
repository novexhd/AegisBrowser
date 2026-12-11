/* Aegis – Spotify-Tab verstecken und steuern.
   Der Tab bleibt geladen, deshalb läuft die Musik weiter. */

var AegisMedia = (() => {
  const HOST = "https://open.spotify.com/";

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function findTab() {
    const tabs = await browser.tabs.query({ url: "https://open.spotify.com/*" });
    return tabs.length ? tabs[0] : null;
  }

  async function send(tabId, msg, timeoutMs) {
    let timer;
    try {
      const answer = await Promise.race([
        browser.tabs.sendMessage(tabId, msg),
        new Promise((resolve) => { timer = setTimeout(() => resolve(null), timeoutMs || 2500); })
      ]);
      return answer || null;
    } catch (e) {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  /* Warten, bis die Seite fertig geladen ist. */
  async function waitLoaded(tabId, timeoutMs) {
    try {
      const current = await browser.tabs.get(tabId);
      if (current.status === "complete") return true;
    } catch (e) {
      return false;
    }

    const done = await Promise.race([
      new Promise((resolve) => {
        const listener = (id, info) => {
          if (id === tabId && info.status === "complete") {
            browser.tabs.onUpdated.removeListener(listener);
            resolve(true);
          }
        };
        browser.tabs.onUpdated.addListener(listener);
      }),
      sleep(timeoutMs || 15000).then(() => false)
    ]);
    return done;
  }

  async function ensure() {
    let tab = await findTab();
    if (!tab) {
      tab = await browser.tabs.create({ url: HOST, active: false });
      await waitLoaded(tab.id);
      await sleep(1200);
    } else if (tab.discarded) {
      await browser.tabs.reload(tab.id);
      await waitLoaded(tab.id);
      await sleep(1200);
    }

    /* Nach dem Start wieder verstecken, wenn so eingestellt. */
    const settings = await AegisStore.get();
    if (settings.media.hideSpotify) await hide(tab.id);

    return tab.id;
  }

  async function hide(tabId) {
    try {
      const tab = await browser.tabs.get(tabId);

      /* Der aktive Tab laesst sich nicht verstecken.
         Deshalb zuerst einen anderen Tab im Fenster aktivieren. */
      if (tab.active) {
        const tabs = await browser.tabs.query({ windowId: tab.windowId });
        const other = tabs.find((t) => t.id !== tabId && !t.hidden);
        if (other) await browser.tabs.update(other.id, { active: true });
      }

      await browser.tabs.hide([tabId]);
      return true;
    } catch (e) {
      return false;
    }
  }

  async function show(tabId) {
    try {
      await browser.tabs.show([tabId]);
      await browser.tabs.update(tabId, { active: true });
    } catch (e) {
      /* Tab ist vielleicht nicht versteckt. */
    }
  }

  async function state() {
    const tab = await findTab();
    if (!tab) {
      return { ready: false, exists: false, playing: false, title: "Spotify", artist: "", art: null };
    }
    const info = await send(tab.id, { type: "aegis:media:state" }, 2500);
    return {
      ready: !!info,
      exists: true,
      hidden: !!tab.hidden,
      audible: !!tab.audible,
      tabId: tab.id,
      playing: info ? !!info.playing : !!tab.audible,
      title: (info && info.title) || tab.title || "Spotify",
      artist: (info && info.artist) || "",
      art: (info && info.art) || null,
      position: (info && info.position) || 0,
      duration: (info && info.duration) || 0
    };
  }

  async function command(cmd) {
    let tab = await findTab();
    if (!tab) {
      const id = await ensure();
      tab = await browser.tabs.get(id);
    }
    const answer = await send(tab.id, { type: "aegis:media:command", cmd }, 3000);
    if (!answer) {
      /* Kein Skript im Tab: neu laden und noch einmal versuchen. */
      await browser.tabs.reload(tab.id);
      await waitLoaded(tab.id);
      await sleep(1500);
      await send(tab.id, { type: "aegis:media:command", cmd }, 3000);
    }
    return state();
  }

  /* Nach einem Neustart: vorhandene Spotify-Tabs wieder verstecken. */
  async function bootstrap() {
    const settings = await AegisStore.get();
    if (!settings.media.hideSpotify) return;
    const tabs = await browser.tabs.query({ url: "https://open.spotify.com/*" });
    for (const tab of tabs) {
      if (!tab.hidden) await hide(tab.id);
    }
  }

  return { ensure, hide, show, state, command, bootstrap, findTab };
})();
