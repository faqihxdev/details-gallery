import { PRINCIPLES } from '@/docs/principles';
import PARTS_CSS from '@/styles/minis.css?raw';
import { colourProblems, paletteOf, tooAlike } from './card-theme';
import { DECK, FOLDERS, RANKED } from './deck';
import { hasMini, miniClass } from './minis';
import { SKILL_GROUPS } from './types';

const MINI_CSS = import.meta.glob<string>('./*/mini.css', { query: '?raw', import: 'default', eager: true });

const DEMOS = import.meta.glob('./*/demo.ts');

/** Chrome builds a whole document for a picture like this, before the card's first paint. */
const PICTURE = 'data:image/svg+xml';

/** What Chrome animates without the main thread. Anything else in a loop repaints the deck on every frame. */
const SMOOTH = ['transform', 'translate', 'rotate', 'scale', 'opacity', 'filter'];

/** The properties a miniature's keyframes animate, apart from the smooth ones. */
function repaints(css: string): string[] {
  const loops = css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/@keyframes[^{]*\{((?:[^{}]*\{[^{}]*\})*)/g);
  const names = [...loops].flatMap(([, frames]) => [...frames.matchAll(/([\w-]+)\s*:/g)].map(([, name]) => name));
  return [...new Set(names)].filter((name) => name !== 'animation-timing-function' && !SMOOTH.includes(name));
}

const PAGES = Object.keys(import.meta.glob('../pages/details/*.astro')).map((path) =>
  path.slice(path.lastIndexOf('/') + 1, -'.astro'.length),
);

/**
 * Stops the build when the deck breaks one of its own rules. Each of these would otherwise
 * show up only as a card that looks wrong, or a link that leads nowhere.
 */
export function checkDeck(): void {
  const problems: string[] = [];
  const slugs = DECK.map((card) => card.slug);
  const ranked = RANKED.map((card) => card.slug);

  for (const slug of new Set(ranked.filter((slug, i) => ranked.indexOf(slug) !== i))) {
    problems.push(`RANKING in src/cards/deck.ts names "${slug}" twice.`);
  }
  for (const slug of FOLDERS) {
    if (!ranked.includes(slug)) problems.push(`"${slug}" is not in RANKING in src/cards/deck.ts. Place it by its scores in docs/card-scores.md.`);
  }

  if (PARTS_CSS.includes(PICTURE)) problems.push(`src/styles/minis.css has a ${PICTURE} picture. Draw it inline, in src/cards/mini-parts.ts.`);

  for (const slug of slugs) {
    if (!hasMini(slug)) problems.push(`"${slug}" has no miniature. Export its markup as mini from src/cards/${slug}/mini.ts.`);
    const css = MINI_CSS[`./${slug}/mini.css`];
    if (css === undefined) problems.push(`"${slug}" has no miniature loop at src/cards/${slug}/mini.css.`);
    else if (!css.includes(`.pm-mini.${miniClass(slug)}`)) {
      problems.push(`src/cards/${slug}/mini.css does not style .pm-mini.${miniClass(slug)}, the class of its miniature.`);
    }
    const repainted = repaints(css ?? '');
    if (repainted.length) {
      problems.push(`src/cards/${slug}/mini.css animates ${repainted.join(', ')}. Animate only ${SMOOTH.join(', ')}: see Miniatures on /design-language.`);
    }
    if (css?.includes(PICTURE)) problems.push(`src/cards/${slug}/mini.css has a ${PICTURE} picture. Draw it inline in src/cards/${slug}/mini.ts, with icon() or blocks() from src/cards/mini-parts.ts.`);
    if (!(`./${slug}/demo.ts` in DEMOS)) problems.push(`"${slug}" has no demo. Export play from src/cards/${slug}/demo.ts and give it to the Tray in its Demo.svelte.`);
    if (!PAGES.includes(slug)) problems.push(`"${slug}" has no page at src/pages/details/${slug}.astro.`);
  }
  for (const page of PAGES) {
    if (!slugs.includes(page)) problems.push(`src/pages/details/${page}.astro has no card in src/cards/deck.ts.`);
  }

  for (const card of DECK) {
    if (!SKILL_GROUPS.includes(card.group)) problems.push(`"${card.slug}" has the group "${card.group}", which is not in SKILL_GROUPS in src/cards/types.ts.`);
  }

  const principles: string[] = PRINCIPLES.map((principle) => principle.slug);
  for (const card of DECK) {
    for (const { slug } of card.principles) {
      if (!principles.includes(slug)) problems.push(`"${card.slug}" names the principle "${slug}", which is not in src/docs/principles.ts.`);
    }
    if (card.principles.length > 2) problems.push(`"${card.slug}" names ${card.principles.length} principles. Keep the one or two that explain it best.`);
  }
  for (const slug of principles) {
    if (!DECK.some((card) => card.principles.some((principle) => principle.slug === slug))) {
      problems.push(`No card shows the principle "${slug}". Name it on a card, or take it out of src/docs/principles.ts.`);
    }
  }

  // A card chooses its own colour. It has to be one a card can wear, and its own.
  for (const card of DECK) {
    for (const problem of colourProblems(card.colour)) problems.push(`"${card.slug}": ${problem}.`);
  }
  DECK.forEach((card, i) => {
    for (const other of DECK.slice(0, i)) {
      if (tooAlike(card.colour, other.colour)) {
        problems.push(`"${card.slug}" (${paletteOf(card.colour).c}) is too close in colour to "${other.slug}" (${paletteOf(other.colour).c}). Pick one further off.`);
      }
    }
  });

  if (problems.length) throw new Error(`The deck is not ready:\n- ${problems.join('\n- ')}`);
}
