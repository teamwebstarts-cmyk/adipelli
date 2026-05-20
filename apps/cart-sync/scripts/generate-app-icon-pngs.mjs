/**
 * Regenerate Expo app icons from the CartSync master SVG.
 * Run from apps/cart-sync: node scripts/generate-app-icon-pngs.mjs
 * Then: npx expo prebuild --platform android --no-install
 */
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const svg = path.join(
  root,
  'assets/images/app logo icon/app favi or main icon cartsync.svg',
);
const iconPng = path.join(root, 'assets/icon.png');
const faviconPng = path.join(root, 'assets/favicon.png');

const resvg = (args) =>
  execFileSync('npx', ['--yes', '@resvg/resvg-js-cli', ...args], {
    cwd: root,
    stdio: 'inherit',
    shell: true,
  });

resvg([svg, iconPng]);
resvg(['--fit-width', '48', svg, faviconPng]);

console.log('\nDone. Run: npx expo prebuild --platform android --no-install');
