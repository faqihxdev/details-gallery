/** The drawn phone, in units of its own. Its screen is a status bar, then the page, with the toolbar over the page's foot. */
export const PHONE = { width: 204, height: 352, bezel: 6, status: 20 } as const;
export const TOOLBAR = 50;

/** What CSS measures: the page area with the toolbar away, and with the toolbar showing. */
const LARGE = PHONE.height - PHONE.bezel * 2 - PHONE.status;
const VIEWPORT = { vh: LARGE, svh: LARGE - TOOLBAR } as const;

export type Unit = keyof typeof VIEWPORT;

export const BUTTON = { height: 36, below: 22 } as const;

export const screenHeight = (unit: Unit) => VIEWPORT[unit];

/** How much of the button is on show, from 0 to 1, with the page scrolled this far and this much of the toolbar slid away. */
export function shownPart(unit: Unit, scrolled: number, away: number): number {
  const top = VIEWPORT[unit] - BUTTON.below - BUTTON.height - scrolled;
  const edge = LARGE - TOOLBAR + away;
  const from = Math.max(0, top);
  const to = Math.min(edge, top + BUTTON.height);
  return Math.max(0, Math.min(1, (to - from) / BUTTON.height));
}
