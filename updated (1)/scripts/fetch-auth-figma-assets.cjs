/**
 * Download raster icons/decor from Figma MCP asset URLs (Webstart auth frames).
 * Run: node scripts/fetch-auth-figma-assets.cjs
 *
 * Source node 101:693 Sign up — shared glyphs match the linked auth screens.
 * Post-process with sharp for crisp @3x display sizes.
 */
const fs = require('fs');
const path = require('path');
const https = require('https');
const sharp = require('sharp');

const OUT = path.join(__dirname, '../assets/images/auth');

/** @type {{ file: string; url: string; width?: number; height?: number }[]} */
const JOBS = [
  {
    file: 'back-chevron.png',
    url: 'https://www.figma.com/api/mcp/asset/fe47a305-f915-4de0-80a8-114a0c1660fe',
    width: 69,
  },
  {
    file: 'icon-person.png',
    url: 'https://www.figma.com/api/mcp/asset/ccb6cb61-9f6f-41b5-b8e9-2d5b1db4f741',
    width: 72,
  },
  {
    file: 'icon-envelope.png',
    url: 'https://www.figma.com/api/mcp/asset/83de971a-cdc4-4596-96e4-63ddb70ff38d',
    width: 72,
  },
  {
    file: 'icon-lock.png',
    url: 'https://www.figma.com/api/mcp/asset/fc3c069e-8749-4a7e-9678-5cbcd3db1213',
    width: 72,
  },
  {
    file: 'icon-eye.png',
    url: 'https://www.figma.com/api/mcp/asset/e546da80-9f70-44a0-9102-08f3526aa349',
    width: 60,
  },
  {
    file: 'icon-google.png',
    url: 'https://www.figma.com/api/mcp/asset/2e83fe2e-d004-4bb9-bf9d-130d85a180b0',
    width: 72,
  },
  {
    file: 'line-or-divider.png',
    url: 'https://www.figma.com/api/mcp/asset/9403c543-9087-4bf5-b937-3656c1443f58',
    width: 336,
  },
  {
    file: 'header-ellipse-deco.png',
    url: 'https://www.figma.com/api/mcp/asset/65b17393-69cb-4cce-a20c-c72bde8e1478',
    width: 550,
  },
  {
    file: 'header-accent-mask.png',
    url: 'https://www.figma.com/api/mcp/asset/69e56879-f41b-4675-8446-6f18048e09db',
    width: 272,
  },
  {
    file: 'header-accent-fill.png',
    url: 'https://www.figma.com/api/mcp/asset/3a1c7062-a3db-45df-b6a4-8059b34354ec',
    width: 272,
  },
  {
    file: 'body-gradient-mask.png',
    url: 'https://www.figma.com/api/mcp/asset/da371a9a-850c-45ed-b63b-fea113a03280',
    width: 1200,
  },
  {
    file: 'body-gradient-fill.png',
    url: 'https://www.figma.com/api/mcp/asset/f446450c-ead1-4b38-87f1-2bbd329eb757',
    width: 1200,
  },
  /** Figma 101:956 “sucess screen” — export @~3× for crisp phones */
  {
    file: 'reset-success-mask-top.png',
    url: 'https://www.figma.com/api/mcp/asset/6e6e12d9-57f7-44e9-abd9-65714b5ca196',
    width: 1284,
  },
  {
    file: 'reset-success-checkmark.png',
    url: 'https://www.figma.com/api/mcp/asset/fd86c6d4-0784-415c-ada0-fc7483ba23e1',
    width: 405,
  },
  {
    file: 'reset-success-back-vector.png',
    url: 'https://www.figma.com/api/mcp/asset/56073cd2-e83a-4ea7-a093-ef0051c58909',
    width: 60,
  },
  {
    file: 'reset-success-ellipse-tr.png',
    url: 'https://www.figma.com/api/mcp/asset/a6034a6d-810c-4f64-8d57-752593c47da2',
    width: 550,
  },
  {
    file: 'reset-success-ellipse-br.png',
    url: 'https://www.figma.com/api/mcp/asset/612cf0c0-2553-45f8-ad02-2a02b061f1b0',
    width: 550,
  },
];

function download(url) {
  return new Promise((resolve, reject) => {
    https
      .get(url, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          download(res.headers.location).then(resolve).catch(reject);
          return;
        }
        if (res.statusCode !== 200) {
          reject(new Error(`HTTP ${res.statusCode} for ${url}`));
          return;
        }
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => resolve(Buffer.concat(chunks)));
      })
      .on('error', reject);
  });
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  for (const job of JOBS) {
    const dest = path.join(OUT, job.file);
    try {
      let buf = await download(job.url);
      if (job.width) {
        buf = await sharp(buf)
          .resize(job.width, null, {
            fit: 'inside',
            withoutEnlargement: false,
            kernel: sharp.kernel.lanczos3,
          })
          .png()
          .toBuffer();
      }
      fs.writeFileSync(dest, buf);
      console.log('OK', job.file);
    } catch (e) {
      console.error('FAIL', job.file, e.message);
      process.exitCode = 1;
    }
  }
})();
