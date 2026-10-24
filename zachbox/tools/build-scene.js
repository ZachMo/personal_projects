// Builds the intro scene from art/scene.jpg (or .png or .webp), made in Gemini
// with the scene prompt in art/gemini-prompts.md.
//
//   node tools/build-scene.js
//
// Writes games/murder-dinner-party/host/scene.webp, 1920 wide. The host screen
// uses it when it exists, and a drawn placeholder when it doesn't.
const path = require('path');
const fs = require('fs');
const sharp = require('sharp');

const ROOT = path.join(__dirname, '..');
const src = ['jpg', 'jpeg', 'png', 'webp'].map((e) => path.join(ROOT, 'art', `scene.${e}`)).find((f) => fs.existsSync(f));
if (!src) {
  console.error('No art/scene.jpg found. Make one with the scene prompt in art/gemini-prompts.md.');
  process.exit(1);
}
const out = path.join(ROOT, 'games', 'murder-dinner-party', 'host', 'scene.webp');
sharp(src).resize({ width: 1920, withoutEnlargement: true }).webp({ quality: 84 }).toFile(out)
  .then((i) => console.log(`scene.webp: ${i.width} x ${i.height}`));
