import { readFile, writeFile } from 'node:fs/promises';
import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';
import sitemap from '@astrojs/sitemap';
import { firstPaint } from './src/build/first-paint.ts';
import { modulePreloads } from './src/build/module-preloads.ts';
import { warmCards } from './src/build/warm-cards.ts';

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
    firstPaint(),
    warmCards(),
    sitemap({
      filter: (page) => !page.endsWith('/404') && !page.endsWith('/404/'),
    }),
    {
      name: 'deck-styles',
      hooks: {
        'astro:build:done': async ({ dir }) => {
          const home = new URL('index.html', dir);
          const html = await readFile(home, 'utf8');
          const sheets = [...html.matchAll(/<link rel="stylesheet" href="(\/_astro\/index\.[^"]+\.css)">/g)];
          const field = /<main [^>]*data-pm-field[^>]*>/;
          if (sheets.length !== 1 || !field.test(html)) throw new Error('Expected one deck stylesheet and field.');
          const [link, href] = sheets[0];
          // Astro waits for head stylesheets before swapping bodies. A disabled copy lets the
          // router see the dependency without blocking the bar on a direct visit.
          const head = `<link rel="preload" as="style" href="${href}"><link rel="stylesheet" disabled href="${href}">`;
          await writeFile(home, html.replace(link, head).replace(field, (main) => main + link));
        },
      },
    },
  ],
});
