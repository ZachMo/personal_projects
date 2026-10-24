// Cuts Gemini's weapon sheets into one picture per weapon.
//
//   node tools/slice-weapons.js          every sheet found in art/
//   node tools/slice-weapons.js 2 4      only sheets 2 and 4
//
// Each sheet is art/weapons-<n>.jpg (or .png or .webp): a 3 x 3 grid of
// weapons on a green background, in the order listed in art/gemini-prompts.md.
// Sheet 1 holds weapons 1 to 9 of content/weapons.json, sheet 2 holds 10 to
// 18, and so on. The script keys out the green, finds each weapon by which
// grid cell it sits in, and writes content/weapons/src/<id>.png with a clear
// background. Then it runs build-weapons, which makes the reveal picture and
// the pixelated glimpse from it.
//
// For testing: --in <dir> and --out <dir> change where sheets come from and
// where pictures go.

const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');
const sharp = require('sharp');

const ROOT = path.join(__dirname, '..');
const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i < 0 ? null : args.splice(i, 2)[1]; };
const TESTING = args.includes('--out');
const IN = opt('--in') || path.join(ROOT, 'art');
const OUT = opt('--out') || path.join(ROOT, 'games', 'murder-dinner-party', 'content', 'weapons', 'src');
const weapons = require(path.join(ROOT, 'games', 'murder-dinner-party', 'content', 'weapons.json'));

const PER_SHEET = 9;
const COLS = 3;
const SHEETS = Math.ceil(weapons.length / PER_SHEET);
const LO = 35; // greenness below this is never background
const HI = 95; // above this is fully background

const greenness = (r, g, b) => g - Math.max(r, b);

function sheetFile(n) {
  for (const ext of ['png', 'jpg', 'jpeg', 'webp']) {
    const f = path.join(IN, `weapons-${n}.${ext}`);
    if (fs.existsSync(f)) return f;
  }
  return null;
}

async function slice(n) {
  const file = sheetFile(n);
  if (!file) return 0;
  const items = weapons.slice((n - 1) * PER_SHEET, n * PER_SHEET);
  const rows = Math.ceil(items.length / COLS);
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const count = w * h;

  // Alpha from greenness, with the green spill pulled out of the edges.
  const rgba = Buffer.alloc(count * 4);
  const fg = new Uint8Array(count);
  for (let i = 0; i < count; i++) {
    let r = data[i * 3];
    let g = data[i * 3 + 1];
    const b = data[i * 3 + 2];
    const gr = greenness(r, g, b);
    const a = gr <= LO ? 255 : gr >= HI ? 0 : Math.round(255 * (HI - gr) / (HI - LO));
    if (gr > 0) g = Math.max(r, b); // despill
    rgba[i * 4] = r; rgba[i * 4 + 1] = g; rgba[i * 4 + 2] = b; rgba[i * 4 + 3] = a;
    if (a > 128) fg[i] = 1;
  }

  // Gemini often draws lines between the cells, a border, or a blank band
  // along one edge. No weapon runs unbroken across most of the sheet, so any
  // row or column that does is a grid line: clear it, and a little either side.
  // Find rows, then columns among the rows left, then rows again among the
  // columns left, so a blank band along one edge doesn't count twice.
  const lines = (len, across, at, skip) => {
    const out = [];
    const keep = [];
    for (let j = 0; j < across; j++) if (!skip.has(j)) keep.push(j);
    for (let i = 0; i < len; i++) {
      let run = 0;
      let best = 0;
      for (const j of keep) {
        run = fg[at(i, j)] ? run + 1 : 0;
        if (run > best) best = run;
      }
      if (best > keep.length * 0.6) out.push(i);
    }
    return out;
  };
  const byRow = (y, x) => y * w + x;
  const byCol = (x, y) => y * w + x;
  let lineRows = lines(h, w, byRow, new Set());
  const lineCols = lines(w, h, byCol, new Set(lineRows));
  lineRows = lines(h, w, byRow, new Set(lineCols));
  const clear = (i) => { fg[i] = 0; rgba[i * 4 + 3] = 0; };
  const SPREAD = 3;
  for (const y0 of lineRows) {
    for (let y = Math.max(0, y0 - SPREAD); y <= Math.min(h - 1, y0 + SPREAD); y++) for (let x = 0; x < w; x++) clear(y * w + x);
  }
  for (const x0 of lineCols) {
    for (let x = Math.max(0, x0 - SPREAD); x <= Math.min(w - 1, x0 + SPREAD); x++) for (let y = 0; y < h; y++) clear(y * w + x);
  }
  // The grid is what's left between the border lines (or blank bands).
  const rowSet = new Set(lineRows);
  const colSet = new Set(lineCols);
  let gy1 = 0; while (gy1 < h - 1 && rowSet.has(gy1)) gy1++;
  let gy2 = h - 1; while (gy2 > gy1 && rowSet.has(gy2)) gy2--;
  let gx1 = 0; while (gx1 < w - 1 && colSet.has(gx1)) gx1++;
  let gx2 = w - 1; while (gx2 > gx1 && colSet.has(gx2)) gx2--;
  const gw = gx2 - gx1 + 1;
  const gh = gy2 - gy1 + 1;

  // Find the solid shapes. Each one belongs to the grid cell its middle is in;
  // a weapon in several pieces (a bow and its string) ends up whole.
  const seen = new Uint8Array(count);
  const stack = new Int32Array(count);
  const minArea = count * 0.0004;
  const boxes = items.map(() => null);
  for (let start = 0; start < count; start++) {
    if (!fg[start] || seen[start]) continue;
    let top = 0;
    stack[top++] = start;
    seen[start] = 1;
    let area = 0; let sx = 0; let sy = 0;
    let x1 = w; let y1 = h; let x2 = 0; let y2 = 0;
    while (top) {
      const i = stack[--top];
      const x = i % w;
      const y = (i - x) / w;
      area++; sx += x; sy += y;
      if (x < x1) x1 = x; if (x > x2) x2 = x; if (y < y1) y1 = y; if (y > y2) y2 = y;
      for (const j of [i - 1, i + 1, i - w, i + w]) {
        if (j < 0 || j >= count || seen[j] || !fg[j]) continue;
        if ((j === i - 1 && x === 0) || (j === i + 1 && x === w - 1)) continue;
        seen[j] = 1;
        stack[top++] = j;
      }
    }
    if (area < minArea) continue;
    const col = Math.max(0, Math.min(COLS - 1, Math.floor((sx / area - gx1) / (gw / COLS))));
    const row = Math.max(0, Math.min(rows - 1, Math.floor((sy / area - gy1) / (gh / rows))));
    const k = row * COLS + col;
    if (k >= items.length) continue;
    const bx = boxes[k];
    boxes[k] = bx ? [Math.min(bx[0], x1), Math.min(bx[1], y1), Math.max(bx[2], x2), Math.max(bx[3], y2)] : [x1, y1, x2, y2];
  }

  const full = sharp(rgba, { raw: { width: w, height: h, channels: 4 } });
  const png = await full.png().toBuffer();
  fs.mkdirSync(OUT, { recursive: true });
  let made = 0;
  for (let k = 0; k < items.length; k++) {
    const bx = boxes[k];
    if (!bx) { console.warn(`  sheet ${n}: nothing found in slot ${k + 1} (${items[k].name})`); continue; }
    const pad = 6;
    const left = Math.max(0, bx[0] - pad);
    const top = Math.max(0, bx[1] - pad);
    const width = Math.min(w, bx[2] + pad + 1) - left;
    const height = Math.min(h, bx[3] + pad + 1) - top;
    await sharp(png).extract({ left, top, width, height }).png().toFile(path.join(OUT, `${items[k].id}.png`));
    made++;
  }
  console.log(`sheet ${n}: ${made} of ${items.length} weapons cut out`);
  return made;
}

(async () => {
  const which = args.length ? args.map(Number) : Array.from({ length: SHEETS }, (_, i) => i + 1);
  let total = 0;
  for (const n of which) total += await slice(n);
  if (!total) {
    console.log('No weapon sheets found. Make them with the weapon prompts in art/gemini-prompts.md.');
    return;
  }
  if (!TESTING) {
    execFileSync('node', [path.join(__dirname, 'build-weapons.js')], { stdio: 'inherit' });
  }
})().catch((err) => { console.error(err.message); process.exit(1); });
