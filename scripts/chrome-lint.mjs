#!/usr/bin/env node
/**
 * Static shift-left guardrail for sites consuming `fromjag-chrome`.
 *
 * 1. Prevents site-level CSS from silently overriding shared chrome selectors or tokens
 *    (keeping header/footer/mobile-nav/font/motion tokens consistent across *.fromjag.com).
 * 2. Enforces universal UI Craft & Anti-Slop rules (aiforui.dev / emil-design-eng):
 *    - No `transition: all` or unnamed property transitions
 *    - No `ease-in` on UI transitions (`ease-in-out` allowed)
 *    - No `scale(0)` entrances
 *    - No UI transition durations > 300ms (unless annotated with `ui-craft-ok:`)
 *    - No layout-thrashing properties (`height`/`width`/`top`/`left`/`margin`/`padding`) in `@keyframes`
 *    - Every `:hover` rule modifying `transform` must live inside `@media (hover: hover) and (pointer: fine)`
 *    - Never set `user-select: none` on `html` or `body`
 *    - Never use `position: fixed` overlays inside consumer pages (`.shell` sits at `z-index: 2` under `.art-band--header` `z-index: 3` & `.site-header` `z-index: 20`; use native `<dialog>` + `.showModal()` Top Layer instead)
 * 3. Checks shared SiteChrome metadata contracts.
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
  '--ease-out',
  '--ease-in-out',
  '--dur-press',
  '--dur-fast',
  '--dur-ui',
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

function parseRuleBlocks(rawCss) {
  const css = stripCssComments(rawCss);
  const stack = [];
  const rules = [];
  let tokenStart = 0;
  let i = 0;

  while (i < css.length) {
    const ch = css[i];
    if (ch === '{') {
      const header = css.slice(tokenStart, i).trim();
      const startLine = lineNumberAt(css, tokenStart);
      stack.push({ header, startIdx: i + 1, startLine, isAt: header.startsWith('@') });
      tokenStart = i + 1;
    } else if (ch === '}') {
      const top = stack.pop();
      if (top && !top.isAt) {
        const body = css.slice(top.startIdx, i);
        const rawBody = rawCss.slice(top.startIdx, i);
        rules.push({
          selector: top.header,
          body,
          rawBody,
          line: top.startLine,
          atStack: stack.filter((s) => s.isAt).map((s) => s.header),
        });
      }
      tokenStart = i + 1;
    } else if (ch === ';' && (!stack.length || stack[stack.length - 1].isAt)) {
      tokenStart = i + 1;
    }
    i++;
  }
  return rules;
}

function lintCssFile(filePath, root, { checkProtected = true } = {}) {
  const raw = readFileSync(filePath, 'utf8');
  const css = stripCssComments(raw);
  const rel = relative(root, filePath);
  const issues = [];
  const rules = parseRuleBlocks(raw);

  if (checkProtected) {
    // 1. Protected chrome selectors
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

    // 2. Protected chrome & motion tokens
    const tokenRe = /(--[a-z0-9-]+)\s*:/gi;
    while ((m = tokenRe.exec(css)) !== null) {
      const token = m[1];
      if (PROTECTED_TOKENS.includes(token)) {
        const line = lineNumberAt(css, m.index);
        issues.push(
          `${rel}:${line} redeclares protected chrome token "${token}". Shared tokens are owned by fromjag-chrome.`,
        );
      }
    }
  }

  // 3. Universal UI Craft & Anti-Slop rules (aiforui.dev)
  for (const rule of rules) {
    const inHoverCapMedia = rule.atStack.some(
      (a) => /@media/i.test(a) && /hover\s*:\s*hover/i.test(a) && /pointer\s*:\s*fine/i.test(a),
    );
    const inKeyframes = rule.atStack.some((a) => /^@keyframes\b/i.test(a));

    const decls = rule.body.split(';');
    let offset = 0;
    for (const part of decls) {
      const decl = part.trim();
      const rawHint = rule.rawBody.slice(offset, offset + part.length + 40);
      offset += part.length + 1;
      if (!decl || !decl.includes(':')) continue;
      const colonIdx = decl.indexOf(':');
      const prop = decl.slice(0, colonIdx).trim().toLowerCase();
      const val = decl.slice(colonIdx + 1).trim();
      const okBypass = /ui-craft-ok:/i.test(rawHint) || /ui-craft-ok:/i.test(rule.rawBody);

      if (prop === 'transition' && !/^none$/i.test(val)) {
        const layers = val.split(/,(?![^(]*\))/);
        for (const layer of layers) {
          const t = layer.trim();
          if (/^all\b/i.test(t) || /^\d/.test(t) || /^\.\d/.test(t)) {
            issues.push(
              `${rel}:${rule.line} (${rule.selector}) uses "${prop}: ${val}". Always name explicit transition properties; never use "all".`,
            );
          }
          if (/(?<![a-z-])ease-in(?!-out)\b/i.test(t) && !okBypass) {
            issues.push(
              `${rel}:${rule.line} (${rule.selector}) uses "ease-in" in "${val}". Use ease-out / var(--ease-out) on UI transitions.`,
            );
          }
          if (!okBypass) {
            const msMatch = t.match(/\b(\d+(?:\.\d+)?)ms\b/i);
            const sMatch = t.match(/\b(\d+(?:\.\d+)?)s\b/i);
            const ms = msMatch ? parseFloat(msMatch[1]) : sMatch ? parseFloat(sMatch[1]) * 1000 : 0;
            if (ms > 300) {
              issues.push(
                `${rel}:${rule.line} (${rule.selector}) has transition duration ${ms}ms (> 300ms). Keep UI transitions <= 300ms or document an exception with /* ui-craft-ok: ... */.`,
              );
            }
          }
        }
      }

      if (prop === 'transform' && /\bscale[XY3d]*\(\s*0(?:\.0+)?\s*(?:,|\))/i.test(val)) {
        issues.push(
          `${rel}:${rule.line} (${rule.selector}) uses "${val}". Never animate from scale(0); start from scale(0.9-0.97) + opacity: 0.`,
        );
      }

      if (
        inKeyframes &&
        ['height', 'width', 'top', 'left', 'right', 'bottom', 'margin', 'padding'].includes(prop) &&
        !okBypass
      ) {
        issues.push(
          `${rel}:${rule.line} animates layout property "${prop}" inside @keyframes. Use transform/opacity instead.`,
        );
      }

      if (
        prop === 'transform' &&
        /:hover\b/.test(rule.selector) &&
        !inHoverCapMedia &&
        !okBypass
      ) {
        issues.push(
          `${rel}:${rule.line} (${rule.selector}) applies transform on :hover outside @media (hover: hover) and (pointer: fine). Gate hover motion to prevent sticky touch states.`,
        );
      }

      if (
        (prop === 'user-select' || prop === '-webkit-user-select') &&
        /^none$/i.test(val) &&
        /(^|,)\s*(html|body)\b/i.test(rule.selector)
      ) {
        issues.push(
          `${rel}:${rule.line} sets "${prop}: none" on "${rule.selector}". Restrict user-select: none to interactive controls only.`,
        );
      }

      if (checkProtected && prop === 'position' && /^fixed$/i.test(val) && !okBypass) {
        issues.push(
          `${rel}:${rule.line} (${rule.selector}) uses "position: fixed". Page content lives inside .shell (z-index: 2), so fixed overlays are occluded by .art-band--header (z-index: 3) and .site-header (z-index: 20). Use a native <dialog> opened via .showModal() (Top Layer) instead.`,
        );
      }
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
const pkgPath = join(root, 'package.json');
const isSelfChromeRepo =
  existsSync(pkgPath) && JSON.parse(readFileSync(pkgPath, 'utf8')).name === 'fromjag-chrome';
const styleFiles = walk(join(root, 'src', 'styles'), '.css');
const layoutFiles = walk(join(root, 'src', 'layouts'), '.astro');

const failures = [];
for (const file of styleFiles) {
  failures.push(...lintCssFile(file, root, { checkProtected: !isSelfChromeRepo }));
}
for (const file of layoutFiles) failures.push(...lintLayoutFile(file, root));

if (failures.length) {
  console.error(`fromjag-chrome-lint failed (${failures.length} issue${failures.length === 1 ? '' : 's'}):`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}

console.log(
  `fromjag-chrome-lint passed (${styleFiles.length} stylesheet${styleFiles.length === 1 ? '' : 's'}, ${layoutFiles.length} layout${layoutFiles.length === 1 ? '' : 's'} checked; chrome & UI craft rules clean).`,
);
