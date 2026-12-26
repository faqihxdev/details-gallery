import { readFile, writeFile } from 'node:fs/promises';
import type { AstroIntegration } from 'astro';

/**
 * Name each page's imports in its head so the browser can fetch them alongside the scripts
 * that import them. The names come from the client build's own graph.
 */
export function modulePreloads(): AstroIntegration {
  /** Each client chunk, and the chunks it imports. */
  const graph = new Map<string, string[]>();
  /** The drawing worker started by textures.ts on pages with cards. */
  let worker: string | null = null;

  const collect = (name: string, into: Set<string>): Set<string> => {
    if (into.has(name)) return into;
    const imports = graph.get(name);
    if (!imports) throw new Error(`${name} is asked for by a page but is not in the client build.`);
    into.add(name);
    for (const next of imports) collect(next, into);
    return into;
  };

  return {
    name: 'module-preloads',
    hooks: {
      'astro:config:setup': ({ updateConfig }) => {
        updateConfig({
          vite: {
            plugins: [
              {
                name: 'module-preloads:graph',
                apply: 'build',
                applyToEnvironment: (environment) => environment.name === 'client',
                writeBundle(_, bundle) {
                  for (const chunk of Object.values(bundle)) {
                    if (chunk.type === 'chunk') graph.set(chunk.fileName, chunk.imports);
                    else if (/^_astro\/plates-[^/]+\.js$/.test(chunk.fileName)) worker = chunk.fileName;
                  }
                },
              },
            ],
          },
        });
      },
      'astro:build:done': async ({ assets }) => {
        const plates = worker;
        if (!plates) throw new Error('The plates worker is missing from the client build.');
        const pages = [...assets].flatMap(([path, files]) =>
          files.filter((file) => file.pathname.endsWith('.html')).map((file) => ({ path, file })),
        );
        await Promise.all(
          pages.map(async ({ path, file }) => {
            const html = await readFile(file, 'utf8');
            const islands = [...html.matchAll(/ (?:component|renderer)-url="\/([^"]+)"/g)].map((match) => match[1]!);
            const scripts = [...html.matchAll(/<script\b(?=[^>]*\btype="module")[^>]*\bsrc="\/([^"]+)"/g)].map((match) => match[1]!);
            const modules = new Set<string>();
            for (const name of [...islands, ...scripts]) collect(name, modules);
            for (const name of scripts) modules.delete(name);
            // Card pages paint the With card's print as their largest paint; fetching the worker early saves a round trip.
            if (path.startsWith('/details/')) modules.add(plates);
            if (!modules.size) return;
            const links = [...modules].map((name) => `<link rel="modulepreload" href="/${name}">`).join('');
            await writeFile(file, html.replace('</head>', () => `${links}</head>`));
          }),
        );
      },
    },
  };
}
