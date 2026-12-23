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
