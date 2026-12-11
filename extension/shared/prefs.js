/* Aegis – Einstellungen für Seiten (Sidebar, neuer Tab, Einstellungen). */

var AegisPrefs = (() => {
  const KEY = "settings";

  async function get() {
    const raw = await browser.storage.local.get(KEY);
    return AegisUtil.normalize(raw[KEY]);
  }

  async function set(patch) {
    const current = await get();
    const next = AegisUtil.normalize(AegisUtil.merge(current, patch));
    await browser.storage.local.set({ [KEY]: next });
    return next;
  }

  async function reset() {
    const next = AegisUtil.clone(AEGIS_DEFAULT);
    await browser.storage.local.set({ [KEY]: next });
    return next;
  }

  return { get, set, reset };
})();
