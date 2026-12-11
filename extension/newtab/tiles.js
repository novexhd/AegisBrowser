/* Aegis – Kacheln auf dem neuen Tab.
   Alle Kacheln sind gleich groß. Ziehen ändert die Reihenfolge, alles wird gespeichert. */

var AegisTiles = (() => {
  const grid = document.getElementById("tiles");
  let settings = null;
  let dragIndex = null;

  function appById(id) {
    return (settings.apps || []).find((a) => a.id === id);
  }

  function createTile(tile, index) {
    const app = appById(tile.app);
    if (!app) return null;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "tile";
    button.style.setProperty("--c", app.color || "#3b82f6");
    button.draggable = true;
    button.dataset.index = String(index);
    button.title = app.name;

    const icon = document.createElement("span");
    icon.className = "tile-icon";
    icon.textContent = (app.letter || app.name[0] || "?").toUpperCase();

    const foot = document.createElement("span");
    foot.className = "tile-foot";
    const name = document.createElement("span");
    name.className = "tile-name";
    name.textContent = app.name;
    const host = document.createElement("span");
    host.className = "tile-host";
    try { host.textContent = new URL(app.url).host; } catch (e) { host.textContent = app.url; }
    foot.append(name, host);

    button.append(icon, foot);

    button.addEventListener("click", () => {
      if (dragIndex !== null) return;
      location.href = app.url;
    });

    /* Ziehen und ablegen */
    button.addEventListener("dragstart", (event) => {
      dragIndex = index;
      button.classList.add("dragging");
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", String(index));
    });
    button.addEventListener("dragend", () => {
      dragIndex = null;
      button.classList.remove("dragging");
      grid.querySelectorAll(".drop-target").forEach((el) => el.classList.remove("drop-target"));
    });
    button.addEventListener("dragover", (event) => {
      event.preventDefault();
      button.classList.add("drop-target");
    });
    button.addEventListener("dragleave", () => button.classList.remove("drop-target"));
    button.addEventListener("drop", async (event) => {
      event.preventDefault();
      button.classList.remove("drop-target");
      if (dragIndex === null || dragIndex === index) return;
      await move(dragIndex, index);
    });

    return button;
  }

  async function move(from, to) {
    const tiles = settings.tiles.slice();
    const [item] = tiles.splice(from, 1);
    tiles.splice(to, 0, item);
    settings = await AegisPrefs.set({ tiles });
    render();
  }

  function render() {
    grid.textContent = "";
    (settings.tiles || []).forEach((tile, index) => {
      const el = createTile(tile, index);
      if (el) grid.appendChild(el);
    });
  }

  async function init() {
    settings = await AegisPrefs.get();
    render();

    browser.storage.onChanged.addListener((changes, area) => {
      if (area === "local" && changes.settings) {
        settings = AegisUtil.normalize(changes.settings.newValue || {});
        render();
      }
    });
  }

  return { init, render, get settings() { return settings; } };
})();
