/* Aegis – einmalig das rote Nova-Theme der Developer Edition ersetzen.
   Danach bleibt die Theme-Wahl des Nutzers unangetastet. */

(async () => {
  try {
    const state = await browser.storage.local.get("themeFixed");
    if (state.themeFixed) return;

    const addons = await browser.management.getAll();
    const active = addons.find((a) => a.type === "theme" && a.enabled);

    if (active && active.id.startsWith("nova-")) {
      await browser.management.setEnabled("firefox-compact-dark@mozilla.org", true);
    }

    await browser.storage.local.set({ themeFixed: true });
  } catch (e) {
    // Beim nächsten Start erneut versuchen.
  }
})();
