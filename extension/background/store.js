/* Aegis – Einstellungen im Hintergrund lesen und schreiben. */

var AegisStore = (() => {
  const KEY = "settings";
  let cache = null;

  async function get() {
    if (cache) return cache;
    const raw = await browser.storage.local.get(KEY);
    cache = AegisUtil.merge(AegisUtil.clone(AEGIS_DEFAULT), raw[KEY] || {});
    return cache;
  }

  async function set(patch) {
    const current = await get();
    const next = AegisUtil.merge(current, patch);
    cache = next;
    await browser.storage.local.set({ [KEY]: next });
    return next;
  }

  async function reset() {
    cache = AegisUtil.clone(AEGIS_DEFAULT);
    await browser.storage.local.set({ [KEY]: cache });
    return cache;
  }

  /* Ändert eine Seite die Einstellungen, Cache verwerfen. */
  browser.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes[KEY]) cache = null;
  });

  return { get, set, reset };
})();
