#!/usr/bin/env node
/**
 * Static shift-left guardrail for sites consuming `fromjag-chrome`.
 *
 * Prevents site-level CSS from silently overriding shared chrome selectors or tokens
 * (which causes header/footer/mobile-nav/font drift across *.fromjag.com) and checks
 * shared SiteChrome metadata contracts.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const PROTECTED_SELECTORS = [
  '.site-header',
  '.site-nav',
  '.site-brand__home',
  '.nav-links',
  '.site-footer',
  '.footer-meta',
  '.footer-copy',
  '.theme-toggle',
  '.art-band',
  '.plate-index',
  '.shell--wide',
  '.shell--chrome',
];

const PROTECTED_TOKENS = [
  '--font-display',
  '--font-serif',
  '--font-sans',
  '--font-mono',
  '--measure',
  '--measure-wide',
  '--measure-chrome',
  '--header-band-height',
  '--footer-band-height',
  '--paper',
  '--paper-warm',
  '--paper-elevated',
  '--ink',
  '--ink-soft',
  '--muted',
  '--rule',
  '--sketch-ink',
];

function walk(dir, ext, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === 'dist' || name.startsWith('.')) continue;
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) walk(full, ext, out);
    else if (full.endsWith(ext)) out.push(full);
  }
  return out;
}

function stripCssComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, (match) => match.replace(/[^\n]/g, ' '));
}

function lineNumberAt(text, index) {
  let line = 1;
  for (let i = 0; i < index; i++) {
    if (text.charCodeAt(i) === 10) line++;
  }
  return line;
}

function lintCssFile(filePath, root) {
  const raw = readFileSync(filePath, 'utf8');
  const css = stripCssComments(raw);
  const rel = relative(root, filePath);
  const issues = [];

  // 1. Check selector headers (text before `{`) for protected chrome classes
  const blockRe = /([^{};@]+)\{/g;
  let m;
  while ((m = blockRe.exec(css)) !== null) {
    const header = m[1].trim();
    if (!header || header.startsWith('@')) continue;
    for (const sel of PROTECTED_SELECTORS) {
      const escaped = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const selRe = new RegExp(`(^|[\\s,>+~(])${escaped}(?=$|[\\s,>+~:.[)#])`);
      if (selRe.test(header)) {
        const line = lineNumberAt(css, m.index);
        issues.push(
          `${rel}:${line} overrides protected chrome selector "${sel}" (${header.replace(/\s+/g, ' ').slice(0, 70)}). Keep chrome layout in fromjag-chrome.`,
        );
      }
    }
  }

  // 2. Check custom property declarations for protected chrome tokens
  const tokenRe = /(--[a-z0-9-]+)\s*:/gi;
  while ((m = tokenRe.exec(css)) !== null) {
    const token = m[1];
    if (PROTECTED_TOKENS.includes(token)) {
      const line = lineNumberAt(css, m.index);
      issues.push(
        `${rel}:${line} redeclares protected chrome token "${token}". Chrome tokens are owned by fromjag-chrome.`,
      );
    }
  }

  return issues;
}

function lintLayoutFile(filePath, root) {
  const raw = readFileSync(filePath, 'utf8');
  const rel = relative(root, filePath);
  const issues = [];

  if (
    /twitterCard\s*=\s*["']summary_large_image["']/.test(raw) &&
    !/\bogImage\b|\btwitterImage\b/.test(raw)
  ) {
    issues.push(
      `${rel} sets twitterCard="summary_large_image" without passing ogImage or twitterImage.`,
    );
  }
  return issues;
}

const root = resolve(process.argv[2] || process.cwd());
const styleFiles = walk(join(root, 'src', 'styles'), '.css');
const layoutFiles = walk(join(root, 'src', 'layouts'), '.astro');

const failures = [];
for (const file of styleFiles) failures.push(...lintCssFile(file, root));
for (const file of layoutFiles) failures.push(...lintLayoutFile(file, root));

if (failures.length) {
  console.error(`fromjag-chrome-lint failed (${failures.length} issue${failures.length === 1 ? '' : 's'}):`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}

console.log(
  `fromjag-chrome-lint passed (${styleFiles.length} stylesheet${styleFiles.length === 1 ? '' : 's'}, ${layoutFiles.length} layout${layoutFiles.length === 1 ? '' : 's'} checked).`,
);
