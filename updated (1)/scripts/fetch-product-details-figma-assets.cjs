/**
 * Raster exports for Product Details (Figma frame 101:15173).
 * Run from repo root when online: node webstart-store/scripts/fetch-product-details-figma-assets.cjs
 *
 * Sources from Figma MCP get_design_context (node 101:15173): header flag group + divider line PNG.
 */
const fs = require('fs');
const path = require('path');
const https = require('https');

const OUT = path.join(__dirname, '../assets/images/product-details');

const JOBS = [
  {
    file: 'header-flag-figma.png',
    url: 'https://www.figma.com/api/mcp/asset/0de9dbc6-3b7b-495a-9cf4-6020afe943d4',
  },
  {
    file: 'divider-full-bleed.png',
    url: 'https://www.figma.com/api/mcp/asset/50f88c6f-3c14-4f39-a84b-029a06ed5e50',
  },
];

function download(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    https
      .get(url, (res) => {
        if (res.statusCode !== 200) {
          reject(new Error(`${url} → ${res.statusCode}`));
          return;
        }
        res.pipe(file);
        file.on('finish', () => file.close(resolve));
      })
      .on('error', (e) => {
        fs.unlink(dest, () => reject(e));
      });
  });
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  for (const { file, url } of JOBS) {
    const dest = path.join(OUT, file);
    console.log('→', dest);
    await download(url, dest);
  }
  console.log('Done.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
