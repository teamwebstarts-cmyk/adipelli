/**
 * Figma MCP often saves SVG markup as *.png — rasterize for React Native Image.
 * Only touches files in assets/images/inventory/ (not figma-mcp/).
 */
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const DIR = path.join(__dirname, '../assets/images/inventory');

/** Keep as-is (already binary PNG / large refs). */
const SKIP = new Set([
  'fab.png',
  'inventory-fab.png',
  'full-frame-reference.png',
  'inventory-screen-figma.png',
  'product-thumb.png',
  'search-field.png',
]);

function isPng(buf) {
  return buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
}

async function convert(file) {
  const full = path.join(DIR, file);
  const raw = fs.readFileSync(full);
  if (isPng(raw)) return null;

  const start = raw.slice(0, 120).toString('utf8').trimStart();
  if (!start.startsWith('<svg') && !start.startsWith('<?xml')) return null;

  const tmp = full.replace(/\.png$/, '.tmp.png');
  await sharp(raw, { density: 360 }).png().toFile(tmp);

  const svgBackup = full.replace(/\.png$/, '.svg');
  fs.renameSync(full, svgBackup);
  fs.renameSync(tmp, full);

  return svgBackup;
}

(async () => {
  const names = fs
    .readdirSync(DIR)
    .filter((f) => f.endsWith('.png') && !f.includes('/'));

  for (const f of names) {
    if (SKIP.has(f)) continue;
    if (f.startsWith('card-')) continue;
    try {
      const bak = await convert(f);
      if (bak) console.log(`OK ${f} → ${path.basename(bak)} + PNG`);
    } catch (e) {
      console.error(`FAIL ${f}`, e.message);
      process.exitCode = 1;
    }
  }
})();
