/* Aegis – neue Tabs auf die Aegis-Seite holen.
   Firefox 163 zeichnet about:newtab trotz Override leer. Deshalb laden wir
   die Aegis-Seite im selben Tab nach. Es wird kein Tab geschlossen. */

const AEGIS_HOME = browser.runtime.getURL("newtab/newtab.html");

function isFirefoxNewTab(url) {
  return url === "about:newtab" || url === "about:home";
}

async function useAegis(tabId, url) {
  if (!isFirefoxNewTab(url)) return;
  try {
    await browser.tabs.update(tabId, { url: AEGIS_HOME });
  } catch (e) {
    /* Tab ist schon weiter oder geschlossen; nichts zu tun. */
  }
}

/* Neuer Tab per Strg+T oder Plus. */
browser.tabs.onCreated.addListener((tab) => {
  const url = tab.pendingUrl || tab.url || "";
  if (isFirefoxNewTab(url)) useAegis(tab.id, url);
});

/* Startseite oder ein Klick auf die Firefox-Startseite. */
browser.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.url && isFirefoxNewTab(changeInfo.url)) useAegis(tabId, changeInfo.url);
});
