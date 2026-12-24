/** How long the slide takes. Every row takes the same time, however far it goes. */
const FIRST_MS = 320;

/** A sort soon after the last one goes quicker: whoever is flicking between orders has seen it. */
const AGAIN_MS = 250;
const SOON_MS = 2000;

export const slideMs = (sinceLast: number): number => (sinceLast < SOON_MS ? AGAIN_MS : FIRST_MS);

/** Slow at both ends, where the eye picks a row up and lets it go, but quick to answer the press. */
const EASE = 'cubic-bezier(0.3, 0, 0.2, 1)';

interface Spot {
  top: number;
  opacity: number;
}

/** Where every row is on screen now, halfway through a slide included. */
export function whereRowsAre(list: Element): Map<Element, Spot> {
  const origin = list.getBoundingClientRect().top;
  return new Map(
    Array.from(list.children, (row) => {
      const style = getComputedStyle(row);
      const opacity = style.visibility === 'hidden' ? 0 : Number(style.opacity);
      return [row, { top: row.getBoundingClientRect().top - origin, opacity }];
    }),
  );
}

/** Puts every row where it belongs, with no more motion. */
export function stopRows(list: Element): void {
  for (const row of list.children) for (const running of row.getAnimations()) running.cancel();
}

/**
 * Plays every row from where it was to where the new order put it. Rows on the board slide, rows
 * that left fade out where they were, and rows that arrived fade in where they belong.
 */
export function slideRows(before: ReadonlyMap<Element, Spot>, list: Element, duration: number): void {
  stopRows(list);
  const after = whereRowsAre(list);
  for (const [row, to] of after) {
    const from = before.get(row);
    if (!from || (from.opacity === 0 && to.opacity === 0)) continue;
    const shift = `translateY(${from.top - to.top}px)`;
    let frames: Keyframe[];
    if (to.opacity === 0) {
      frames = [
        { transform: shift, opacity: from.opacity, visibility: 'visible' },
        { transform: shift, opacity: 0, visibility: 'visible', offset: 0.5 },
        { transform: shift, opacity: 0, visibility: 'visible' },
      ];
    } else if (from.opacity === 0) {
      frames = [{ opacity: 0 }, { opacity: 1 }];
    } else if (from.top !== to.top || from.opacity !== 1) {
      frames = [{ transform: shift, opacity: from.opacity }, { transform: 'none', opacity: 1 }];
    } else {
      continue;
    }
    row.animate(frames, { duration, easing: EASE });
  }
}
