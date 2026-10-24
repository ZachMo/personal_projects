// Builds the character card images from the green-screen art in zachbox/art.
//
//   node tools/build-cards.js            all cards
//   node tools/build-cards.js zach nikki some cards
//
// For each art/<id>.jpg (or .png) it writes three files to the game's cards folder:
//   <id>.webp      the portrait on its background color, 600 x 720
//   <id>-face.webp a square close-up of the head, for the small round icons
//   <id>-eyes.webp a strip with only the eyes, for picking a card before the game
//   <id>-sil.png   a solid black silhouette in the same pose, 400 x 480
//
// The figure is cut out by color: the green connected to the image edge is
// background, and so is any large enclosed patch of it (the gap between an arm
// and the body). Small green things inside the figure, like a sticker, stay.
// It does not touch cards.json; names and text live there.

const path = require('path');
const fs = require('fs');
const sharp = require('sharp');

const ROOT = path.join(__dirname, '..');
const ART = path.join(ROOT, 'art');
const OUT = path.join(ROOT, 'games', 'murder-dinner-party', 'cards');

// bg: the card's background color. face: the head's center and size, in the
// source image's own pixels, for the close-up. eyes: where the eyes sit in
// that close-up, as fractions across and down, for the eyes-only strip.
const CARDS = {
  zach: { bg: '#1f3f86', face: [470, 250, 470], eyes: [0.55, 0.5] },
  nikki: { bg: '#5d2b63', face: [505, 255, 420], eyes: [0.52, 0.56] },
  samantha: { bg: '#8a4b14', face: [470, 250, 400], eyes: [0.5, 0.58] },
  catherine: { bg: '#8a3b55', face: [470, 330, 540], eyes: [0.5, 0.62] },
  skot: { bg: '#24395a', face: [490, 370, 500], eyes: [0.55, 0.47] },
  nicole: { bg: '#17604b', face: [480, 360, 540], eyes: [0.48, 0.53] },
  steve: { bg: '#6e1f2c', face: [465, 300, 520], eyes: [0.53, 0.57] },
  brandon: { bg: '#3d2a73', face: [455, 430, 400], eyes: [0.5, 0.52] },
  stranger: { bg: '#1b4c55', face: [470, 220, 420], eyes: [0.5, 0.65] },
};

const W = 1200; // work at twice the final size, then scale down
const H = 1440;
const SIL_BG = [233, 223, 199]; // parchment, like the rest of the game

function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// How green a pixel is, beyond its red and blue.
const greenness = (r, g, b) => g - Math.max(r, b);

// Cut the figure out. Returns { rgba, w, h } with a soft alpha edge.
function cutOut(rgb, w, h) {
  const n = w * h;
  const LO = 45; // below this, never background
  const HI = 110; // above this, fully background
  const KEY_GREEN = 200; // the green screen itself is about 220; art greens stay under 185
  const cand = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const o = i * 3;
    if (greenness(rgb[o], rgb[o + 1], rgb[o + 2]) > LO) cand[i] = 1;
  }

  // Label the connected green patches. Keep as background the ones that touch
  // the edge or are big.
  const label = new Int32Array(n).fill(-1);
  const bg = new Uint8Array(n);
  const stack = new Int32Array(n);
  const BIG = Math.round(n * 0.002);
  for (let start = 0; start < n; start++) {
    if (!cand[start] || label[start] !== -1) continue;
    let top = 0;
    stack[top++] = start;
    label[start] = start;
    const members = [];
    let edge = false;
    let sumGreen = 0;
    let maxGreen = 0;
    while (top) {
      const i = stack[--top];
      members.push(i);
      const gr = greenness(rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]);
      sumGreen += gr;
      if (gr > maxGreen) maxGreen = gr;
      const x = i % w;
      const y = (i - x) / w;
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) edge = true;
      const nb = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1];
      for (const j of nb) {
        if (j >= 0 && cand[j] && label[j] === -1) { label[j] = start; stack[top++] = j; }
      }
    }
    // A small enclosed patch is background too if part of it is as green as the
    // screen itself. Green things in the art, like Steve's stickers, never get that green.
    const screenGreen = members.length > 40 && maxGreen > KEY_GREEN && sumGreen / members.length > 130;
    if (edge || members.length > BIG || screenGreen) for (const i of members) bg[i] = 1;
  }

  // Grow the background mask by 2 pixels: the zone where edge pixels pick up green.
  let near = bg;
  for (let pass = 0; pass < 2; pass++) {
    const next = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      if (near[i]) { next[i] = 1; continue; }
      const x = i % w;
      if ((x > 0 && near[i - 1]) || (x < w - 1 && near[i + 1]) || (i >= w && near[i - w]) || (i < n - w && near[i + w])) next[i] = 1;
    }
    near = next;
  }

  const rgba = Buffer.alloc(n * 4);
  for (let i = 0; i < n; i++) {
    let r = rgb[i * 3];
    let g = rgb[i * 3 + 1];
    let b = rgb[i * 3 + 2];
    let a = 255;
    if (near[i]) {
      const gr = greenness(r, g, b);
      if (bg[i]) a = gr >= HI ? 0 : gr <= LO ? 255 : Math.round(255 * (HI - gr) / (HI - LO));
      else if (gr > 0) a = Math.min(a, Math.round(255 * Math.min(1, (HI - gr) / (HI - LO + 40))));
      if (g > Math.max(r, b)) g = Math.max(r, b); // take the green cast off the edge
    }
    rgba[i * 4] = r;
    rgba[i * 4 + 1] = g;
    rgba[i * 4 + 2] = b;
    rgba[i * 4 + 3] = a;
  }
  return { rgba, w, h };
}

function bbox({ rgba, w, h }) {
  let x1 = w; let y1 = h; let x2 = -1; let y2 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (rgba[(y * w + x) * 4 + 3] > 128) {
        if (x < x1) x1 = x;
        if (x > x2) x2 = x;
        if (y < y1) y1 = y;
        if (y > y2) y2 = y;
      }
    }
  }
  return { x1, y1, x2, y2 };
}

function backgroundSvg(hex) {
  const [r, g, b] = hexRgb(hex);
  const dark = `rgb(${Math.round(r * 0.35)},${Math.round(g * 0.35)},${Math.round(b * 0.35)})`;
  const light = `rgb(${Math.min(255, Math.round(r * 1.35 + 30))},${Math.min(255, Math.round(g * 1.35 + 30))},${Math.min(255, Math.round(b * 1.35 + 30))})`;
  // A soft spotlight, a diamond wallpaper pattern, and a dark vignette.
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <defs>
      <radialGradient id="spot" cx="50%" cy="36%" r="75%">
        <stop offset="0" stop-color="${light}"/><stop offset=".55" stop-color="${hex}"/><stop offset="1" stop-color="${dark}"/>
      </radialGradient>
      <pattern id="paper" width="120" height="120" patternUnits="userSpaceOnUse">
        <path d="M60 6 L114 60 L60 114 L6 60 Z" fill="none" stroke="#ffffff" stroke-opacity=".07" stroke-width="4"/>
        <circle cx="60" cy="60" r="7" fill="#ffffff" fill-opacity=".07"/>
      </pattern>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#spot)"/>
    <rect width="${W}" height="${H}" fill="url(#paper)"/>
    <rect x="18" y="18" width="${W - 36}" height="${H - 36}" rx="28" fill="none" stroke="#d4af37" stroke-opacity=".55" stroke-width="6"/>
  </svg>`);
}

async function build(id) {
  const conf = CARDS[id];
  const src = ['jpg', 'jpeg', 'png', 'webp'].map((e) => path.join(ART, `${id}.${e}`)).find((f) => fs.existsSync(f));
  if (!conf || !src) throw new Error(`No art or settings for "${id}"`);

  const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const cut = cutOut(data, info.width, info.height);
  const box = bbox(cut);

  // Fit the figure in the card. A figure cut off at the bottom of its art
  // runs off the bottom of the card too; the rest stand on a small margin.
  const side = 70;
  const topM = 70;
  const bleed = box.y2 >= cut.h - 4;
  const bottom = bleed ? H : H - 50;
  const bw = box.x2 - box.x1 + 1;
  const bh = box.y2 - box.y1 + 1;
  const s = Math.min((W - 2 * side) / bw, (bottom - topM) / bh);
  const fw = Math.round(cut.w * s);
  const fh = Math.round(cut.h * s);
  const ox = Math.round(W / 2 - ((box.x1 + box.x2) / 2) * s);
  const oy = Math.round(bottom - (box.y2 + 1) * s);

  const figure = await sharp(cut.rgba, { raw: { width: cut.w, height: cut.h, channels: 4 } }).resize(fw, fh).png().toBuffer();
  // Place the figure on a transparent canvas the size of the card. Parts that
  // fall outside are cropped first, since composite needs the input inside.
  const left = Math.max(0, ox);
  const topY = Math.max(0, oy);
  const cropX = left - ox;
  const cropY = topY - oy;
  const cw = Math.min(fw - cropX, W - left);
  const ch = Math.min(fh - cropY, H - topY);
  const placed = await sharp(figure).extract({ left: cropX, top: cropY, width: cw, height: ch }).toBuffer();
  const layer = await sharp({ create: { width: W, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: placed, left, top: topY }]).png().toBuffer();

  // Portrait.
  const portrait = await sharp(backgroundSvg(conf.bg)).composite([{ input: layer }]).png().toBuffer();
  await sharp(portrait).resize(600, 720).webp({ quality: 86 }).toFile(path.join(OUT, `${id}.webp`));

  // Face close-up, cut from the same portrait.
  const [fx, fy, fs_] = conf.face;
  const size = Math.round(fs_ * s);
  let fl = Math.round(ox + fx * s - size / 2);
  let ft = Math.round(oy + fy * s - size / 2);
  fl = Math.max(0, Math.min(W - size, fl));
  ft = Math.max(0, Math.min(H - size, ft));
  await sharp(portrait).extract({ left: fl, top: ft, width: Math.min(size, W), height: Math.min(size, H) })
    .resize(256, 256).webp({ quality: 86 }).toFile(path.join(OUT, `${id}-face.webp`));

  // Eyes only: a 3:1 strip across the eyes, cut from the face close-up.
  const [ex, ey] = conf.eyes;
  const sw = Math.round(size * 0.78);
  const sh = Math.round(sw / 3);
  const sl = Math.max(0, Math.min(W - sw, Math.round(fl + ex * size - sw / 2)));
  const st = Math.max(0, Math.min(H - sh, Math.round(ft + ey * size - sh / 2)));
  await sharp(portrait).extract({ left: sl, top: st, width: sw, height: sh })
    .resize(480, 160).webp({ quality: 86 }).toFile(path.join(OUT, `${id}-eyes.webp`));

  // Silhouette: the figure's alpha, solid black on parchment.
  const alpha = await sharp(layer).extractChannel(3).raw().toBuffer();
  const sil = Buffer.alloc(W * H * 3);
  for (let i = 0; i < W * H; i++) {
    const a = alpha[i] / 255;
    for (let c = 0; c < 3; c++) sil[i * 3 + c] = Math.round(SIL_BG[c] * (1 - a) + 17 * a);
  }
  await sharp(sil, { raw: { width: W, height: H, channels: 3 } }).resize(400, 480)
    .png({ palette: true, colors: 16 }).toFile(path.join(OUT, `${id}-sil.png`));

  console.log(`${id}: done`);
}

(async () => {
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(CARDS);
  for (const id of ids) await build(id);
})().catch((err) => { console.error(err.message); process.exit(1); });
