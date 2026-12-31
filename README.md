# fromjag-chrome

Shared banner, header, footer, plate index, fonts, and paper/night theme for the fromjag.com family of Astro sites, plus a reusable visual check.

This repository contains design code that is already public on the live sites.

## Install

```bash
npm install github:Jaganpro/fromjag-chrome#v1.1.0
```

No build step runs at install time, and the GitHub tag is public, so no auth is required. The package works with Astro 5. Import only the pieces a page needs; unused components and the garden runtime stay out of the bundle.

## Component API

### `<SiteChrome>`

Full document chrome: pre-paint theme script, garden banner, header, content shell, footer, and footer garden band.

| Prop | Type | Notes |
| --- | --- | --- |
| `site` | `'blog' \| 'photographs' \| 'river-house' \| 'cellar' \| 'tango' \| 'yoga'` | Current plate |
| `nav` | `{ href, label, current?, section? }[]` | Per-site links |
| `title` | `string` | Document title |
| `description` | `string` | Optional meta description |
| `artMeta` | `ArtPostMeta` | Optional garden seed, terroir, scenes |
| `showArtBands` | `boolean` | Default `true` |
| `copyright` | `string` | Default `Copyright 2026 · Jag` |
| `brand` | `string` | Default `Jag` |
| `wide` | `boolean` | Wider content shell |
| `siteName` | `string` | `og:site_name`. Defaults to the current plate name |
| `twitterCard` | `'summary' \| 'summary_large_image'` | Default `summary` |
| `ogImage` | `string` | Optional `og:image` |
| `twitterImage` | `string` | Optional `twitter:image`. Falls back to `ogImage` |
| `viewTransitions` | `boolean` | Astro `ClientRouter`. Default `true` |
| `fontPreload` | `boolean` | Preload `/fonts/JagPress-Regular.woff2` and Italic. Default `true` |
| `canonicalUrl` | `string` | Optional canonical URL |
| `ogType` | `'website' \| 'article'` | Default `website` |
| `noIndex` | `boolean` | Adds `noindex, nofollow` |

`<SiteChrome>` also exposes a named `head` slot for extra tags:

```astro
<SiteChrome site="cellar" nav={nav} title="The Cellar" siteName="The Cellar" twitterCard="summary">
  <link slot="head" rel="alternate" type="application/rss+xml" href="/rss.xml" />
  <h1>Hello</h1>
</SiteChrome>
```

```astro
---
import SiteChrome from 'fromjag-chrome/components/SiteChrome.astro';

const nav = [
  { href: '/', label: 'Posts' },
  { href: '/about', label: 'About' },
];
---

<SiteChrome site="blog" nav={nav} title="Jag" description="Field notes">
  <h1>Hello</h1>
</SiteChrome>
```

### Piecemeal components

Use these when a site keeps its own `<html>` layout:

- `<Banner site="tango" />` — watercolor garden header, top-left `Copyright 2026 — Jag`, top-right plate caption, `ƒ/1.4` bracket, and the hidden List of Plates
- `<Banner site="tango" band="footer" />` — garden meadow footer band
- `<SiteHeader nav={nav} />` — Jag wordmark and the links you pass in
- `<SiteFooter />` — copyright line plus paper/night toggle
- `<PlateIndex site="yoga" />` — plate caption and List of Plates
- `<ThemeScript />` — pre-paint paper/night script (`?theme=light|dark`, then `localStorage.theme`, default paper)

```astro
---
import Banner from 'fromjag-chrome/components/Banner.astro';
import SiteHeader from 'fromjag-chrome/components/SiteHeader.astro';
import SiteFooter from 'fromjag-chrome/components/SiteFooter.astro';
import ThemeScript from 'fromjag-chrome/components/ThemeScript.astro';
import 'fromjag-chrome/styles.css';
---
```

`<SiteChrome>` already imports the shared CSS. If you compose the pieces yourself, import `fromjag-chrome/styles.css`.

### Plate list

`src/plates.ts` is the single list of plates:

| Plate | Name | Descriptor | URL |
| --- | --- | --- | --- |
| Pl. I | Blog | architecture & AI | https://fromjag.com |
| Pl. II | Photographs | portraits, dance & travel | https://photography.fromjag.com |
| Pl. III | The River House | White Stone, Virginia | https://retreat.fromjag.com |
| Pl. IV | The Cellar | wine notes | https://cellar.fromjag.com |
| Pl. V | Tango | Argentine tango | https://tango.fromjag.com |
| Pl. VI | Yoga | Bikram yoga | https://yoga.fromjag.com |

A new site is one additional object in that array, then a tagged release.

The garden banner is identical across sites. Per-page terroir still comes from `artMeta`.

### Fonts

Jag Press is bundled. `<SiteChrome>` loads it through the package CSS. To keep existing `/fonts/JagPress-*.woff2` preloads, add the integration:

```js
import { defineConfig } from 'astro/config';
import fromjagChrome from 'fromjag-chrome/astro';

export default defineConfig({
  integrations: [fromjagChrome()],
});
```

## Adopt the package in a site

1. Install the tag: `npm install github:Jaganpro/fromjag-chrome#v1.1.0`
2. Replace the copied banner, header, footer, plate index, theme script, tokens, and chrome CSS with the components above.
3. Keep page-specific CSS in the site repo.
4. Pass that site's `site` key and `nav` links.
5. Remove the local copies of `src/art`, `tokens.css`, and the shared chrome rules once the site builds against the package.
6. Add the caller workflow below and require the status check in branch protection.

Nav links stay in each site. Only the plate list, garden, and chrome live here.

## Visual check workflow

Reusable workflow: `.github/workflows/visual-check.yml` (`on: workflow_call`).

It builds the calling site, serves the static output, and uses Playwright to:

1. Screenshot each listed page at 375, 1024, and 1440 widths in paper and night, then upload the PNGs as artifacts
2. Fail if the header is covered: `document.elementFromPoint` at the center of the Jag wordmark and of each nav link must return that element or a descendant, in both themes and all widths
3. Fail on horizontal overflow at 375
4. Open the List of Plates from the plate caption and close it with Escape
5. Optionally compare the chrome region against shared baselines with a tolerance

### Sample caller workflow

Save this as `.github/workflows/visual-check.yml` in a site repo:

```yaml
name: visual check

on:
  pull_request:

jobs:
  visual-check:
    uses: Jaganpro/fromjag-chrome/.github/workflows/visual-check.yml@v1.1.0
    with:
      pages: '/,/about'
```

Optional inputs: `working-directory`, `dist-dir`, `node-version`, `pixel-compare`, `baseline-dir`, `tolerance`.

### Required status check

In the site repo's branch protection for `main`, require this check:

```text
visual-check / fromjag-visual-check
```

GitHub names a reusable-workflow check `{caller job id} / {called job name}`. The caller job id above is `visual-check`; the called job name is `fromjag-visual-check`.

## Demo

```bash
cd demo
npm install
npm run dev
```

The demo is a tiny Astro site that consumes this package through `file:..`.

## Local visual check

```bash
cd demo
npm install
npm run build
npx playwright install chromium
node ../scripts/visual-check.mjs --dist dist --pages /,/about --out visual-check-artifacts
```

## Release

`v1.1.0` is the install tag. Bump `package.json`, tag, and push the tag when chrome changes.

## Upgrade from v1.0.0

v1.1.0 is backward compatible. Existing `<SiteChrome site nav title>` usage keeps working.

To adopt v1.1.0 in a site:

1. Change the dependency to `github:Jaganpro/fromjag-chrome#v1.1.0` and run `npm install`.
2. Point the caller workflow at `@v1.1.0`.
3. Optional, but recommended so Open Graph matches the old layouts:
   - Pass `siteName` with the site's public name (`The Cellar`, `The River House`, and so on). If omitted, `og:site_name` uses the plate name.
   - Pass `twitterCard="summary_large_image"` on sites that used that card.
   - Pass `ogImage` / `twitterImage` when a page has a share image.
   - Put extra head tags in `<Fragment slot="head">` or `slot="head"` on a child element.
4. Keep the `fromjag-chrome/astro` integration so the Jag Press preloads resolve at `/fonts/JagPress-*.woff2`.

v1.1.0 restores the compact banner caption terroir (`Pl. IV · The Cellar · Burgundy`), stamps the current site plate on the footer garden band, and puts `ClientRouter`, `og:site_name`, Twitter card tags, and Jag Press preloads back on `<SiteChrome>`.
