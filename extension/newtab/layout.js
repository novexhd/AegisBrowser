/* Aegis – Raster der Startseite.
   Alle Widgets sitzen in einem Raster aus 12 Spalten. Im Bearbeitungsmodus
   greift man ein Widget und zieht es auf Felder. Unten rechts zieht man die
   Größe, unten an der Kante nur die Höhe. Alles rastet auf Felder ein. */

var AegisBoard = (() => {
  const COLS = 12;
  const BASE_ROWS = 9;

  const MIN = AEGIS_MIN;

  const board = document.getElementById("board");
  const guides = document.getElementById("guides");

  let layout = null;
  let active = null;
  let rows = BASE_ROWS;
  let editing = false;
  let drag = null;

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function cards() {
    return Array.from(board.querySelectorAll("[data-card]"));
  }

  function defaultLayout() {
    return AegisUtil.clone(AEGIS_DEFAULT.layout);
  }

  /* ---------- Zeichnen ---------- */

  function neededRows() {
    let max = BASE_ROWS;
    for (const el of cards()) {
      const pos = layout[el.dataset.card];
      if (!pos || el.hidden) continue;
      max = Math.max(max, pos.row + pos.h - 1);
    }
    return max;
  }

  function setRows(count) {
    rows = clamp(count, BASE_ROWS, 40);
    const template = "repeat(" + rows + ", minmax(0, 1fr))";
    board.style.gridTemplateRows = template;
    guides.style.gridTemplateRows = template;
    if (guides.children.length !== rows * COLS) buildGuides();
  }

  function apply() {
    for (const el of cards()) {
      const pos = layout[el.dataset.card];
      if (!pos) continue;
      el.style.gridColumn = pos.col + " / span " + pos.w;
      el.style.gridRow = pos.row + " / span " + pos.h;
    }
    setRows(neededRows());
  }

  /* Sichtbare Widgets einblenden, entfernte ausblenden. */
  function paintWidgets() {
    for (const el of cards()) {
      const on = active.includes(el.dataset.card);
      el.hidden = !on;
      el.classList.toggle("off", !on);
    }
  }

  function buildGuides() {
    guides.textContent = "";
    for (let row = 1; row <= rows; row++) {
      for (let col = 1; col <= COLS; col++) {
        const cell = document.createElement("i");
        cell.style.gridColumn = String(col);
        cell.style.gridRow = String(row);
        cell.dataset.col = String(col);
        cell.dataset.row = String(row);
        guides.appendChild(cell);
      }
    }
  }

  function markCells(target) {
    for (const cell of guides.children) {
      const col = Number(cell.dataset.col);
      const row = Number(cell.dataset.row);
      const on =
        target &&
        col >= target.col && col < target.col + target.w &&
        row >= target.row && row < target.row + target.h;
      cell.classList.toggle("on", !!on);
    }
  }

  /* ---------- Maße ---------- */

  function metrics() {
    const rect = board.getBoundingClientRect();
    const style = getComputedStyle(board);
    const gapX = parseFloat(style.columnGap) || 12;
    const gapY = parseFloat(style.rowGap) || 12;
    return {
      left: rect.left,
      top: rect.top,
      gapX,
      gapY,
      cellW: (rect.width - gapX * (COLS - 1)) / COLS,
      cellH: (rect.height - gapY * (rows - 1)) / rows
    };
  }

  /* ---------- Ziehen ---------- */

  function start(event, el, mode) {
    if (!editing || event.button !== 0) return;
    const id = el.dataset.card;
    const base = layout[id];
    if (!base) return;

    event.preventDefault();
    drag = {
      el,
      id,
      mode: mode || "move",
      x: event.clientX,
      y: event.clientY,
      base: { ...base },
      target: { ...base },
      moved: false
    };
    el.classList.add("lifting");
    if (drag.mode === "resize") el.classList.add("resizing");
    try { el.setPointerCapture(event.pointerId); } catch (e) { /* Kein echter Zeiger. */ }
    markCells(drag.target);
  }

  /* Liegt das Feld frei? Die eigene Karte zählt nicht. */
  function isFree(box, skip) {
    for (const el of cards()) {
      const id = el.dataset.card;
      if (id === skip || el.hidden) continue;
      const pos = layout[id];
      if (pos && overlap(pos, box)) return false;
    }
    return true;
  }

  function trackMove(event) {
    const m = metrics();
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    const maxCol = COLS - drag.base.w + 1;
    const maxRow = rows - drag.base.h + 1;
    const col = clamp(drag.base.col + Math.round(dx / (m.cellW + m.gapX)), 1, maxCol);
    const row = clamp(drag.base.row + Math.round(dy / (m.cellH + m.gapY)), 1, maxRow);

    drag.el.style.transform = "translate3d(" + dx + "px," + dy + "px,0) scale(1.015)";
    if (col === drag.target.col && row === drag.target.row) return;
    if (!isFree({ ...drag.base, col, row }, drag.id)) return;
    drag.target = { ...drag.base, col, row };
    markCells(drag.target);
  }

  function trackResize(event, heightOnly) {
    const m = metrics();
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    const min = MIN[drag.id] || { w: 2, h: 1 };
    const maxW = COLS - drag.base.col + 1;
    const maxH = rows - drag.base.row + 1;

    const w = heightOnly
      ? drag.base.w
      : clamp(drag.base.w + Math.round(dx / (m.cellW + m.gapX)), min.w, maxW);
    const h = clamp(drag.base.h + Math.round(dy / (m.cellH + m.gapY)), min.h, maxH);

    if (w === drag.target.w && h === drag.target.h) return;
    if (!isFree({ ...drag.base, w, h }, drag.id)) return;
    drag.target = { ...drag.base, w, h };
    drag.el.style.gridColumn = drag.target.col + " / span " + w;
    drag.el.style.gridRow = drag.target.row + " / span " + h;
    markCells(drag.target);
  }

  function move(event) {
    if (!drag) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 3) return;
    drag.moved = true;

    if (drag.mode === "resize") trackResize(event, false);
    else if (drag.mode === "height") trackResize(event, true);
    else trackMove(event);
  }

  async function end() {
    if (!drag) return;
    const { el, id, base, target, moved } = drag;
    drag = null;

    el.classList.remove("lifting", "resizing");
    el.style.transform = "";
    markCells(null);

    const changed = moved && (
      base.col !== target.col || base.row !== target.row ||
      base.w !== target.w || base.h !== target.h
    );
    if (changed) {
      layout = { ...layout, [id]: target };
      apply();
      await AegisPrefs.set({ layout });
    } else {
      apply();
    }
  }

  /* ---------- Platz für neue Widgets ---------- */

  function overlap(a, b) {
    return a.col < b.col + b.w && b.col < a.col + a.w &&
      a.row < b.row + b.h && b.row < a.row + a.h;
  }

  function findSlot(w, h, skip) {
    const used = [];
    for (const el of cards()) {
      const id = el.dataset.card;
      if (id === skip || el.hidden) continue;
      const pos = layout[id];
      if (pos) used.push(pos);
    }
    for (let row = 1; row <= 40; row++) {
      for (let col = 1; col <= COLS - w + 1; col++) {
        const box = { col, row, w, h };
        if (!used.some((u) => overlap(u, box))) return box;
      }
    }
    return { col: 1, row: 1, w, h };
  }

  /* ---------- Modus ---------- */

  function setEdit(on) {
    editing = !!on;
    board.classList.toggle("edit", editing);
    if (editing) {
      apply();
    } else {
      drag = null;
      markCells(null);
      for (const el of cards()) {
        el.classList.remove("lifting", "resizing");
        el.style.transform = "";
      }
    }
  }

  async function reset() {
    layout = defaultLayout();
    active = AEGIS_WIDGETS_DEFAULT.slice();
    paintWidgets();
    apply();
    await AegisPrefs.set({ layout, widgets: active });
  }

  async function add(id) {
    if (active.includes(id)) return null;
    const meta = AEGIS_WIDGETS.find((w) => w.id === id);
    if (!meta) return null;

    active = active.concat(id);
    const pos = findSlot(meta.w, meta.h, id);
    layout = { ...layout, [id]: pos };
    paintWidgets();
    apply();
    return AegisPrefs.set({ widgets: active, layout });
  }

  async function remove(id) {
    active = active.filter((w) => w !== id);
    paintWidgets();
    if (editing) apply();
    return AegisPrefs.set({ widgets: active });
  }

  function sync(settings) {
    const next = AegisUtil.normalize(settings || {});
    layout = next.layout;
    active = next.widgets;
    paintWidgets();
    apply();
  }

  async function init(settings) {
    layout = (settings && settings.layout) || defaultLayout();
    active = (settings && settings.widgets) || AEGIS_WIDGETS_DEFAULT.slice();
    buildGuides();
    paintWidgets();
    apply();

    for (const el of cards()) {
      el.addEventListener("pointerdown", (event) => {
        if (event.target.closest(".card-grip") || event.target.closest(".card-grip-h")) return;
        if (event.target.closest(".remove")) return;
        start(event, el, "move");
      });

      const grip = document.createElement("span");
      grip.className = "card-grip";
      grip.title = "Größe ziehen";
      grip.addEventListener("pointerdown", (event) => { event.stopPropagation(); start(event, el, "resize"); });
      el.appendChild(grip);

      const gripH = document.createElement("span");
      gripH.className = "card-grip-h";
      gripH.title = "Höhe ziehen";
      gripH.addEventListener("pointerdown", (event) => { event.stopPropagation(); start(event, el, "height"); });
      el.appendChild(gripH);
    }

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    window.addEventListener("blur", end);

    browser.storage.onChanged.addListener((changes, area) => {
      if (area !== "local" || !changes.settings || drag) return;
      const next = AegisUtil.normalize(changes.settings.newValue || {});
      layout = next.layout;
      active = next.widgets;
      paintWidgets();
      apply();
    });
  }

  return {
    init, setEdit, reset, add, remove, sync,
    get editing() { return editing; }
  };
})();
