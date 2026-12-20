import { colourProblems, paletteOf, tooAlike } from './card-theme';
import { DECK } from './deck';
import { getMini, hasMini } from './minis';
import { SKILL_GROUPS } from '@/docs/site';

const MINI_CSS = import.meta.glob<string>('./*/mini.css', { query: '?raw', import: 'default', eager: true });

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

  for (const slug of new Set(slugs.filter((slug, i) => slugs.indexOf(slug) !== i))) {
    problems.push(`Two cards share the slug "${slug}".`);
  }

  for (const slug of slugs) {
    if (!hasMini(slug)) problems.push(`"${slug}" has no miniature in src/cards/minis.ts.`);
    const css = MINI_CSS[`./${slug}/mini.css`];
    if (css === undefined) problems.push(`"${slug}" has no miniature loop at src/cards/${slug}/mini.css.`);
    else if (hasMini(slug) && !css.includes(`.pm-mini.${getMini(slug).cls}`)) {
      problems.push(`src/cards/${slug}/mini.css does not style .pm-mini.${getMini(slug).cls}, its class in src/cards/minis.ts.`);
    }
    if (!PAGES.includes(slug)) problems.push(`"${slug}" has no page at src/pages/details/${slug}.astro.`);
  }
  const grouped = SKILL_GROUPS.flatMap((group) => group.slugs);
  for (const slug of slugs) {
    const count = grouped.filter((item) => item === slug).length;
    if (count !== 1) problems.push(`"${slug}" is in ${count} groups of SKILL_GROUPS in src/docs/site.ts; it needs exactly one.`);
  }
  for (const slug of grouped) {
    if (!slugs.includes(slug)) problems.push(`SKILL_GROUPS in src/docs/site.ts names "${slug}", which is not in the deck.`);
  }
  for (const page of PAGES) {
    if (!slugs.includes(page)) problems.push(`src/pages/details/${page}.astro has no card in src/cards/deck.ts.`);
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
