/** Lighthouse dla wybranych stron (mobile i desktop). Wymaga `npm run build` i systemowego Chrome. */
import lighthouse from 'lighthouse';
import * as chromeLauncher from 'chrome-launcher';
import { spawn } from 'node:child_process';

const port = 4399;
const server = spawn('npx', ['astro', 'preview', '--port', String(port), '--host', '127.0.0.1'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 4000));
const chrome = await chromeLauncher.launch({ chromePath: '/usr/bin/google-chrome', chromeFlags: ['--headless=new', '--no-sandbox'] });
const pages = ['/', '/msze/', '/ogloszenia/2026-12-06/', '/kalendarz/', '/sakramenty/chrzest/', '/pielgrzymki/jasna-gora-2027/', '/galeria/', '/ofiara/'];
const rows = [];
try {
  for (const form of ['mobile', 'desktop']) {
    for (const p of pages) {
      const flags = { port: chrome.port, output: 'json', logLevel: 'error', onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'] };
      const config = form === 'desktop' ? { extends: 'lighthouse:default', settings: { formFactor: 'desktop', screenEmulation: { mobile: false, width: 1350, height: 940, deviceScaleFactor: 1, disabled: false }, throttling: { rttMs: 40, throughputKbps: 10240, cpuSlowdownMultiplier: 1 } } } : undefined;
      const r = await lighthouse(`http://127.0.0.1:${port}${p}`, flags, config);
      const c = r.lhr.categories;
      const s = (k) => Math.round(c[k].score * 100);
      rows.push({ form, page: p, perf: s('performance'), a11y: s('accessibility'), bp: s('best-practices'), seo: s('seo'), LCP: r.lhr.audits['largest-contentful-paint'].displayValue, CLS: r.lhr.audits['cumulative-layout-shift'].displayValue, TBT: r.lhr.audits['total-blocking-time'].displayValue });
    }
  }
} finally {
  chrome.kill();
  server.kill();
}
console.table(rows);
const min = Math.min(...rows.flatMap((r) => [r.perf, r.a11y, r.bp, r.seo]));
console.log('Minimum:', min);
