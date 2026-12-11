/* Aegis – Spotify-Seite: Titel, Cover und Knöpfe an Aegis melden.
   Die Medien-Infos kommen aus MediaSession. Das ist stabiler als das DOM. */

(() => {
  function metadata() {
    const session = navigator.mediaSession;
    const meta = session && session.metadata;
    return {
      title: (meta && meta.title) || document.title.replace(" - Web Player: Music for everyone", "") || "Spotify",
      artist: (meta && meta.artist) || "",
      art: meta && meta.artwork && meta.artwork.length ? meta.artwork[meta.artwork.length - 1].src : null,
      playing: !!(session && session.playbackState === "playing")
    };
  }

  function click(selectors, labels) {
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el) {
        el.click();
        return true;
      }
    }
    /* Ersatz: Knopf über die Beschriftung finden. */
    const buttons = document.querySelectorAll('button[aria-label], [role="button"][aria-label]');
    for (const el of buttons) {
      const label = (el.getAttribute("aria-label") || "").toLowerCase();
      if (labels.some((l) => label.indexOf(l) !== -1)) {
        el.click();
        return true;
      }
    }
    return false;
  }

  const playPause = ["[data-testid='control-button-playpause']", "[data-testid='control-button-pause']", "[data-testid='control-button-play']"];
  const next = ["[data-testid='control-button-skip-forward']"];
  const prev = ["[data-testid='control-button-skip-back']"];

  browser.runtime.onMessage.addListener((msg) => {
    if (!msg || msg.type !== "aegis:media:command") return undefined;

    let ok = false;
    if (msg.cmd === "playpause") ok = click(playPause, ["pause", "play", "wiedergabe"]);
    else if (msg.cmd === "next") ok = click(next, ["next", "weiter", "nächster"]);
    else if (msg.cmd === "prev") ok = click(prev, ["previous", "zurück", "vorheriger"]);

    return Promise.resolve({ ok, ...metadata() });
  });

  /* Nur auf Anfrage antworten, das spart Rechenzeit. */
  browser.runtime.onMessage.addListener((msg) => {
    if (!msg || msg.type !== "aegis:media:state") return undefined;
    const m = metadata();
    return Promise.resolve({
      ready: true,
      playing: m.playing,
      title: m.title,
      artist: m.artist,
      art: m.art,
      position: 0,
      duration: 0
    });
  });
})();
