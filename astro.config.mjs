import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';
import sitemap from '@astrojs/sitemap';
import { deckStyles, firstPaint } from './src/build/first-paint.ts';
import { handStyles } from './src/build/hand-styles.ts';
import { modulePreloads } from './src/build/module-preloads.ts';
import { shareImages } from './src/build/share-images.ts';
import { warmCards } from './src/build/warm-cards.ts';

export default defineConfig({
  site: 'https://details.gallery',
  output: 'static',
  devToolbar: { enabled: false },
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
    handStyles(),
    modulePreloads(),
    firstPaint(),
    warmCards(),
    sitemap({
      filter: (page) => !page.endsWith('/404') && !page.endsWith('/404/'),
    }),
    deckStyles(),
    shareImages(),
  ],
});
