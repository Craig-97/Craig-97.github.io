// Builds the public CV PDF from the full CV, leaving out the phone number.
//   node scripts/build-pdf.mjs <path/to/cv.html>   (or set CV_HTML)
// The full CV (with the phone number) stays as it is; this only writes public/Craig_Baxter_CV.pdf.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cvPath = process.argv[2] ?? process.env.CV_HTML;
if (!cvPath) throw new Error('Pass the path to the CV HTML: node ' + path.relative(root, fileURLToPath(import.meta.url)) + ' <path/to/cv.html> (or set CV_HTML)');
const SITE_URL = 'https://craig-97.github.io/';

let html = fs.readFileSync(cvPath, 'utf8');
// The phone number as a labelled row (older CV layouts) or as a link in the top bar (current layout),
// whatever attributes (such as data-icon) follow its href.
const phoneRow = /\s*<div><dt class="label">Phone<\/dt><dd><a href="tel:[^"]*">[^<]*<\/a><\/dd><\/div>|\s*<a href="tel:[^"]*"[^>]*>[^<]*<\/a>/g;
const phoneRows = html.match(phoneRow)?.length ?? 0;
html = html.replace(phoneRow, '');

// Link back to the website from the top bar, first and in the accent colour so it stands out.
// The CV has this link itself now; it's only added here if it's missing, so it never doubles up.
if (!html.includes(`href="${SITE_URL}"`)) {
  const nav = '<nav class="topbar-links" aria-label="Profiles">';
  if (!html.includes(nav)) throw new Error('Top bar links not found in the CV, so the website link has nowhere to go');
  html = html.replace(nav, `${nav}\n        <a href="${SITE_URL}" style="color: var(--accent)">Interactive CV</a>`);
}

// Fail rather than publish a phone number the patterns above missed.
// A general UK phone pattern, so the number itself never appears in this public repo.
const leftover = html.match(/tel:|\b0\d{4}\s?\d{6}\b|\+?44\s?\d{4}\s?\d{6}/);
if (!phoneRows || leftover) throw new Error(`Phone number not fully removed (rows removed: ${phoneRows}, leftover: ${leftover})`);

const tmp = path.join(path.dirname(cvPath), '.cv-public.tmp.html');
fs.writeFileSync(tmp, html);
const out = path.join(root, 'public', 'Craig_Baxter_CV.pdf');
fs.mkdirSync(path.dirname(out), { recursive: true });
try {
  const browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage();
  await page.goto(pathToFileURL(tmp).href, { waitUntil: 'load' });
  await page.waitForSelector('html[data-decor-ready]');
  // Tagged, as Chrome's print dialog does, so screen readers and CV parsers get the structure.
  await page.pdf({ path: out, preferCSSPageSize: true, printBackground: true, tagged: true });
  await browser.close();
} finally {
  fs.rmSync(tmp, { force: true });
}
console.log(`wrote ${out} (removed ${phoneRows} phone rows)`);
