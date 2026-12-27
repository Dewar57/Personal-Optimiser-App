// Draws the PNG icons of the app from public/icons/pyramid.svg (design step 1, §11).
// Run by hand after a change of the drawing: node tools/make-icons.mjs
// Give changed icons new file names, or Safari can show a stored old one.
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const dir = new URL('../public/icons/', import.meta.url);
const svg = readFileSync(new URL('pyramid.svg', dir), 'utf8');
// Android may cut a maskable icon to a circle of 80 %, so all steps are drawn smaller there.
const maskable = svg.replace('<g id="steps">', '<g transform="translate(256 256) scale(0.74) translate(-256 -252.5)">');
if (maskable === svg) throw new Error('pyramid.svg has no group "steps"');

const files = [
  ['pyramid-192.png', svg, 192],
  ['pyramid-512.png', svg, 512],
  ['pyramid-maskable-512.png', maskable, 512],
  ['pyramid-apple-180.png', svg, 180],
];

const browser = await chromium.launch(
  process.env['PW_CHROMIUM'] ? { executablePath: process.env['PW_CHROMIUM'] } : {},
);
for (const [name, drawing, size] of files) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${drawing}`);
  writeFileSync(new URL(name, dir), await page.screenshot());
  await page.close();
}
await browser.close();
