#!/usr/bin/env node
/**
 * Shared look check for fromjag sites.
 *
 * Builds are expected to already exist in --dist. The script serves that
 * directory, then uses Playwright to screenshot key pages and assert that
 * the header is uncovered, the layout does not overflow at 375px, and the
 * plate caption opens and closes the List of Plates.
 */
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const WIDTHS = [375, 1024, 1440];
const THEMES = [
  { id: 'paper', value: 'light' },
  { id: 'night', value: 'dark' },
];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
};

function parseArgs(argv) {
  const out = {
    dist: 'dist',
    pages: ['/'],
    outDir: 'visual-check-artifacts',
    pixelCompare: false,
    baselineDir: '',
    tolerance: 0.04,
    port: 0,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = () => argv[++i];
    if (arg === '--dist') out.dist = next();
    else if (arg === '--pages') out.pages = next().split(',').map((p) => p.trim()).filter(Boolean);
    else if (arg === '--out') out.outDir = next();
    else if (arg === '--pixel-compare') out.pixelCompare = true;
    else if (arg === '--baseline-dir') out.baselineDir = next();
    else if (arg === '--tolerance') out.tolerance = Number(next());
    else if (arg === '--port') out.port = Number(next());
    else if (arg === '--help') {
      console.log(`Usage: fromjag-visual-check --dist dist --pages /,/about [--pixel-compare] [--baseline-dir baselines] [--tolerance 0.04]`);
      process.exit(0);
    }
  }
  return out;
}

function contentType(filePath) {
  return MIME[extname(filePath).toLowerCase()] || 'application/octet-stream';
}

function resolveFile(dist, urlPath) {
  const clean = decodeURIComponent(urlPath.split('?')[0]);
  const candidates = [];
  if (clean.endsWith('/')) {
    candidates.push(join(dist, clean, 'index.html'));
  } else {
    candidates.push(join(dist, clean));
    candidates.push(join(dist, `${clean}.html`));
    candidates.push(join(dist, clean, 'index.html'));
  }
  for (const candidate of candidates) {
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
  }
  const notFound = join(dist, '404.html');
  if (existsSync(notFound)) return notFound;
  return null;
}

function startStaticServer(dist, port) {
  const server = createServer((req, res) => {
    const file = resolveFile(dist, req.url || '/');
    if (!file) {
      res.writeHead(404, { 'content-type': 'text/plain' });
      res.end('Not found');
      return;
    }
    res.writeHead(200, { 'content-type': contentType(file) });
    createReadStream(file).pipe(res);
  });
  return new Promise((resolvePromise) => {
    server.listen(port, '127.0.0.1', () => {
      const address = server.address();
      resolvePromise({ server, port: address.port });
    });
  });
}

function slug(page) {
  return page === '/' ? 'home' : page.replace(/^\//, '').replace(/\/$/, '').replace(/\//g, '-');
}

function requireFromSite(name) {
  const require = createRequire(join(process.cwd(), 'package.json'));
  try {
    return require(name);
  } catch {
    return createRequire(import.meta.url)(name);
  }
}

async function loadPlaywright() {
  try {
    return requireFromSite('playwright');
  } catch {
    try {
      return requireFromSite('playwright-core');
    } catch {
      throw new Error('Playwright is required. Install it with: npm install -D playwright && npx playwright install chromium');
    }
  }
}

async function assertUncovered(page, locator, label) {
  const handle = await locator.elementHandle();
  if (!handle) throw new Error(`Missing ${label}`);
  const box = await locator.boundingBox();
  if (!box) throw new Error(`${label} has no box`);
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  const covered = await page.evaluate(
    ({ x, y, selector }) => {
      const target = document.querySelector(selector);
      const hit = document.elementFromPoint(x, y);
      if (!target || !hit) return { ok: false, hit: hit ? hit.outerHTML.slice(0, 120) : null };
      return { ok: hit === target || target.contains(hit), hit: hit.outerHTML.slice(0, 160) };
    },
    { x: cx, y: cy, selector: await locator.evaluate((el) => {
      if (el.classList.contains('site-brand__home')) return '.site-brand__home';
      const href = el.getAttribute('href');
      return href ? `.nav-links a[href="${href}"]` : '.nav-links a';
    }) },
  );
  if (!covered.ok) {
    throw new Error(`${label} is covered at (${Math.round(cx)}, ${Math.round(cy)}). Hit: ${covered.hit}`);
  }
}

async function compareChrome(page, baselinePath, actualPath, tolerance) {
  const header = page.locator('.art-band--header');
  const siteHeader = page.locator('.site-header');
  const headerBox = await header.boundingBox();
  const navBox = await siteHeader.boundingBox();
  if (!headerBox || !navBox) throw new Error('Chrome region missing for pixel compare');
  const clip = {
    x: 0,
    y: 0,
    width: Math.ceil(Math.max(headerBox.width, navBox.x + navBox.width)),
    height: Math.ceil(navBox.y + navBox.height),
  };
  await page.screenshot({ path: actualPath, clip });
  if (!existsSync(baselinePath)) {
    throw new Error(`Missing baseline ${baselinePath}`);
  }
  const { PNG } = requireFromSite('pngjs');
  const pixelmatchModule = requireFromSite('pixelmatch');
  const pixelmatch = pixelmatchModule.default ?? pixelmatchModule;
  const baseline = PNG.sync.read(readFileSync(baselinePath));
  const actual = PNG.sync.read(readFileSync(actualPath));
  if (baseline.width !== actual.width || baseline.height !== actual.height) {
    throw new Error(
      `Chrome size drifted: baseline ${baseline.width}x${baseline.height}, actual ${actual.width}x${actual.height}`,
    );
  }
  const diff = new PNG({ width: actual.width, height: actual.height });
  const mismatched = pixelmatch(baseline.data, actual.data, diff.data, actual.width, actual.height, {
    threshold: 0.2,
  });
  const ratio = mismatched / (actual.width * actual.height);
  if (ratio > tolerance) {
    const diffPath = actualPath.replace(/\.png$/, '.diff.png');
    writeFileSync(diffPath, PNG.sync.write(diff));
    throw new Error(`Chrome pixels drifted by ${(ratio * 100).toFixed(2)}% (tolerance ${(tolerance * 100).toFixed(2)}%)`);
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const dist = resolve(args.dist);
  if (!existsSync(dist)) {
    throw new Error(`Build output not found: ${dist}`);
  }
  mkdirSync(args.outDir, { recursive: true });

  const { chromium } = await loadPlaywright();
  const { server, port } = await startStaticServer(dist, args.port);
  const base = `http://127.0.0.1:${port}`;
  const browser = await chromium.launch();
  const failures = [];

  try {
    for (const pagePath of args.pages) {
      for (const width of WIDTHS) {
        for (const theme of THEMES) {
          const context = await browser.newContext({
            viewport: { width, height: 900 },
            deviceScaleFactor: 1,
          });
          const page = await context.newPage();
          const url = `${base}${pagePath}${pagePath.includes('?') ? '&' : '?'}theme=${theme.value}&still=1`;
          await page.goto(url, { waitUntil: 'networkidle' });
          await page.waitForSelector('.site-brand__home');
          await page.evaluate((value) => {
            document.documentElement.setAttribute('data-theme', value);
          }, theme.value);
          await page.waitForTimeout(250);

          const shot = join(args.outDir, `${slug(pagePath)}-${width}-${theme.id}.png`);
          await page.screenshot({ path: shot, fullPage: true });

          try {
            await assertUncovered(page, page.locator('.site-brand__home'), `Jag wordmark (${pagePath} ${width} ${theme.id})`);
            const links = page.locator('.nav-links a');
            const count = await links.count();
            if (count === 0) throw new Error('No nav links found');
            for (let i = 0; i < count; i++) {
              const link = links.nth(i);
              const text = (await link.innerText()).trim();
              await assertUncovered(page, link, `nav link "${text}" (${pagePath} ${width} ${theme.id})`);
            }
          } catch (err) {
            failures.push(err.message);
          }

          if (width === 375) {
            const overflow = await page.evaluate(() => {
              const doc = document.documentElement;
              return {
                scrollWidth: doc.scrollWidth,
                clientWidth: doc.clientWidth,
              };
            });
            if (overflow.scrollWidth > overflow.clientWidth + 1) {
              failures.push(
                `Horizontal overflow at 375 on ${pagePath} (${theme.id}): scrollWidth ${overflow.scrollWidth} > clientWidth ${overflow.clientWidth}`,
              );
            }

            const compactCaption = await page.locator('.plate-index__caption--compact').innerText();
            const compactParts = compactCaption.split(' · ').map((part) => part.trim()).filter(Boolean);
            if (compactParts.length < 3) {
              failures.push(
                `Compact caption at 375 on ${pagePath} (${theme.id}) dropped the terroir: "${compactCaption}"`,
              );
            }
          }

          if (args.pixelCompare) {
            const baselineDir = args.baselineDir || join(fileURLToPath(new URL('.', import.meta.url)), '..', 'baselines');
            const baseline = join(baselineDir, `chrome-${width}-${theme.id}.png`);
            const actual = join(args.outDir, `chrome-${slug(pagePath)}-${width}-${theme.id}.png`);
            try {
              await compareChrome(page, baseline, actual, args.tolerance);
            } catch (err) {
              failures.push(`${pagePath} ${width} ${theme.id}: ${err.message}`);
            }
          }

          await context.close();
        }
      }

      // Plate index interaction at desktop paper.
      {
        const context = await browser.newContext({ viewport: { width: 1024, height: 900 } });
        const page = await context.newPage();
        await page.goto(`${base}${pagePath}?theme=light&still=1`, { waitUntil: 'networkidle' });
        const trigger = page.locator('[data-plate-trigger]');
        const card = page.locator('[data-plate-card]');
        try {
          await trigger.click();
          await card.waitFor({ state: 'visible' });
          const heading = await page.locator('.plate-index__heading').innerText();
          if (!/List of Plates/i.test(heading)) {
            throw new Error(`Plate card heading was "${heading}"`);
          }
          await page.keyboard.press('Escape');
          await card.waitFor({ state: 'hidden' });
        } catch (err) {
          failures.push(`Plate index on ${pagePath}: ${err.message}`);
        }
        await context.close();
      }
    }
  } finally {
    await browser.close();
    server.close();
  }

  if (failures.length) {
    console.error('Visual check failed:');
    for (const failure of failures) console.error(`- ${failure}`);
    process.exit(1);
  }
  console.log(`Visual check passed for ${args.pages.join(', ')}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
