import parts from '@/styles/minis.css?inline';
import { miniClass } from './minis';

const LOOPS = import.meta.glob<string>('./*/mini.css', { query: '?inline', import: 'default', eager: true });

/** All the CSS that these cards' miniatures need, for a page that shows only a few of them. */
export function miniCss(slugs: string[]): string {
  const loops = slugs.map((slug) => {
    const css = LOOPS[`./${slug}/mini.css`];
    if (!css?.includes(`.${miniClass(slug)}`)) throw new Error(`"${slug}" has no loop at src/cards/${slug}/mini.css.`);
    return css;
  });
  return [parts, ...loops].join('\n');
}
