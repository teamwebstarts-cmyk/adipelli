/**
 * Rasterize Figma MCP SVG exports in assets/images/purchase-history/ to PNG for React Native Image.
 */
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const DIR = path.join(__dirname, '../assets/images/purchase-history');

(async () => {
  const names = fs.readdirSync(DIR).filter((f) => f.endsWith('.svg'));
  for (const f of names) {
    const inp = path.join(DIR, f);
    const out = path.join(DIR, f.replace(/\.svg$/i, '.png'));
    const raw = fs.readFileSync(inp);
    await sharp(raw, { density: 360 }).png().toFile(out);
    console.log(`OK ${f} → ${path.basename(out)}`);
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
