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
