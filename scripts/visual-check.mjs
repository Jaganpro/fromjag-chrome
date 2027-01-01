#!/usr/bin/env node
/**
 * Shared Retina (dpr=2) visual + chrome-contract + View-Transition regression suite
 * for all *.fromjag.com Astro sites.
 *
 * Uses Playwright when installed (CI), or falls back to local Google Chrome over CDP
 * (Node 22+ built-in WebSocket) with zero extra dependencies.
 *
 * Examples:
 *   fromjag-visual-check --dist dist --pages /,/about
 *   fromjag-visual-check --live-urls https://fromjag.com/,https://yoga.fromjag.com/practice/
 */
import { spawn } from 'node:child_process';
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const WIDTHS = [360, 375, 1024, 1440];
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

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean);

function parseArgs(argv) {
  const out = {
    dist: 'dist',
    pages: ['/'],
    liveUrls: [],
    outDir: 'visual-check-artifacts',
    pixelCompare: false,
    baselineDir: '',
    tolerance: 0.04,
    port: 0,
    dpr: 2,
    saveShots: true,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = () => argv[++i];
    if (arg === '--dist') out.dist = next();
    else if (arg === '--pages') out.pages = next().split(',').map((p) => p.trim()).filter(Boolean);
    else if (arg === '--live-urls') out.liveUrls = next().split(',').map((p) => p.trim()).filter(Boolean);
    else if (arg === '--out') out.outDir = next();
    else if (arg === '--pixel-compare') out.pixelCompare = true;
    else if (arg === '--baseline-dir') out.baselineDir = next();
    else if (arg === '--tolerance') out.tolerance = Number(next());
    else if (arg === '--port') out.port = Number(next());
    else if (arg === '--dpr') out.dpr = Number(next());
    else if (arg === '--no-shots') out.saveShots = false;
    else if (arg === '--help') {
      console.log(
        'Usage: fromjag-visual-check [--dist dist --pages /,/about | --live-urls url1,url2] [--out dir] [--dpr 2] [--no-shots] [--pixel-compare]',
      );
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

function slug(target) {
  return target
    .replace(/^https?:\/\//, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'home';
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function requireFromSite(name) {
  const require = createRequire(join(process.cwd(), 'package.json'));
  try {
    return require(name);
  } catch {
    return createRequire(import.meta.url)(name);
  }
}

function tryLoadPlaywright() {
  for (const pkg of ['playwright', 'playwright-core']) {
    try {
      return requireFromSite(pkg);
    } catch {
      // try next
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Unified minimal driver supporting Playwright OR built-in Chrome CDP
// ---------------------------------------------------------------------------
async function createPlaywrightDriver(pw) {
  const browser = await pw.chromium.launch();
  return {
    name: 'playwright',
    async withPage({ width, height, dpr, mobile }, fn) {
      const context = await browser.newContext({
        viewport: { width, height },
        deviceScaleFactor: dpr,
        isMobile: mobile,
      });
      const page = await context.newPage();
      const errors = [];
      const badResponses = [];
      page.on('pageerror', (err) => errors.push(err.message));
      page.on('response', (res) => {
        if (res.status() >= 400) badResponses.push({ status: res.status(), url: res.url() });
      });

      const wrapper = {
        errors,
        badResponses,
        async goto(url) {
          await page.goto(url, { waitUntil: 'networkidle' });
          await page.waitForSelector('.site-brand__home');
        },
        async eval(expr) {
          return await page.evaluate(expr);
        },
        async click(selector) {
          await page.locator(selector).first().click();
        },
        async press(key) {
          await page.keyboard.press(key);
        },
        async screenshot(filePath, opts = {}) {
          if (opts.clip) await page.screenshot({ path: filePath, clip: opts.clip });
          else await page.screenshot({ path: filePath, fullPage: opts.fullPage !== false });
        },
      };
      try {
        return await fn(wrapper);
      } finally {
        await context.close();
      }
    },
    async close() {
      await browser.close();
    },
  };
}

async function createCdpDriver() {
  const chromeBin = CHROME_CANDIDATES.find((p) => existsSync(p));
  if (!chromeBin) {
    throw new Error('Neither Playwright nor a local Chrome/Chromium binary was found.');
  }
  const userDataDir = `/tmp/fromjag-vc-${Date.now()}`;
  const proc = spawn(
    chromeBin,
    [
      '--headless=new',
      '--disable-gpu',
      '--remote-debugging-port=0',
      `--user-data-dir=${userDataDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      'about:blank',
    ],
    { stdio: ['ignore', 'pipe', 'pipe'] },
  );

  const wsUrl = await new Promise((resolvePromise, reject) => {
    let stderr = '';
    const timer = setTimeout(() => reject(new Error(`Timed out waiting for Chrome CDP: ${stderr}`)), 15000);
    proc.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
      const match = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (match) {
        clearTimeout(timer);
        resolvePromise(match[1]);
      }
    });
    proc.on('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`Chrome exited ${code}: ${stderr}`));
    });
  });

  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => {
    ws.onopen = res;
    ws.onerror = rej;
  });

  let nextId = 0;
  const pending = new Map();
  const listeners = new Map();
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve: res, reject: rej } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) rej(new Error(msg.error.message));
      else res(msg.result);
    } else if (msg.method) {
      const key = `${msg.sessionId || ''}:${msg.method}`;
      for (const fn of listeners.get(key) || []) fn(msg.params);
    }
  };
  const send = (method, params = {}, sessionId) => {
    const id = ++nextId;
    const payload = { id, method, params };
    if (sessionId) payload.sessionId = sessionId;
    return new Promise((res, rej) => {
      pending.set(id, { resolve: res, reject: rej });
      ws.send(JSON.stringify(payload));
    });
  };
  const on = (sessionId, method, fn) => {
    const key = `${sessionId || ''}:${method}`;
    if (!listeners.has(key)) listeners.set(key, []);
    listeners.get(key).push(fn);
  };

  return {
    name: 'chrome-cdp',
    async withPage({ width, height, dpr, mobile }, fn) {
      const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
      const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
      await send('Page.enable', {}, sessionId);
      await send('Runtime.enable', {}, sessionId);
      await send('Network.enable', {}, sessionId);
      await send(
        'Emulation.setDeviceMetricsOverride',
        { width, height, deviceScaleFactor: dpr, mobile },
        sessionId,
      );

      const errors = [];
      const badResponses = [];
      on(sessionId, 'Runtime.exceptionThrown', (p) => {
        errors.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || 'exception');
      });
      on(sessionId, 'Network.responseReceived', (p) => {
        if (p.response.status >= 400) {
          badResponses.push({ status: p.response.status, url: p.response.url });
        }
      });

      const wrapper = {
        errors,
        badResponses,
        async goto(url) {
          let loaded = false;
          const waitLoad = new Promise((r) => {
            on(sessionId, 'Page.loadEventFired', () => {
              loaded = true;
              r();
            });
          });
          await send('Page.navigate', { url }, sessionId);
          await Promise.race([waitLoad, sleep(12000)]);
          if (!loaded) throw new Error(`Timed out loading ${url}`);
          await sleep(450);
        },
        async eval(exprOrFn) {
          const expression = typeof exprOrFn === 'function' ? `(${exprOrFn.toString()})()` : exprOrFn;
          const res = await send(
            'Runtime.evaluate',
            { expression, awaitPromise: true, returnByValue: true },
            sessionId,
          );
          if (res.exceptionDetails) {
            throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text);
          }
          return res.result.value;
        },
        async click(selector) {
          const ok = await wrapper.eval(`(() => {
            const el = document.querySelector(${JSON.stringify(selector)});
            if (!el) return false;
            el.click();
            return true;
          })()`);
          if (!ok) throw new Error(`Could not find selector to click: ${selector}`);
        },
        async press(key) {
          const extra = key === 'Escape' ? { windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 } : {};
          await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code: key, ...extra }, sessionId);
          await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key, ...extra }, sessionId);
        },
        async screenshot(filePath, opts = {}) {
          const params = { format: 'png' };
          if (opts.clip) params.clip = { ...opts.clip, scale: 1 };
          else if (opts.fullPage !== false) params.captureBeyondViewport = true;
          const shot = await send('Page.captureScreenshot', params, sessionId);
          writeFileSync(filePath, Buffer.from(shot.data, 'base64'));
        },
      };
      try {
        return await fn(wrapper);
      } finally {
        await send('Target.closeTarget', { targetId });
      }
    },
    async close() {
      ws.close();
      proc.kill();
    },
  };
}

// ---------------------------------------------------------------------------
// In-page Contract Inspection
// ---------------------------------------------------------------------------
const CONTRACT_PROBE_JS = `(() => {
  const rect = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return {
      x: Math.round(r.x),
      y: Math.round(r.y),
      w: Math.round(r.width),
      h: Math.round(r.height),
      right: Math.round(r.right),
      bottom: Math.round(r.bottom),
    };
  };

  const inspectCanvas = (c) => {
    if (!c) return null;
    const r = c.getBoundingClientRect();
    const g = c.getContext('2d');
    const t = g ? g.getTransform() : null;
    let leftNonZero = 0;
    let rightNonZero = 0;
    let maxXPixel = -1;
    let maxYPixel = -1;
    if (g && c.width > 0 && c.height > 0) {
      const img = g.getImageData(0, 0, c.width, c.height).data;
      const midX = Math.floor(c.width / 2);
      for (let y = 0; y < c.height; y += 4) {
        for (let x = 0; x < c.width; x += 4) {
          const a = img[(y * c.width + x) * 4 + 3];
          if (a > 12) {
            if (x < midX) leftNonZero++;
            else rightNonZero++;
            if (x > maxXPixel) maxXPixel = x;
            if (y > maxYPixel) maxYPixel = y;
          }
        }
      }
    }
    return {
      cssW: Math.round(r.width),
      cssH: Math.round(r.height),
      bufW: c.width,
      bufH: c.height,
      transform: t ? { a: +t.a.toFixed(3), d: +t.d.toFixed(3), e: +t.e.toFixed(1), f: +t.f.toFixed(1) } : null,
      leftNonZero,
      rightNonZero,
      maxXRatio: c.width ? +(maxXPixel / c.width).toFixed(3) : 0,
      maxYRatio: c.height ? +(maxYPixel / c.height).toFixed(3) : 0,
    };
  };

  const hitTest = (el) => {
    if (!el) return { ok: false, hit: 'missing' };
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return { ok: false, hit: 'zero-box' };
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return {
      ok: Boolean(hit && (hit === el || el.contains(hit))),
      hit: hit ? hit.outerHTML.slice(0, 120) : null,
    };
  };

  const brand = document.querySelector('.site-brand__home');
  const siteHeader = document.querySelector('.site-header');
  const siteFooter = document.querySelector('.site-footer');
  const navLinks = Array.from(document.querySelectorAll('.nav-links a'));
  const plateTrigger = document.querySelector('[data-plate-trigger]');
  const compactCaption = document.querySelector('.plate-index__caption--compact');
  const headerCanvas = document.querySelector('canvas[data-art-band="header"]');
  const footerCanvas = document.querySelector('canvas[data-art-band="footer"]');
  const loadedFonts = Array.from(document.fonts)
    .filter((f) => f.status === 'loaded')
    .map((f) => f.family.replace(/['"]/g, ''));

  return {
    dpr: window.devicePixelRatio || 1,
    width: window.innerWidth,
    theme: document.documentElement.getAttribute('data-theme'),
    hasGrain: Boolean(document.documentElement.style.getPropertyValue('--paper-grain-url')),
    htmlFontSize: getComputedStyle(document.documentElement).fontSize,
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
    loadedFonts: [...new Set(loadedFonts)],
    siteHeader: rect(siteHeader),
    siteFooter: rect(siteFooter),
    brand: brand
      ? {
          rect: rect(brand),
          size: getComputedStyle(brand).fontSize,
          weight: getComputedStyle(brand).fontWeight,
          hit: hitTest(brand),
        }
      : null,
    navLinks: navLinks.map((a) => ({
      text: a.innerText.trim(),
      href: a.getAttribute('href'),
      ariaCurrent: a.getAttribute('aria-current'),
      rect: rect(a),
      hit: hitTest(a),
    })),
    plateTrigger: plateTrigger ? { rect: rect(plateTrigger), text: plateTrigger.innerText.trim() } : null,
    compactCaption: compactCaption ? compactCaption.innerText.trim() : '',
    headerCanvas: inspectCanvas(headerCanvas),
    footerCanvas: inspectCanvas(footerCanvas),
  };
})()`;

function checkChromeContract(probe, { label, width, dpr, theme }) {
  const errs = [];
  const expectedDpr = Math.min(dpr, 2);

  if (!probe.brand) {
    errs.push(`${label}: missing .site-brand__home`);
  } else {
    if (!probe.brand.hit.ok) {
      errs.push(`${label}: Jag wordmark is covered (hit: ${probe.brand.hit.hit})`);
    }
    if (probe.brand.size !== '34.56px' || probe.brand.weight !== '500') {
      errs.push(`${label}: Jag brand font drifted (${probe.brand.size} / ${probe.brand.weight}, expected 34.56px / 500)`);
    }
  }

  if (probe.htmlFontSize !== '18px') {
    errs.push(`${label}: html font-size drifted to ${probe.htmlFontSize} (expected 18px)`);
  }

  if (!probe.loadedFonts.includes('Jag Press')) {
    errs.push(`${label}: Jag Press webfont did not load (loaded: ${probe.loadedFonts.join(', ')})`);
  }

  if (!probe.hasGrain) {
    errs.push(`${label}: --paper-grain-url missing on <html>`);
  }

  if (!probe.navLinks.length) {
    errs.push(`${label}: no .nav-links a found`);
  } else {
    for (const link of probe.navLinks) {
      if (!link.hit.ok) {
        errs.push(`${label}: nav link "${link.text}" is covered (hit: ${link.hit.hit})`);
      }
    }
  }

  // Exact desktop chrome width parity
  if (width === 1440) {
    if (probe.siteHeader?.w !== 1152) {
      errs.push(`${label}: .site-header width is ${probe.siteHeader?.w}px (expected 1152px)`);
    }
    if (probe.siteFooter && probe.siteFooter.w !== 1152) {
      errs.push(`${label}: .site-footer width is ${probe.siteFooter.w}px (expected 1152px)`);
    }
  }

  // Mobile invariants: zero horizontal overflow, clean top-bar separation, no 3-row orphan nav wrap
  if (width <= 375) {
    if (probe.scrollWidth > probe.clientWidth + 1) {
      errs.push(`${label}: horizontal overflow (scrollWidth ${probe.scrollWidth} > clientWidth ${probe.clientWidth})`);
    }
    const compactParts = probe.compactCaption.split(' · ').map((p) => p.trim()).filter(Boolean);
    if (compactParts.length < 3) {
      errs.push(`${label}: compact plate caption dropped terroir ("${probe.compactCaption}")`);
    }
    // Left colophon "© 2026 · Jag" at 12.5px ends around x=88px; plate caption must keep clear separation
    if (probe.plateTrigger && probe.plateTrigger.rect.x < 96) {
      errs.push(
        `${label}: top-bar plate caption ("${probe.plateTrigger.text}") crowds left colophon (x=${probe.plateTrigger.rect.x}px < 96px)`,
      );
    }
    // At 375px, nav links must stay on a single tidy horizontal row (never wrapping to an orphan 3rd row)
    if (width === 375 && probe.navLinks.length > 0) {
      const navYs = new Set(probe.navLinks.map((n) => Math.round(n.rect.y / 4) * 4));
      if (navYs.size > 1) {
        errs.push(
          `${label}: mobile nav links wrapped onto ${navYs.size} rows at 375px (${probe.navLinks.map((n) => `${n.text}@y${n.rect.y}`).join(', ')})`,
        );
      }
    }
  }

  // Retina canvas backing-store, CTM scale, and full-bleed pixel coverage invariant
  for (const [bandName, c] of [
    ['header', probe.headerCanvas],
    ['footer', probe.footerCanvas],
  ]) {
    if (!c) continue;
    const expW = Math.round(c.cssW * expectedDpr);
    const expH = Math.round(c.cssH * expectedDpr);
    if (Math.abs(c.bufW - expW) > 2 || Math.abs(c.bufH - expH) > 2) {
      errs.push(`${label}: ${bandName} canvas buffer ${c.bufW}x${c.bufH} != expected ${expW}x${expH} (css ${c.cssW}x${c.cssH}, dpr=${expectedDpr})`);
    }
    if (!c.transform || Math.abs(c.transform.a - expectedDpr) > 0.05 || Math.abs(c.transform.d - expectedDpr) > 0.05) {
      errs.push(`${label}: ${bandName} canvas transform ${JSON.stringify(c.transform)} != dpr ${expectedDpr}`);
    }
    if (c.rightNonZero === 0 || c.maxXRatio < 0.85) {
      errs.push(
        `${label}: ${bandName} canvas only drew across ${(c.maxXRatio * 100).toFixed(1)}% of width (rightNonZero=${c.rightNonZero}) — possible 0.5x DPR bug`,
      );
    }
  }

  return errs;
}

async function runLightboxTopLayerCheck(driver, url, dpr, { outDir = '', label = '', saveShots = false } = {}) {
  const errs = [];
  await driver.withPage({ width: 1280, height: 900, dpr, mobile: false }, async (page) => {
    await page.goto(url);
    await sleep(450);

    const lightboxTriggerSel = await page.eval(`(() => {
      const sel = '[data-gallery-open], [data-pose-open], [data-dict-open]';
      const el = Array.from(document.querySelectorAll(sel)).find((n) => {
        const r = n.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && !n.closest('[hidden]');
      });
      if (!el) return null;
      el.setAttribute('data-vc-lb-trigger', '1');
      return '[data-vc-lb-trigger="1"]';
    })()`);

    if (!lightboxTriggerSel) return;

    await page.eval(`window.scrollTo(0, 0)`);
    await page.click(lightboxTriggerSel);
    await sleep(320);

    if (saveShots && outDir) {
      const lbShot = join(outDir, `${slug(label || url)}-lightbox-1280.png`);
      await page.screenshot(lbShot, { fullPage: false });
    }

    const lbCheck = await page.eval(`(() => {
      const dlg = document.querySelector('dialog[open]');
      const legacy = document.querySelector('.lightbox.is-open');
      const hitInfo = (x, y) => {
        const el = document.elementFromPoint(x, y);
        return {
          tag: el ? el.tagName.toLowerCase() : null,
          inChrome: Boolean(el && el.closest('.art-band, .site-header, .site-footer, .site-nav')),
          inDialog: Boolean(el && dlg && (el === dlg || dlg.contains(el))),
          outer: el ? el.outerHTML.slice(0, 120) : null,
        };
      };
      return {
        hasNativeModal: Boolean(dlg && dlg.matches(':modal')),
        hasLegacyDiv: Boolean(legacy && legacy.tagName.toLowerCase() !== 'dialog'),
        topBandHit: hitInfo(Math.round(window.innerWidth / 2), 24),
        headerHit: hitInfo(Math.round(window.innerWidth / 2), 210),
      };
    })()`);

    if (lbCheck.hasLegacyDiv) {
      errs.push(`Lightbox on ${url} uses a non-<dialog> .lightbox element (trapped under .shell z-index: 2)`);
    }
    if (!lbCheck.hasNativeModal) {
      errs.push(`Lightbox on ${url} did not open a native :modal <dialog> via showModal() (${JSON.stringify(lbCheck)})`);
    }
    if (lbCheck.topBandHit.inChrome) {
      errs.push(`Lightbox on ${url} is occluded by top header art band (hit: ${lbCheck.topBandHit.outer})`);
    }
    if (lbCheck.headerHit.inChrome) {
      errs.push(`Lightbox on ${url} is occluded by site header/nav (hit: ${lbCheck.headerHit.outer})`);
    }

    await page.press('Escape');
    await sleep(180);
    const lbStillOpen = await page.eval(`Boolean(document.querySelector('dialog[open]'))`);
    if (lbStillOpen) {
      errs.push(`Lightbox <dialog> failed to close on Escape on ${url}`);
    }

    if (page.errors.length) {
      errs.push(`Lightbox console errors on ${url}: ${page.errors.join('; ')}`);
    }
  });
  return errs;
}

async function runViewTransitionSelfHealCheck(driver, url, dpr) {
  const errs = [];
  const expectedDpr = Math.min(dpr, 2);
  await driver.withPage({ width: 1280, height: 900, dpr, mobile: false }, async (page) => {
    // Load LIVE animated page (NO ?still=1!) so rAF step() and View Transitions execute normally
    await page.goto(url);
    await sleep(600);

    // 1. Click "Jag" twice (including rapid mid-transition click) to stress Astro ClientRouter
    await page.click('.site-brand__home');
    await sleep(80);
    await page.click('.site-brand__home');
    await sleep(650);

    const afterNav = await page.eval(`(() => {
      const check = (sel) => {
        const c = document.querySelector(sel);
        if (!c) return null;
        const t = c.getContext('2d')?.getTransform();
        return { w: c.width, h: c.height, a: t?.a ?? 0, d: t?.d ?? 0 };
      };
      return {
        hasGrain: Boolean(document.documentElement.style.getPropertyValue('--paper-grain-url')),
        header: check('canvas[data-art-band="header"]'),
        footer: check('canvas[data-art-band="footer"]'),
      };
    })()`);

    if (!afterNav.hasGrain) {
      errs.push(`Click-Jag View Transition on ${url}: --paper-grain-url was lost after swap`);
    }
    for (const band of ['header', 'footer']) {
      const b = afterNav[band];
      if (b && (Math.abs(b.a - expectedDpr) > 0.05 || Math.abs(b.d - expectedDpr) > 0.05)) {
        errs.push(`Click-Jag View Transition on ${url}: ${band} transform became [${b.a}, ${b.d}] (expected ${expectedDpr})`);
      }
    }

    // 2. Deliberately corrupt both canvases' 2D transform back to identity (1,0,0,1) —
    //    simulating a Safari/Chromium GPU backing-store reset — and assert self-healing!
    await page.eval(`(() => {
      for (const c of document.querySelectorAll('canvas[data-art-band]')) {
        c.getContext('2d')?.setTransform(1, 0, 0, 1, 0, 0);
      }
    })()`);
    await sleep(250);

    // Scroll to bottom briefly so IntersectionObserver marks footer visible too
    await page.eval(`window.scrollTo(0, document.body.scrollHeight)`);
    await sleep(250);

    const afterHeal = await page.eval(`(() => {
      const check = (sel) => {
        const c = document.querySelector(sel);
        if (!c) return null;
        const t = c.getContext('2d')?.getTransform();
        return { a: t?.a ?? 0, d: t?.d ?? 0 };
      };
      return {
        header: check('canvas[data-art-band="header"]'),
        footer: check('canvas[data-art-band="footer"]'),
      };
    })()`);

    for (const band of ['header', 'footer']) {
      const b = afterHeal[band];
      if (b && (Math.abs(b.a - expectedDpr) > 0.05 || Math.abs(b.d - expectedDpr) > 0.05)) {
        errs.push(`Self-heal regression on ${url}: ${band} stayed at [${b.a}, ${b.d}] after simulated transform reset (expected ${expectedDpr})`);
      }
    }

    // 3. Plate index + theme toggle interaction
    await page.eval(`window.scrollTo(0, 0)`);
    await sleep(120);
    await page.click('[data-plate-trigger]');
    await sleep(120);
    const cardOpen = await page.eval(`(() => {
      const card = document.querySelector('[data-plate-card]');
      const heading = document.querySelector('.plate-index__heading')?.textContent?.trim() || '';
      return { visible: Boolean(card && !card.hidden), heading };
    })()`);
    if (!cardOpen.visible || !/List of Plates/i.test(cardOpen.heading)) {
      errs.push(`Plate index failed to open on ${url}: ${JSON.stringify(cardOpen)}`);
    }
    await page.press('Escape');
    await sleep(120);
    const cardClosed = await page.eval(`Boolean(document.querySelector('[data-plate-card]')?.hidden)`);
    if (!cardClosed) {
      errs.push(`Plate index failed to close on Escape on ${url}`);
    }

    // Theme toggle check
    await page.click('[data-set-theme="dark"]');
    await sleep(350);
    const themeCheck = await page.eval(`({
      theme: document.documentElement.getAttribute('data-theme'),
      darkPressed: document.querySelector('[data-set-theme="dark"]')?.getAttribute('aria-pressed'),
    })`);
    if (themeCheck.theme !== 'dark' || themeCheck.darkPressed !== 'true') {
      errs.push(`Theme toggle failed on ${url}: ${JSON.stringify(themeCheck)}`);
    }

    if (page.errors.length) {
      errs.push(`Console page errors on ${url}: ${page.errors.join('; ')}`);
    }
  });
  return errs;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.saveShots) mkdirSync(args.outDir, { recursive: true });

  const pw = tryLoadPlaywright();
  const driver = pw ? await createPlaywrightDriver(pw) : await createCdpDriver();

  let server = null;
  let targets = [];

  if (args.liveUrls.length > 0) {
    targets = args.liveUrls.map((u) => ({ label: u, url: u }));
  } else {
    const dist = resolve(args.dist);
    if (!existsSync(dist)) {
      await driver.close();
      throw new Error(`Build output not found: ${dist}`);
    }
    const started = await startStaticServer(dist, args.port);
    server = started.server;
    const base = `http://127.0.0.1:${started.port}`;
    targets = args.pages.map((p) => ({ label: p, url: `${base}${p}` }));
  }

  const failures = [];
  const checkThemes = args.liveUrls.length > 0 ? [THEMES[0]] : THEMES;

  try {
    for (const target of targets) {
      const targetOrigin = new URL(target.url).origin;

      for (const width of WIDTHS) {
        for (const theme of checkThemes) {
          const url = `${target.url}${target.url.includes('?') ? '&' : '?'}theme=${theme.value}&still=1`;
          await driver.withPage(
            { width, height: 900, dpr: args.dpr, mobile: width <= 480 },
            async (page) => {
              await page.goto(url);
              await page.eval(`document.documentElement.setAttribute('data-theme', ${JSON.stringify(theme.value)})`);
              await sleep(300);

              if (args.saveShots && (width === 375 || width === 1440)) {
                const shot = join(args.outDir, `${slug(target.label)}-${width}-${theme.id}.png`);
                await page.screenshot(shot, { fullPage: true });
              }

              const probe = await page.eval(CONTRACT_PROBE_JS);
              failures.push(
                ...checkChromeContract(probe, {
                  label: `${target.label} (${width}px ${theme.id} dpr=${args.dpr})`,
                  width,
                  dpr: args.dpr,
                  theme: theme.id,
                }),
              );

              const sameOrigin4xx = page.badResponses.filter((r) => r.url.startsWith(targetOrigin));
              if (sameOrigin4xx.length) {
                failures.push(
                  `${target.label} (${width}px ${theme.id}): HTTP errors ${sameOrigin4xx.map((r) => `${r.status} ${r.url}`).join(', ')}`,
                );
              }
              if (page.errors.length) {
                failures.push(`${target.label} (${width}px ${theme.id}): page errors ${page.errors.join('; ')}`);
              }
            },
          );
        }
      }

      // Run top-layer Lightbox occlusion regression check (auto-skips pages without lightbox triggers)
      failures.push(
        ...(await runLightboxTopLayerCheck(driver, target.url, args.dpr, {
          outDir: args.outDir,
          label: target.label,
          saveShots: args.saveShots,
        })),
      );

      // Run live View-Transition click-Jag + GPU transform-reset self-heal + interactive checks
      failures.push(...(await runViewTransitionSelfHealCheck(driver, target.url, args.dpr)));
    }
  } finally {
    await driver.close();
    server?.closeAllConnections?.();
    server?.close();
  }

  if (failures.length) {
    console.error(`fromjag-visual-check failed via ${driver.name} (${failures.length} issue${failures.length === 1 ? '' : 's'}):`);
    for (const f of failures) console.error(`  - ${f}`);
    process.exit(1);
  }
  console.log(
    `fromjag-visual-check passed via ${driver.name} (dpr=${args.dpr}) for ${targets.map((t) => t.label).join(', ')}`,
  );
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
