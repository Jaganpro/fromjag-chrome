import { defineConfig } from 'astro/config';
import fromjagChrome from 'fromjag-chrome/astro';

export default defineConfig({
  site: 'https://fromjag.com',
  output: 'static',
  integrations: [fromjagChrome()],
});
