/* Aegis – Einstellungen für Seiten (Sidebar, neuer Tab, Einstellungen). */

var AegisPrefs = (() => {
  const KEY = "settings";

  async function get() {
    const raw = await browser.storage.local.get(KEY);
    return AegisUtil.merge(AegisUtil.clone(AEGIS_DEFAULT), raw[KEY] || {});
  }

  async function set(patch) {
    const current = await get();
    const next = AegisUtil.merge(current, patch);
    await browser.storage.local.set({ [KEY]: next });
    return next;
  }

  async function reset() {
    await browser.storage.local.set({ [KEY]: AegisUtil.clone(AEGIS_DEFAULT) });
  }

  return { get, set, reset };
})();
