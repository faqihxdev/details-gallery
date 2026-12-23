import { colourProblems, paletteOf, tooAlike } from './card-theme';
import { DECK, FOLDERS, RANKED } from './deck';
import { hasMini, miniClass } from './minis';
import { SKILL_GROUPS } from './types';

const MINI_CSS = import.meta.glob<string>('./*/mini.css', { query: '?raw', import: 'default', eager: true });

/** What Chrome animates without the main thread. Anything else in a loop repaints the deck on every frame. */
const SMOOTH = ['transform', 'translate', 'rotate', 'scale', 'opacity', 'filter'];

/** Miniatures that still animate something else. Convert one and take it off. Never add one. */
const REPAINTING = [
  'safe-triangle',
  'thumb-reach',
  'tooltip-warmup',
  'unobscured-focus',
  'kept-drafts',
  'ime-safe-enter',
  'timeout-warnings',
  'keyboard-reordering',
  'focus-return',
  'actions-without-hover',
  'one-name-field',
  'not-colour-alone',
  'hoverable-popovers',
  'steady-caret',
  'editable-suggestions',
  'scroll-safe-numbers',
  'dirty-dialog-guard',
  'literal-usernames',
  'skip-link',
  'room-for-errors',
  'back-closes-previews',
  'two-step-backspace',
  'slider-precision',
  'scroll-edge-shadows',
  'natural-sorting',
  'undo-over-confirm',
  'patient-validation',
  'enabled-submit',
  'edit-in-place',
  'one-time-codes',
  'still-carousels',
  'soft-limits',
  'type-to-select',
  'layered-escape',
  'matching-keyboards',
  'state-in-the-address',
  'sign-in-return',
  'wrap-long-strings',
  'instant-cached-views',
  'follow-new-messages',
  'axis-locking',
  'edge-scrolling',
  'steady-viewport-height',
  'clean-pasted-text',
  'paste-to-attach',
  'busy-buttons',
  'delayed-spinners',
  'selectable-cards',
  'matched-fallback-fonts',
  'delayed-list-removal',
  'middle-truncation',
  'resting-pointer',
  'roving-focus',
  'whole-characters',
  'typing-safe-shortcuts',
  'latest-results',
  'no-click-through',
  'no-focus-zoom',
  'no-sticky-hover',
  'early-uploads',
  'enter-key-hints',
  'concentric-corners',
  'optical-alignment',
];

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

  for (const slug of slugs) {
    if (!hasMini(slug)) problems.push(`"${slug}" has no miniature. Export its markup as mini from src/cards/${slug}/mini.ts.`);
    const css = MINI_CSS[`./${slug}/mini.css`];
    if (css === undefined) problems.push(`"${slug}" has no miniature loop at src/cards/${slug}/mini.css.`);
    else if (!css.includes(`.pm-mini.${miniClass(slug)}`)) {
      problems.push(`src/cards/${slug}/mini.css does not style .pm-mini.${miniClass(slug)}, the class of its miniature.`);
    }
    const repainted = repaints(css ?? '');
    if (repainted.length && !REPAINTING.includes(slug)) {
      problems.push(`src/cards/${slug}/mini.css animates ${repainted.join(', ')}. Animate only ${SMOOTH.join(', ')}: see Miniatures on /design-language.`);
    }
    if (!repainted.length && REPAINTING.includes(slug)) problems.push(`"${slug}" no longer repaints. Take it off REPAINTING in src/cards/check.ts.`);
    if (!PAGES.includes(slug)) problems.push(`"${slug}" has no page at src/pages/details/${slug}.astro.`);
  }
  for (const page of PAGES) {
    if (!slugs.includes(page)) problems.push(`src/pages/details/${page}.astro has no card in src/cards/deck.ts.`);
  }

  for (const card of DECK) {
    if (!SKILL_GROUPS.includes(card.group)) problems.push(`"${card.slug}" has the group "${card.group}", which is not in SKILL_GROUPS in src/cards/types.ts.`);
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
