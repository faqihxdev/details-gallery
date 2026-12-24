import { readFile, writeFile } from 'node:fs/promises';
import type { AstroIntegration } from 'astro';

/** Run before warmCards so its hints only name stylesheets that still need a request. */
export function firstPaint(): AstroIntegration {
  return {
    name: 'first-paint',
    hooks: {
      'astro:build:done': async ({ assets, dir }) => {
        const files = [...assets.values()].flat().filter((file) => file.pathname.endsWith('.html'));
        const pages = await Promise.all(
          files.map(async (file) => {
            const html = await readFile(file, 'utf8');
            const head = html.slice(0, html.indexOf('</head>'));
            const sheets = [...head.matchAll(/<link rel="stylesheet" href="(\/[^"]+\.css)">/g)];
            return { file, html, sheets };
          }),
        );
        const shared = pages[0]!.sheets.filter(([tag]) => pages.every(({ html }) => html.includes(tag)));
        if (shared.length !== 1) throw new Error('Expected one stylesheet shared by every page.');
        const [link, href] = shared[0]!;
        const css = await readFile(new URL(href!.slice(1), dir), 'utf8');
        // Vite emits root-relative asset URLs. A page-relative one would change meaning in the head.
        if (/url\((?!["']?(?:\/|data:|https?:))|<\/style/i.test(css)) throw new Error(`Cannot inline ${href} safely.`);

        await Promise.all(
          pages.map(({ file, html }) => writeFile(file, html.replace(link, () => `<style>${css}</style>`))),
        );
      },
    },
  };
}

/** Let the bar and the mat paint while the deck's stylesheet is still on its way. */
export function deckStyles(): AstroIntegration {
  return {
    name: 'deck-styles',
    hooks: {
      'astro:build:done': async ({ dir }) => {
        const home = new URL('index.html', dir);
        const html = await readFile(home, 'utf8');
        const sheets = [...html.matchAll(/<link rel="stylesheet" href="(\/_astro\/index\.[^"]+\.css)">/g)];
        const field = /<main [^>]*data-pm-field[^>]*>/;
        if (sheets.length !== 1 || !field.test(html)) throw new Error('Expected one deck stylesheet and field.');
        const [link, href] = sheets[0]!;
        // Astro waits for head stylesheets before swapping bodies. A disabled copy lets the
        // router see the dependency without blocking the bar on a direct visit.
        const head = `<link rel="preload" as="style" href="${href}"><link rel="stylesheet" disabled href="${href}">`;
        // The bar's stylesheet hides the field until this one is in. Without it, plain links are better than none.
        const sheet = link.replace('>', ` onerror="this.parentNode.style.display='block'">`);
        await writeFile(home, html.replace(link, head).replace(field, (main) => main + sheet));
      },
    },
  };
}
