/* Aegis – Apps auf der Startseite.
   Jede App zeigt ihr eigenes Symbol. "Bearbeiten" schaltet das Verschieben ein. */

var AegisTiles = (() => {
  const grid = document.getElementById("tiles");
  let settings = null;
  let dragIndex = null;
  let editing = false;

  function appById(id) {
    return (settings.apps || []).find((a) => a.id === id);
  }

  /* Echtes App-Symbol laden. Wenn es fehlt, bleibt der Buchstabe. */
  function loadIcon(app, img, letter) {
    const src = AegisUtil.appIcon(app);
    if (!src) {
      letter.style.background = app.color || "#3b82f6";
      return;
    }
    if (app.mono) img.classList.add("mono");
    img.addEventListener("load", () => img.classList.add("ready"), { once: true });
    img.addEventListener("error", () => { img.remove(); letter.style.background = app.color || "#3b82f6"; }, { once: true });
    img.src = src;
  }

  function createTile(tile, index) {
    const app = appById(tile.app);
    if (!app) return null;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "tile";
    button.dataset.index = String(index);
    button.title = editing ? app.name + " verschieben" : app.name + " öffnen";
    button.draggable = editing;

    const wrap = document.createElement("span");
    wrap.className = "icon-wrap";

    const img = document.createElement("img");
    img.alt = "";
    const letter = document.createElement("span");
    letter.className = "letter";
    letter.textContent = (app.letter || app.name[0] || "?").toUpperCase();
    wrap.append(img, letter);
    loadIcon(app, img, letter);

    const name = document.createElement("span");
    name.className = "name";
    name.textContent = app.name;

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "remove";
    remove.textContent = "✕";
    remove.title = app.name + " ausblenden";
    remove.addEventListener("click", (event) => {
      event.stopPropagation();
      hide(index);
    });

    button.append(wrap, name, remove);

    button.addEventListener("click", () => {
      if (editing || dragIndex !== null) return;
      location.href = app.url;
    });

    button.addEventListener("dragstart", (event) => {
      if (!editing) return;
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
      if (!editing) return;
      event.preventDefault();
      button.classList.add("drop-target");
    });
    button.addEventListener("dragleave", () => button.classList.remove("drop-target"));
    button.addEventListener("drop", async (event) => {
      if (!editing) return;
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

  /* Kachel ausblenden. Der Dienst bleibt in den Einstellungen. */
  async function hide(index) {
    const tiles = settings.tiles.slice();
    tiles.splice(index, 1);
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

  function setEdit(on) {
    editing = !!on;
    grid.classList.toggle("edit", editing);
    render();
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

  return { init, render, setEdit, get editing() { return editing; } };
})();
