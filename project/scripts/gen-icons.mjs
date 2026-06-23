// Generates PWA PNG icons with zero dependencies (pure Node + zlib).
// Draws the "Audio Pulse Ring" brand mark: concentric sky/orange rings around a
// glowing core on a navy field. Run: `npm run gen:icons`.

import zlib from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = resolve(__dirname, '../public/icons');

const NAVY = [27, 73, 101];
const NAVY_DARK = [26, 26, 46];
const SKY = [98, 182, 203];
const ORANGE = [244, 162, 97];
const WHITE = [255, 255, 255];

// ---- PNG encoding ----
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePNG(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter: none
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, y * stride + stride);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

// ---- drawing ----
function draw(size, { maskable }) {
  const buf = Buffer.alloc(size * size * 4);
  const cx = size / 2;
  const cy = size / 2;
  const scale = maskable ? 0.72 : 1; // keep design inside the maskable safe zone

  const set = (x, y, [r, g, b], a = 1) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    const i = (y * size + x) * 4;
    const ia = 1 - a;
    buf[i] = Math.round(buf[i] * ia + r * a);
    buf[i + 1] = Math.round(buf[i + 1] * ia + g * a);
    buf[i + 2] = Math.round(buf[i + 2] * ia + b * a);
    buf[i + 3] = Math.max(buf[i + 3], Math.round(255 * a));
  };

  // soft AA helper for a value vs an edge
  const edge = (d, e, soft = 1.5) => Math.max(0, Math.min(1, (e - d) / soft + 0.5));

  const cornerR = maskable ? 0 : size * 0.22;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // rounded-rect background (vertical navy gradient)
      let bgA = 1;
      if (cornerR > 0) {
        const dx = Math.max(cornerR - x, x - (size - 1 - cornerR), 0);
        const dy = Math.max(cornerR - y, y - (size - 1 - cornerR), 0);
        const dist = Math.hypot(dx, dy);
        bgA = edge(dist, cornerR);
      }
      if (bgA > 0) {
        const t = y / size;
        const bg = [
          Math.round(NAVY[0] * (1 - t) + NAVY_DARK[0] * t),
          Math.round(NAVY[1] * (1 - t) + NAVY_DARK[1] * t),
          Math.round(NAVY[2] * (1 - t) + NAVY_DARK[2] * t),
        ];
        set(x, y, bg, bgA);
      }

      const d = Math.hypot(x - cx, y - cy);

      // concentric rings
      const ring = (radius, thickness, color, alpha) => {
        const inner = radius - thickness / 2;
        const outer = radius + thickness / 2;
        const a = Math.min(edge(inner, d), edge(d, outer)) * alpha;
        if (a > 0) set(x, y, color, a);
      };
      ring(size * 0.4 * scale, size * 0.03, SKY, 0.45);
      ring(size * 0.31 * scale, size * 0.03, SKY, 0.7);
      ring(size * 0.31 * scale, size * 0.03, ORANGE, 0.0); // placeholder (kept readable)
      ring(size * 0.23 * scale, size * 0.028, ORANGE, 0.5);

      // glowing core
      const coreR = size * 0.16 * scale;
      const coreA = edge(d, coreR);
      if (coreA > 0) {
        const g = Math.max(0, 1 - d / coreR);
        const core = [
          Math.round(NAVY[0] * (1 - g) + SKY[0] * g),
          Math.round(NAVY[1] * (1 - g) + SKY[1] * g),
          Math.round(NAVY[2] * (1 - g) + SKY[2] * g),
        ];
        set(x, y, core, coreA);
      }

      // center dot
      const dotR = size * 0.055 * scale;
      const dotA = edge(d, dotR);
      if (dotA > 0) set(x, y, WHITE, dotA);
    }
  }
  return buf;
}

mkdirSync(OUT_DIR, { recursive: true });

const targets = [
  { name: 'icon-192.png', size: 192, maskable: false },
  { name: 'icon-512.png', size: 512, maskable: false },
  { name: 'maskable-512.png', size: 512, maskable: true },
];

for (const t of targets) {
  const png = encodePNG(t.size, t.size, draw(t.size, { maskable: t.maskable }));
  writeFileSync(resolve(OUT_DIR, t.name), png);
  console.log(`✓ ${t.name} (${png.length} bytes)`);
}
console.log('Done — icons written to public/icons/');
