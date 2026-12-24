import { readFile, writeFile } from 'node:fs/promises';
import type { AstroIntegration } from 'astro';

/** Run after modulePreloads so each card's head includes the whole import graph. */
export function warmCards(): AstroIntegration {
  return {
    name: 'warm-cards',
    hooks: {
      'astro:build:done': async ({ assets }) => {
        const routes = [...assets].flatMap(([path, files]) =>
          files.filter((file) => file.pathname.endsWith('.html')).map((file) => ({ path, file })),
        );
        const pages = await Promise.all(
          routes.map(async ({ path, file }) => {
            const html = await readFile(file, 'utf8');
            const head = html.slice(0, html.indexOf('</head>'));
            const links = head.matchAll(/<link\b(?=[^>]*\brel="(?:stylesheet|modulepreload)")[^>]*\bhref="(\/[^"]+)"/g);
            return { path, file, html, links: new Set(Array.from(links, (match) => match[1]!)) };
          }),
        );
        const cards = pages.filter((page) => page.path.startsWith('/details/'));
        const shared = [...cards[0]!.links].filter((href) => cards.every((card) => card.links.has(href)));
        const own = new Map(cards.map((card) => [card.path, [...card.links].filter((href) => !shared.includes(href))]));

        await Promise.all(
          pages.map(async ({ file, html, links }) => {
            if (!html.includes('href="/details/')) return;
            const hints = (files: string[]) => {
              const missing = files.filter((href) => !links.has(href));
              return missing.length ? ` data-warm="${missing.join(' ')}"` : '';
            };
            // The deck has separate phone and desktop links. Both look up the first by URL.
            const seen = new Set<string>();
            const result = html
              .replace(/<body\b/, () => `<body${hints(shared)}`)
              .replace(/<a\b[^>]*\bhref="(\/details\/[^"]+)"/g, (tag, path: string) => {
                if (seen.has(path)) return tag;
                seen.add(path);
                const files = own.get(path);
                if (!files) throw new Error(`No card page built for ${path}`);
                return tag + hints(files);
              });
            await writeFile(file, result);
          }),
        );
      },
    },
  };
}
