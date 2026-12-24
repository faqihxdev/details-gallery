import { readFile, writeFile } from 'node:fs/promises';
import type { AstroIntegration } from 'astro';

/**
 * Name each page's imports in its head so the browser can fetch them alongside the scripts
 * that import them. The names come from the client build's own graph.
 */
export function modulePreloads(): AstroIntegration {
  /** Each client chunk, and the chunks it imports. */
  const graph = new Map<string, string[]>();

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
                  }
                },
              },
            ],
          },
        });
      },
      'astro:build:done': async ({ assets }) => {
        const pages = [...assets.values()].flat().filter((file) => file.pathname.endsWith('.html'));
        await Promise.all(
          pages.map(async (file) => {
            const html = await readFile(file, 'utf8');
            const islands = [...html.matchAll(/ (?:component|renderer)-url="\/([^"]+)"/g)].map((match) => match[1]!);
            const scripts = [...html.matchAll(/<script\b(?=[^>]*\btype="module")[^>]*\bsrc="\/([^"]+)"/g)].map((match) => match[1]!);
            const modules = new Set<string>();
            for (const name of [...islands, ...scripts]) collect(name, modules);
            for (const name of scripts) modules.delete(name);
            if (!modules.size) return;
            const links = [...modules].map((name) => `<link rel="modulepreload" href="/${name}">`).join('');
            await writeFile(file, html.replace('</head>', () => `${links}</head>`));
          }),
        );
      },
    },
  };
}
