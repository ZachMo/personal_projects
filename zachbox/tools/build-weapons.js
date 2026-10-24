// Renders the weapon images for Murder Dinner Party.
//
//   node tools/build-weapons.js
//
// For each weapon in content/weapons.json it writes two files to content/weapons/:
//   <id>.png        the clear picture, shown at the reveal
//   <id>-blur.png   a tiny pixelated version, all that witnesses get to see
//
// The art comes from content/weapons/src/<id>.png, .jpg or .svg if that file
// exists, and otherwise from the drawings in tools/weapon-art.js. Both files
// live in content/, which the server never serves directly.

const path = require('path');
const fs = require('fs');
const sharp = require('sharp');
const { ART } = require('./weapon-art');

const CONTENT = path.join(__dirname, '..', 'games', 'murder-dinner-party', 'content');
const OUT = path.join(CONTENT, 'weapons');
const SRC = path.join(OUT, 'src');
const weapons = require(path.join(CONTENT, 'weapons.json'));

// How many pixels across the blurred version is. Lower is harder to recognize.
const BLUR_SIZE = 11;
const PARCHMENT = { r: 233, g: 223, b: 199 };

function svgFor(body) {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 256 256">
    <g stroke="#1a1208" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`);
}

async function source(id) {
  for (const ext of ['png', 'jpg', 'jpeg', 'webp', 'svg']) {
    const f = path.join(SRC, `${id}.${ext}`);
    if (fs.existsSync(f)) return fs.readFileSync(f);
  }
  if (!ART[id]) throw new Error(`No art for weapon "${id}". Add it to tools/weapon-art.js or content/weapons/src/.`);
  return svgFor(ART[id]);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  for (const { id } of weapons) {
    const img = await sharp(await source(id)).resize(320, 320, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
    await sharp(img).png({ compressionLevel: 9 }).toFile(path.join(OUT, `${id}.png`));
    // Flatten onto parchment first, so the edges blend into the background.
    await sharp(img).flatten({ background: PARCHMENT }).resize(BLUR_SIZE, BLUR_SIZE, { kernel: 'cubic' })
      .png().toFile(path.join(OUT, `${id}-blur.png`));
  }
  console.log(`${weapons.length} weapons built.`);
})().catch((err) => { console.error(err.message); process.exit(1); });
