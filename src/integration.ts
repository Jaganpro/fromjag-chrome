import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';

const here = dirname(fileURLToPath(import.meta.url));

/**
 * Copies Jag Press webfonts into the site's `public/fonts` directory so
 * existing `/fonts/JagPress-*.woff2` preloads keep working.
 */
export default function fromjagChrome(): AstroIntegration {
  return {
    name: 'fromjag-chrome',
    hooks: {
      'astro:config:setup': ({ config }) => {
        const publicDir = fileURLToPath(config.publicDir);
        const dest = join(publicDir, 'fonts');
        mkdirSync(dest, { recursive: true });
        const src = join(here, 'fonts');
        if (!existsSync(src)) return;
        for (const file of [
          'JagPress-Regular.woff2',
          'JagPress-Medium.woff2',
          'JagPress-Italic.woff2',
          'JagPress-MediumItalic.woff2',
          'OFL-JagPress.txt',
        ]) {
          cpSync(join(src, file), join(dest, file));
        }
      },
    },
  };
}
