/**
 * One PNG: help circle + ? mark with fixed pixel alignment (avoids RN overlay drift).
 */
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const OUT = path.join(__dirname, '../assets/images/inventory/icon-help-composite.png');
/** Upward tweak — ? Has more ink below midpoint in its viewBox */
const EXTRA_UP_PX = 2;

(async () => {
  const dir = path.join(__dirname, '../assets/images/inventory');
  const basePath = path.join(dir, 'icon-help-circle.png');
  const markPath = path.join(dir, 'icon-help-mark.png');

  const { width: w, height: h } = await sharp(basePath).metadata();
  const markBuf = await sharp(markPath).ensureAlpha().png().toBuffer();
  const { width: mw, height: mh } = await sharp(markBuf).metadata();
  const left = Math.round((w - mw) / 2);
  const top = Math.round((h - mh) / 2) - EXTRA_UP_PX;

  await sharp(fs.readFileSync(basePath))
    .ensureAlpha()
    .composite([{ input: markBuf, left, top }])
    .png()
    .toFile(OUT);

  console.log('Wrote', OUT, `@ ${left},${top} on ${w}×${h}`);
})();
