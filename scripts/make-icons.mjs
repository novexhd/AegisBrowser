/*
 * Aegis – Icons erzeugen.
 * Aufruf:  node scripts/make-icons.mjs
 * Ergebnis: extension/icons/*.png, assets/icon-512.png, assets/aegis.ico
 *
 * Kein externes Paket: PNG und ICO werden hier direkt geschrieben.
 */

import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SIZES = [16, 32, 48, 96, 128, 256, 512];

/* ---------- PNG schreiben ---------- */

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function encodePng(size, rgba) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8;   // Bittiefe
  header[9] = 6;   // RGBA
  header[10] = 0;
  header[11] = 0;
  header[12] = 0;

  const stride = size * 4;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (stride + 1)] = 0; // Filter: keiner
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0))
  ]);
}

/* ---------- Zeichnen ---------- */

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* Schild: flache Oberseite mit runden Ecken, Spitze unten. */
function insideShield(x, y) {
  const TOP = -0.90;
  const SIDE = 0.74;
  const CORNER = -0.70;
  const R = 0.20;
  const POINT = 0.92;

  if (y < TOP || y > POINT) return false;

  if (y < CORNER) {
    /* Runde obere Ecken. */
    if (Math.abs(x) <= SIDE - R) return true;
    const cx = Math.sign(x) * (SIDE - R);
    const dx = x - cx;
    const dy = y - CORNER;
    return dx * dx + dy * dy <= R * R;
  }

  const t = (y - CORNER) / (POINT - CORNER);
  const half = SIDE * Math.sqrt(Math.max(0, 1 - t * t));
  return Math.abs(x) <= half;
}

/* Schlüsselloch im Schild. */
function insideKeyhole(x, y) {
  const r = 0.21;
  const cy = -0.16;
  if (x * x + (y - cy) * (y - cy) <= r * r) return true;
  if (y > cy && y < 0.40) {
    const half = 0.055 + (y - cy) * 0.16;
    return Math.abs(x) <= half;
  }
  return false;
}

function mix(a, b, t) {
  return a + (b - a) * t;
}

function render(size) {
  const SS = 4;
  const out = Buffer.alloc(size * size * 4);

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let cover = 0;
      let hole = 0;

      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const x = ((px + (sx + 0.5) / SS) / size) * 2 - 1;
          const y = ((py + (sy + 0.5) / SS) / size) * 2 - 1;
          if (insideShield(x, y)) {
            cover++;
            if (insideKeyhole(x, y)) hole++;
          }
        }
      }

      const total = SS * SS;
      const a = cover / total;
      if (a === 0) continue;

      const nx = (px / size) * 2 - 1;
      const ny = (py / size) * 2 - 1;

      /* Verlauf: Cyan oben, Indigo unten. */
      const t = clamp((ny + 1) / 2, 0, 1);
      let r = mix(42, 91, t);
      let g = mix(212, 91, t);
      let b = mix(255, 255, t);

      /* Leichter Glanz oben links. */
      const gloss = clamp(0.22 - (nx * 0.5 + ny * 0.7) * 0.22, 0, 0.22);
      r = mix(r, 255, gloss);
      g = mix(g, 255, gloss);
      b = mix(b, 255, gloss);

      /* Schlüsselloch weiß. */
      const h = hole / total;
      r = mix(r, 255, h * 0.95);
      g = mix(g, 255, h * 0.95);
      b = mix(b, 255, h * 0.95);

      const i = (py * size + px) * 4;
      out[i] = Math.round(r);
      out[i + 1] = Math.round(g);
      out[i + 2] = Math.round(b);
      out[i + 3] = Math.round(a * 255);
    }
  }

  return out;
}

/* ---------- ICO schreiben ---------- */

function encodeIco(entries) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(entries.length, 4);

  const table = Buffer.alloc(16 * entries.length);
  let offset = 6 + table.length;

  entries.forEach((entry, i) => {
    const p = i * 16;
    table[p] = entry.size >= 256 ? 0 : entry.size;
    table[p + 1] = entry.size >= 256 ? 0 : entry.size;
    table[p + 2] = 0;
    table[p + 3] = 0;
    table.writeUInt16LE(1, p + 4);
    table.writeUInt16LE(32, p + 6);
    table.writeUInt32LE(entry.png.length, p + 8);
    table.writeUInt32LE(offset, p + 12);
    offset += entry.png.length;
  });

  return Buffer.concat([header, table, ...entries.map((e) => e.png)]);
}

/* ---------- Start ---------- */

mkdirSync(join(ROOT, "extension/icons"), { recursive: true });
mkdirSync(join(ROOT, "assets"), { recursive: true });

const pngs = new Map();
for (const size of SIZES) {
  const png = encodePng(size, render(size));
  pngs.set(size, png);
  if (size === 512) writeFileSync(join(ROOT, "assets/icon-512.png"), png);
  if (size !== 512) writeFileSync(join(ROOT, `extension/icons/aegis-${size}.png`), png);
}

const ico = encodeIco([16, 32, 48, 256].map((size) => ({ size, png: pngs.get(size) })));
writeFileSync(join(ROOT, "assets/aegis.ico"), ico);

console.log("Icons erzeugt:", SIZES.join(", "), "+ assets/aegis.ico");
