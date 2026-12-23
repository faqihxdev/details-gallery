import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';
import sitemap from '@astrojs/sitemap';
import { modulePreloads } from './src/build/module-preloads.ts';

export default defineConfig({
  site: 'https://details.gallery',
  output: 'static',
  trailingSlash: 'never',
  build: {
    format: 'directory',
  },
  // src/lib/warm.ts fetches pages early. Astro's own prefetch would fetch every card a pointer crosses.
  prefetch: false,
  markdown: {
    syntaxHighlight: false,
  },
  integrations: [
    svelte(),
    modulePreloads(),
    sitemap({
      filter: (page) => !page.endsWith('/404') && !page.endsWith('/404/'),
    }),
  ],
});
