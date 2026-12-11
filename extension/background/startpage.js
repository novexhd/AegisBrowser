/* Aegis – Startseite erzwingen.
   Firefox 163 zeigt den eingebauten neuen Tab trotz Override manchmal leer.
   Deshalb wird ein leerer neuer Tab durch die Aegis-Seite ersetzt. */

const AEGIS_HOME = browser.runtime.getURL("newtab/newtab.html");
const handling = new Set();

function isBlank(url) {
  return url === "about:newtab" || url === "about:blank" || url === "about:home";
}

function isBlankTab(tab) {
  const urls = [tab.url, tab.pendingUrl].filter((u) => typeof u === "string" && u.length > 0);
  if (urls.length === 0) return true;
  return urls.every(isBlank);
}

async function openHome(tab) {
  if (!tab || !tab.id || handling.has(tab.id)) return;
  if (!isBlankTab(tab)) return;

  handling.add(tab.id);
  try {
    await browser.tabs.create({ url: AEGIS_HOME, active: true, windowId: tab.windowId });
    await browser.tabs.remove(tab.id);
  } catch (e) {
    // Tab wurde schon geschlossen; nichts zu tun.
  } finally {
    handling.delete(tab.id);
  }
}

browser.tabs.onCreated.addListener((tab) => {
  setTimeout(() => openHome(tab), 50);
});

browser.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.url && isBlank(changeInfo.url)) openHome(tab);
});

browser.runtime.onStartup.addListener(async () => {
  const tabs = await browser.tabs.query({ active: true, currentWindow: true });
  if (tabs[0]) openHome(tabs[0]);
});
