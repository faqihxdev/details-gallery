import { PALETTE } from './card-theme';
import { DECK } from './deck';
import { hasMini } from './minis';
import type { Hue } from './types';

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
    if (!PAGES.includes(slug)) problems.push(`"${slug}" has no page at src/pages/details/${slug}.astro.`);
  }
  for (const page of PAGES) {
    if (!slugs.includes(page)) problems.push(`src/pages/details/${page}.astro has no card in src/cards/deck.ts.`);
  }

  const used = new Map<Hue, string[]>((Object.keys(PALETTE) as Hue[]).map((hue) => [hue, []]));
  for (const card of DECK) used.get(card.hue)?.push(card.slug);
  const counts = [...used.values()].map((cards) => cards.length);
  const least = Math.min(...counts);
  for (const [hue, cards] of used) {
    if (cards.length - least > 1) {
      const free = [...used].filter(([, list]) => list.length === least).map(([name]) => name);
      problems.push(`${hue} is used by ${cards.join(', ')} while ${free.join(', ')} ${free.length === 1 ? 'is' : 'are'} used less. Give the newest of them one of those.`);
    }
  }

  if (problems.length) throw new Error(`The deck is not ready:\n- ${problems.join('\n- ')}`);
}
