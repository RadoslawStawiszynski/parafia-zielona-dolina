/**
 * Test dymny + zrzuty ekranu. Wymaga zbudowanej strony (npm run build) i systemowego Chrome.
 * Użycie: node scripts/smoke.mjs [--shots]
 * Serwer statyczny startuje wewnątrz skryptu i jest zatrzymywany na końcu.
 */
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { existsSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const axeSource = await readFile(require.resolve('axe-core/axe.min.js'), 'utf8');
const dist = join(process.cwd(), 'dist');
const shots = process.argv.includes('--shots');
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.ics': 'text/calendar', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain', '.json': 'application/json' };

const server = createServer(async (req, res) => {
  let p = decodeURIComponent((req.url ?? '/').split('?')[0]);
  let file = join(dist, p);
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!existsSync(file)) {
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(existsSync(join(dist, '404.html')) ? await readFile(join(dist, '404.html')) : 'not found');
    return;
  }
  res.writeHead(200, { 'Content-Type': MIME[extname(file)] ?? 'application/octet-stream' });
  res.end(await readFile(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

const pages = ['/', '/msze/', '/ogloszenia/', '/ogloszenia/2026-12-06/', '/intencje/', '/intencje/2026-11-29/', '/kalendarz/', '/kalendarz/2026-12-13-rekolekcje/', '/sakramenty/', '/sakramenty/chrzest/', '/sakramenty/malzenstwo/', '/wspolnoty/', '/parafia/', '/historia/', '/duszpasterze/', '/galeria/', '/pielgrzymki/', '/pielgrzymki/jasna-gora-2027/', '/ofiara/', '/kontakt/', '/dostepnosc/'];

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
const failures = [];
const fail = (m) => { failures.push(m); console.log('FAIL', m); };

async function newCtx(opts = {}, prefs) {
  const ctx = await browser.newContext({ locale: 'pl-PL', timezoneId: 'Europe/Warsaw', ...opts });
  if (prefs) await ctx.addInitScript((p) => localStorage.setItem('pzd-a11y', JSON.stringify(p)), prefs);
  return ctx;
}

// 1. Dymny: każda strona, desktop i mobile, konsola, przelew poziomy, axe
for (const [label, opts] of [['desktop', { viewport: { width: 1366, height: 900 } }], ['mobile', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) {
  const ctx = await newCtx(opts);
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  for (const path of pages) {
    errors.length = 0;
    const res = await page.goto(base + path, { waitUntil: 'networkidle' });
    if (res?.status() !== 200) fail(`${label} ${path}: HTTP ${res?.status()}`);
    if (errors.length) fail(`${label} ${path}: konsola: ${errors.join(' | ')}`);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (overflow > 1) fail(`${label} ${path}: przewijanie poziome (+${overflow}px)`);
    const h1 = await page.locator('h1').count();
    if (h1 !== 1) fail(`${label} ${path}: ${h1} nagłówków h1`);
    await page.evaluate(axeSource);
    const axe = await page.evaluate(() => window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } }));
    for (const v of axe.violations) fail(`${label} ${path}: axe ${v.id} (${v.nodes.length}): ${v.nodes[0]?.html.slice(0, 120)}`);
  }
  await ctx.close();
}

// 2. Kontrast wysoki i duży tekst: axe + przelew
for (const [label, prefs] of [['kontrast', { contrast: 'high' }], ['xlarge', { text: 'xlarge' }]]) {
  const ctx = await newCtx({ viewport: { width: 1366, height: 900 } }, prefs);
  const page = await ctx.newPage();
  for (const path of ['/', '/msze/', '/ogloszenia/2026-12-06/', '/sakramenty/chrzest/', '/pielgrzymki/jasna-gora-2027/', '/ofiara/', '/kalendarz/']) {
    await page.goto(base + path, { waitUntil: 'networkidle' });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (overflow > 1) fail(`${label} ${path}: przewijanie poziome (+${overflow}px)`);
    await page.evaluate(axeSource);
    const axe = await page.evaluate(() => window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2aa', 'wcag21aa'] } }));
    for (const v of axe.violations) fail(`${label} ${path}: axe ${v.id}: ${v.nodes[0]?.html.slice(0, 120)}`);
  }
  await ctx.close();
}

// 3. Zachowania interaktywne
{
  const ctx = await newCtx({ viewport: { width: 1366, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await page.click('[data-text-size="large"]');
  if ((await page.evaluate(() => document.documentElement.dataset.text)) !== 'large') fail('przełącznik dużego tekstu nie działa');
  await page.click('#contrast-toggle');
  if ((await page.evaluate(() => document.documentElement.dataset.contrast)) !== 'high') fail('przełącznik kontrastu nie działa');
  await page.reload({ waitUntil: 'networkidle' });
  if ((await page.evaluate(() => document.documentElement.dataset.text + '/' + document.documentElement.dataset.contrast)) !== 'large/high') fail('ustawienia nie przetrwały odświeżenia');
  // widget "najbliższe Msze" żyje po stronie klienta
  const n = await page.locator('#today-masses li').count();
  if (n !== 4) fail(`widget Mszy: ${n} pozycji zamiast 4`);
  // skip link jest pierwszym elementem fokusu
  await page.keyboard.press('Tab');
  const focused = await page.evaluate(() => document.activeElement?.className);
  if (!String(focused).includes('skip-link')) fail('pierwszy Tab nie trafia w "Przejdź do treści"');

  // wyszukiwarka dnia
  await page.goto(base + '/msze/', { waitUntil: 'networkidle' });
  await page.fill('#lookup-date', '2026-12-25');
  const txt = await page.textContent('#lookup-result');
  if (!txt?.includes('Pasterka')) fail(`wyszukiwarka dnia: brak Pasterki w "${txt}"`);

  // formularz zapisów: walidacja i potwierdzenie demo
  await page.goto(base + '/pielgrzymki/jasna-gora-2027/', { waitUntil: 'networkidle' });
  await page.click('#signup button[type=submit]');
  if (!(await page.textContent('#err-name'))?.length) fail('formularz: brak komunikatu o błędzie');
  await page.fill('#name', 'Jan Przykładowy');
  await page.fill('#phone', '555 010 123');
  await page.check('#consent');
  const reqs = [];
  page.on('request', (r) => { if (r.method() === 'POST') reqs.push(r.url()); });
  await page.click('#signup button[type=submit]');
  if (await page.locator('#signup-done').isHidden()) fail('formularz: brak potwierdzenia demo');
  if (reqs.length) fail('formularz w trybie demo wysłał POST: ' + reqs.join(','));

  // druk ogłoszeń: menu ukryte
  await page.goto(base + '/ogloszenia/2026-12-06/', { waitUntil: 'networkidle' });
  await page.emulateMedia({ media: 'print' });
  const navVisible = await page.locator('.main-nav').isVisible();
  if (navVisible) fail('druk: menu nadal widoczne');
  await page.emulateMedia({ media: 'screen' });

  // pliki iCal
  const ics = await (await ctx.request.get(base + '/kalendarz.ics')).text();
  if (!ics.startsWith('BEGIN:VCALENDAR') || !ics.includes('Rekolekcje adwentowe')) fail('kalendarz.ics nieprawidłowy');
  await ctx.close();
}

// 4. Menu mobilne
{
  const ctx = await newCtx({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  if (await page.locator('#main-nav').isVisible()) fail('mobile: menu powinno być zwinięte');
  await page.tap('#menu-toggle');
  if (!(await page.locator('#main-nav').isVisible())) fail('mobile: menu się nie rozwija');
  if ((await page.getAttribute('#menu-toggle', 'aria-expanded')) !== 'true') fail('mobile: aria-expanded');
  await ctx.close();
}

// 5. Zrzuty ekranu
if (shots) {
  await mkdir('docs/screenshots', { recursive: true });
  const sets = [
    ['desktop', { viewport: { width: 1366, height: 900 } }, undefined],
    ['mobile', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, undefined],
    ['duzy-tekst', { viewport: { width: 1366, height: 900 } }, { text: 'xlarge' }],
    ['wysoki-kontrast', { viewport: { width: 1366, height: 900 } }, { contrast: 'high' }],
  ];
  const targets = { '/': 'strona-glowna', '/msze/': 'msze', '/ogloszenia/2026-12-06/': 'ogloszenia', '/kalendarz/': 'kalendarz', '/sakramenty/chrzest/': 'sakramenty-chrzest', '/galeria/': 'galeria', '/pielgrzymki/jasna-gora-2027/': 'pielgrzymka' };
  for (const [label, opts, prefs] of sets) {
    const ctx = await newCtx(opts, prefs);
    const page = await ctx.newPage();
    for (const [path, name] of Object.entries(targets)) {
      if (prefs && !['/', '/msze/', '/ogloszenia/2026-12-06/'].includes(path)) continue;
      await page.goto(base + path, { waitUntil: 'networkidle' });
      await page.screenshot({ path: `docs/screenshots/${label}-${name}.png`, fullPage: label !== 'desktop' || path !== '/' ? true : false });
    }
    await ctx.close();
  }
  // druk
  const ctx = await newCtx({ viewport: { width: 900, height: 1200 } });
  const page = await ctx.newPage();
  await page.goto(base + '/ogloszenia/2026-12-06/', { waitUntil: 'networkidle' });
  await page.emulateMedia({ media: 'print' });
  await page.screenshot({ path: 'docs/screenshots/druk-ogloszenia.png', fullPage: true });
  await ctx.close();
}

await browser.close();
server.close();
console.log(failures.length ? `\n${failures.length} problemów` : '\nWszystko OK');
process.exit(failures.length ? 1 : 0);
