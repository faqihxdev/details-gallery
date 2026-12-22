/**
 * Portrait-proportioned (17.8em x 20.2em) live CSS miniatures tailored for
 * deck card windows. Each inherits the card's --card-c, --card-hi and --card-lo.
 * A card's markup is its mini.ts, and its loop is its mini.css.
 */
const MARKUP = import.meta.glob<string>('./*/mini.ts', { import: 'mini', eager: true });

export const hasMini = (slug: string): boolean => `./${slug}/mini.ts` in MARKUP;

/** The class a card's mini.css styles. */
export const miniClass = (slug: string): string => `mini-${slug}`;

export function getMini(slug: string): { cls: string; html: string } {
  const html = MARKUP[`./${slug}/mini.ts`];
  if (!html) throw new Error(`"${slug}" has no miniature. Export its markup as mini from src/cards/${slug}/mini.ts and style it in mini.css.`);
  return { cls: miniClass(slug), html };
}
