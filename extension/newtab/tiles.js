/* Aegis – Kacheln auf dem neuen Tab.
   Verschieben mit Ziehen, Größe mit dem Knopf unten rechts. Alles wird gespeichert. */

var AegisTiles = (() => {
  const SIZES = [[1, 1], [2, 1], [2, 2], [1, 2]];
  const grid = document.getElementById("tiles");

  let settings = null;
  let dragIndex = null;

  function appById(id) {
    return (settings.apps || []).find((a) => a.id === id);
  }

  function createIcon(app) {
    const icon = document.createElement("span");
    icon.className = "tile-icon";
    icon.textContent = (app.letter || app.name[0] || "?").toUpperCase();
    icon.style.setProperty("--c", app.color || "#3b82f6");
    return icon;
  }

  function createTile(tile, index) {
    const app = appById(tile.app);
    if (!app) return null;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "tile";
    button.style.gridColumn = "span " + Math.min(4, Math.max(1, tile.w || 1));
    button.style.gridRow = "span " + Math.min(3, Math.max(1, tile.h || 1));
    button.style.setProperty("--c", app.color || "#3b82f6");
    button.draggable = true;
    button.dataset.index = String(index);
    button.title = app.name + " – " + app.url;

    const top = document.createElement("span");
    top.className = "tile-top";
    top.appendChild(createIcon(app));

    const resize = document.createElement("span");
    resize.className = "tile-resize";
    resize.title = "Größe ändern";
    resize.setAttribute("role", "button");
    resize.setAttribute("aria-label", "Größe ändern");
    resize.innerHTML =
      '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2">' +
      '<path d="M9 15l6-6M15 15h0M9 9h0"></path></svg>';
    resize.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      cycleSize(index);
    });
    top.appendChild(resize);

    const foot = document.createElement("span");
    foot.className = "tile-foot";
    const name = document.createElement("span");
    name.className = "tile-name";
    name.textContent = app.name;
    const host = document.createElement("span");
    host.className = "tile-host";
    try { host.textContent = new URL(app.url).host; } catch (e) { host.textContent = app.url; }
    foot.append(name, host);

    button.append(top, foot);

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
      document.querySelectorAll(".tile.drop-target").forEach((el) => el.classList.remove("drop-target"));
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

  async function cycleSize(index) {
    const tiles = settings.tiles.slice();
    const tile = { ...tiles[index] };
    const current = SIZES.findIndex(([w, h]) => w === (tile.w || 1) && h === (tile.h || 1));
    const [w, h] = SIZES[(current + 1) % SIZES.length];
    tile.w = w;
    tile.h = h;
    tiles[index] = tile;
    settings = await AegisPrefs.set({ tiles });
    render();
  }

  function render() {
    grid.textContent = "";
    settings.tiles.forEach((tile, index) => {
      const el = createTile(tile, index);
      if (el) grid.appendChild(el);
    });
  }

  async function init() {
    settings = await AegisPrefs.get();
    render();

    browser.storage.onChanged.addListener((changes, area) => {
      if (area === "local" && changes.settings) {
        settings = AegisUtil.merge(AegisUtil.clone(AEGIS_DEFAULT), changes.settings.newValue || {});
        render();
      }
    });
  }

  return { init, render, get settings() { return settings; } };
})();
