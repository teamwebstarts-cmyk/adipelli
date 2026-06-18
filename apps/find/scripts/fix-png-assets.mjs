import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const assetsRoot = path.join(__dirname, '..', 'assets');

function isRealPng(buffer) {
  return (
    buffer.length >= 4 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  );
}

function preprocessSvg(content) {
  return content
    .replace(/var\(--[^,]+,\s*([^)]+)\)/g, '$1')
    .replace(/\bfill-opacity=/g, 'fillOpacity=')
    .replace(/\bstop-opacity=/g, 'stopOpacity=')
    .replace(/\bstroke-width=/g, 'strokeWidth=')
    .replace(/\bstroke-linecap=/g, 'strokeLinecap=')
    .replace(/\bstroke-linejoin=/g, 'strokeLinejoin=')
    .replace(/\bclip-path=/g, 'clipPath=')
    .replace(/\bclip-rule=/g, 'clipRule=');
}

function resolveBackBgSvg(filePath) {
  const candidates = [
    path.join(assetsRoot, 'icons', 'auth', 'sign-in', 'icon-back-bg.svg'),
    path.join(assetsRoot, 'icons', 'sign-in', 'icon-back-bg.svg'),
  ];
  return candidates.find((candidate) => fs.existsSync(candidate));
}

function isEmptySvg(svg) {
  return !/<(?:path|circle|rect|ellipse|polygon|polyline|line|image|text|use)\b/i.test(svg);
}

async function convertFile(filePath) {
  const buffer = fs.readFileSync(filePath);
  if (isRealPng(buffer)) {
    return { file: filePath, status: 'ok' };
  }

  const text = buffer.toString('utf8');
  const isSvg = text.trimStart().startsWith('<svg') || text.trimStart().startsWith('<?xml');
  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8;

  try {
    let input = buffer;

    if (isSvg) {
      let svg = preprocessSvg(text);
      if (filePath.endsWith(`${path.sep}icon-back.png`) && isEmptySvg(svg)) {
        const backBgPath = resolveBackBgSvg(filePath);
        if (backBgPath) {
          svg = preprocessSvg(fs.readFileSync(backBgPath, 'utf8'));
        }
      }
      input = Buffer.from(svg);
      const png = await sharp(input, { density: 300 }).png().toBuffer();
      fs.writeFileSync(filePath, png);
      return { file: filePath, status: 'converted-svg' };
    }

    if (isJpeg) {
      const png = await sharp(buffer).png().toBuffer();
      fs.writeFileSync(filePath, png);
      return { file: filePath, status: 'converted-jpeg' };
    }

    return { file: filePath, status: 'unknown-format' };
  } catch (error) {
    return {
      file: filePath,
      status: 'error',
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

async function main() {
  const pngFiles = [];

  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.png')) {
        pngFiles.push(fullPath);
      }
    }
  }

  walk(assetsRoot);

  const results = [];
  for (const filePath of pngFiles) {
    results.push(await convertFile(filePath));
  }

  const converted = results.filter((result) => result.status.startsWith('converted'));
  const errors = results.filter((result) => result.status === 'error');
  const unknown = results.filter((result) => result.status === 'unknown-format');

  console.log(`Checked ${results.length} PNG files`);
  console.log(`Converted ${converted.length}`);
  converted.forEach((result) => console.log(`  ${path.relative(assetsRoot, result.file)} (${result.status})`));

  if (unknown.length) {
    console.log(`Unknown format: ${unknown.length}`);
    unknown.forEach((result) => console.log(`  ${path.relative(assetsRoot, result.file)}`));
  }

  if (errors.length) {
    console.error(`Errors: ${errors.length}`);
    errors.forEach((result) => console.error(`  ${path.relative(assetsRoot, result.file)}: ${result.error}`));
    process.exit(1);
  }
}

main();
