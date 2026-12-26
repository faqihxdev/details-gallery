import type { AstroIntegration } from 'astro';

/** Rewrites demo pseudo-classes in Vite's PostCSS pass so hand.ts drives states without CSSOM writes. */

const STATES = { hover: 'data-hand-over', active: 'data-hand-down', 'focus-visible': 'data-hand-focus' } as const;
const PSEUDO_RE = /(['"])(?:\\.|(?!\1).)*\1|:(hover|active|focus-visible)(?![\w-])/g;
const GROUP_AT = /^(?:media|supports|container|layer|scope)$/i;
const HOVER_MEDIA = /\(\s*hover\s*:\s*hover\s*\)/i;
const HOVER_ONLY = /^(?:\(\s*(?:hover\s*:\s*hover|pointer\s*:\s*fine)\s*\)(?:\s+and\s+)?)+$/i;

type Ancestor = { type?: string; name?: string; params?: string; parent?: Ancestor };

const mapPseudos = (selector: string, map: (pseudo: string, name: keyof typeof STATES) => string) =>
  selector.replace(PSEUDO_RE, (m, q: string | undefined, name: keyof typeof STATES | undefined) => (q || !name ? m : map(m, name)));

function filterFor(id: string): ((selector: string) => boolean) | null | undefined {
  const clean = id.replaceAll('\\', '/');
  const [path] = clean.split('?');
  // Skip Svelte's pre-compile vitePreprocess pass so selectors are rewritten once, after scoping.
  if (!path || path.includes('.vite-preprocess.')) return undefined;
  if (/\/src\/styles\/(?:base|pair|kit)\.css$/.test(path)) return null;
  if (path.endsWith('/src/styles/mat.css')) return (s) => s.includes('.pm-chip');
  if (/\/src\/(?:cards|components)\//.test(path) && !path.endsWith('/mini.css') && (path.endsWith('.css') || clean.includes('type=style'))) return null;
  return undefined;
}

function ancestors(node: { parent?: Ancestor }) {
  let hoverMedia = false;
  let onlyGroup = true;
  for (let cur = node.parent; cur; cur = cur.parent) {
    if (cur.type !== 'atrule') continue;
    if (!GROUP_AT.test(cur.name ?? '')) onlyGroup = false;
    if (/^media$/i.test(cur.name ?? '') && HOVER_MEDIA.test(cur.params ?? '')) hoverMedia = true;
  }
  return { hoverMedia, onlyGroup };
}

export const handStyles = (): AstroIntegration => ({
  name: 'hand-styles',
  hooks: {
    'astro:config:setup': ({ config, updateConfig }) => {
      if (typeof config.vite.css?.postcss === 'string') {
        throw new Error(`hand-styles cannot merge with a string vite.css.postcss (${config.vite.css.postcss}).`);
      }
      updateConfig({ vite: { css: { postcss: { plugins: [{
        postcssPlugin: 'hand-styles',
        Once(root, { result }) {
          const filter = result.opts.from ? filterFor(result.opts.from) : undefined;
          if (filter === undefined) return;
          const inserts: (() => void)[] = [];

          // Clone @media (hover: hover) blocks before mutating originals so touch screens show mouse demos.
          root.walkAtRules(/^media$/i, (at) => {
            const { hoverMedia, onlyGroup } = ancestors(at);
            if (!HOVER_MEDIA.test(at.params) || hoverMedia || !onlyGroup) return;
            const copy = at.clone();
            copy.walkComments((c) => { c.remove(); });
            copy.walkAtRules((n) => { if (!GROUP_AT.test(n.name)) n.remove(); });
            let kept = 0;
            copy.walkRules((rule) => {
              if ((filter && !filter(rule.selector)) || rule.selector.includes('data-hand-')) { rule.remove(); return; }
              kept += 1;
              rule.selectors = rule.selectors.map((sel) => {
                let hadHover = false;
                const next = mapPseudos(sel, (p, name) =>
                  name === 'hover' ? ((hadHover = true), `[${STATES.hover}]`) : `:is(${p}, [${STATES[name]}])`,
                );
                return hadHover || rule.parent?.type === 'rule' ? next : `:where(html[data-hand-hover]) ${next}`;
              });
            });
            if (!kept) return;
            for (let p = 1; p; ) { p = 0; copy.walkAtRules((n) => { if (!n.nodes?.length) { n.remove(); p = 1; } }); }
            inserts.push(() => {
              if (HOVER_ONLY.test(at.params.trim())) at.after(copy.nodes);
              else { copy.params = at.params.replace(/\(\s*(?:hover\s*:\s*hover|pointer\s*:\s*fine)\s*\)/gi, '(min-width: 0px)'); at.after(copy); }
            });
          });

          root.walkRules((rule) => {
            const { hoverMedia, onlyGroup } = ancestors(rule);
            if (!onlyGroup || (filter && !filter(rule.selector)) || rule.selector.includes('data-hand-')) return;
            const next = mapPseudos(rule.selector, (p, name) => (hoverMedia && name === 'hover' ? p : `:is(${p}, [${STATES[name]}])`));
            if (next !== rule.selector) rule.selector = next;
          });
          for (const insert of inserts) insert();
        },
      }] } } } });
    },
  },
});
