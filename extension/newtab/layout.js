/* Aegis – Raster der Startseite.
   Alle Karten sitzen in einem Raster aus 12 Spalten und 9 Zeilen. Im
   Bearbeitungsmodus greift man eine Karte und zieht sie auf ein Feld.
   Frei schweben geht nicht: die Karte rastet immer auf ein Feld ein. */

var AegisBoard = (() => {
  const COLS = 12;
  const ROWS = 9;

  const board = document.getElementById("board");
  const guides = document.getElementById("guides");

  let layout = null;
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

  function apply() {
    for (const el of cards()) {
      const pos = layout[el.dataset.card] || AEGIS_DEFAULT.layout[el.dataset.card];
      if (!pos) continue;
      el.style.gridColumn = pos.col + " / span " + pos.w;
      el.style.gridRow = pos.row + " / span " + pos.h;
    }
  }

  function buildGuides() {
    guides.textContent = "";
    for (let row = 1; row <= ROWS; row++) {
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
      cellH: (rect.height - gapY * (ROWS - 1)) / ROWS
    };
  }

  /* ---------- Ziehen ---------- */

  function start(event, el) {
    if (!editing || event.button !== 0) return;
    if (event.target.closest(".remove")) return;

    const id = el.dataset.card;
    const base = layout[id] || AEGIS_DEFAULT.layout[id];
    if (!base) return;

    event.preventDefault();
    drag = {
      el,
      id,
      x: event.clientX,
      y: event.clientY,
      base: { ...base },
      target: { ...base },
      moved: false
    };
    el.classList.add("lifting");
    try { el.setPointerCapture(event.pointerId); } catch (e) { /* Kein echter Zeiger. */ }
    markCells(drag.target);
  }

  function move(event) {
    if (!drag) return;
    const m = metrics();
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;

    if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 3) return;
    drag.moved = true;

    const maxCol = COLS - drag.base.w + 1;
    const maxRow = ROWS - drag.base.h + 1;
    const col = clamp(drag.base.col + Math.round(dx / (m.cellW + m.gapX)), 1, maxCol);
    const row = clamp(drag.base.row + Math.round(dy / (m.cellH + m.gapY)), 1, maxRow);

    drag.el.style.transform = "translate3d(" + dx + "px," + dy + "px,0) scale(1.015)";

    if (col !== drag.target.col || row !== drag.target.row) {
      drag.target = { ...drag.base, col, row };
      markCells(drag.target);
    }
  }

  async function end() {
    if (!drag) return;
    const { el, id, base, target, moved } = drag;
    drag = null;

    el.classList.remove("lifting");
    el.style.transform = "";
    markCells(null);

    if (moved && (base.col !== target.col || base.row !== target.row)) {
      layout = { ...layout, [id]: target };
      apply();
      await AegisPrefs.set({ layout });
    }
  }

  /* ---------- Modus ---------- */

  function setEdit(on) {
    editing = !!on;
    board.classList.toggle("edit", editing);
    if (editing) {
      layout = layout || defaultLayout();
      apply();
    } else {
      drag = null;
      markCells(null);
    }
  }

  async function reset() {
    layout = defaultLayout();
    apply();
    await AegisPrefs.set({ layout });
  }

  async function init(settings) {
    buildGuides();
    layout = (settings && settings.layout) || defaultLayout();
    apply();

    for (const el of cards()) {
      el.addEventListener("pointerdown", (event) => start(event, el));
    }
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    window.addEventListener("blur", end);

    browser.storage.onChanged.addListener((changes, area) => {
      if (area !== "local" || !changes.settings) return;
      const next = AegisUtil.normalize(changes.settings.newValue || {});
      layout = next.layout;
      if (!drag) apply();
    });
  }

  return { init, setEdit, reset, get editing() { return editing; } };
})();
