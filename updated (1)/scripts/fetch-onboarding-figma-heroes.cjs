#!/usr/bin/env node
/**
 * Downloads full Figma MCP screenshot PNGs for the three Webstart onboarding frames
 * and writes `assets/images/onboarding/hero-screen-0{1..3}.png` (top **619 / 926** crop, 428 px wide).
 *
 * Get fresh URLs from Cursor Figma MCP tool `get_screenshot` for nodes:
 *   101:303, 101:348, 101:397 — file `mK7IzOwgQSAi7MZqIfXnqu`
 *
 * Usage:
 *   node scripts/fetch-onboarding-figma-heroes.cjs <url_screen1> <url_screen2> <url_screen3>
 */
'use strict';

const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const FIGMA_FRAME_W = 428;
const FIGMA_FRAME_H = 926;
const HERO_H = 619;

async function download(url, dest) {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`GET ${url.slice(0, 60)}… failed: ${res.status} ${res.statusText}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  await fs.promises.writeFile(dest, buf);
}

async function sliceHero(fullPath, outPath) {
  const meta = await sharp(fullPath).metadata();
  if (!meta.width || !meta.height) throw new Error(`No size: ${fullPath}`);
  const cropH = Math.round((HERO_H / FIGMA_FRAME_H) * meta.height);
  await sharp(fullPath)
    .extract({ left: 0, top: 0, width: meta.width, height: cropH })
    .resize(FIGMA_FRAME_W, HERO_H, { kernel: sharp.kernel.lanczos3, fit: 'fill' })
    .png({ compressionLevel: 9 })
    .toFile(outPath);
}

async function main() {
  const urls = process.argv.slice(2);
  if (urls.length !== 3) {
    console.error('Usage: node scripts/fetch-onboarding-figma-heroes.cjs <url1> <url2> <url3>');
    process.exit(1);
  }

  const tmp = path.join(__dirname, '..', '.tmp-onboarding-figma');
  const outDir = path.join(__dirname, '..', 'assets', 'images', 'onboarding');

  await fs.promises.mkdir(tmp, { recursive: true });
  await fs.promises.mkdir(outDir, { recursive: true });

  for (let i = 0; i < 3; i++) {
    const full = path.join(tmp, `full-${i + 1}.png`);
    const out = path.join(outDir, `hero-screen-0${i + 1}.png`);
    console.log(`Fetching ${i + 1}/3…`);
    await download(urls[i], full);
    await sliceHero(full, out);
    console.log(`Wrote ${path.relative(process.cwd(), out)}`);
  }

  console.log('Done.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
