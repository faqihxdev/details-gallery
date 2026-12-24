/** The two control points of a CSS cubic-bezier(). */
export type Curve = readonly [x1: number, y1: number, x2: number, y2: number];

/** How long the panel takes at full speed, on both cards. Leaving is shorter. */
export const OPEN_MS = 300;
export const CLOSE_MS = 200;
/** Where the two cards are compared: a third of the way through the time. */
export const MARK = 1 / 3;

/** The CSS keyword ease-in-out: a slow start and a slow end. */
export const EASE_IN_OUT: Curve = [0.42, 0, 0.58, 1];
/** An ease-out that leaves at full speed. The same curve as --ease-settle. */
export const EASE_OUT: Curve = [0.22, 1, 0.36, 1];

export const cssOf = (curve: Curve): string => `cubic-bezier(${curve.join(', ')})`;

const along = (a: number, b: number, s: number) => 3 * (1 - s) ** 2 * s * a + 3 * (1 - s) * s ** 2 * b + s ** 3;

/** The share of the distance covered after a share of the time. */
export function shareAt([x1, y1, x2, y2]: Curve, time: number): number {
  let low = 0;
  let high = 1;
  for (let i = 0; i < 24; i += 1) {
    const middle = (low + high) / 2;
    if (along(x1, x2, middle) < time) low = middle;
    else high = middle;
  }
  return along(y1, y2, (low + high) / 2);
}

/** The curve in a 100 by 100 box, time to the right and distance up. */
export const pathOf = ([x1, y1, x2, y2]: Curve): string =>
  `M0 100C${x1 * 100} ${100 - y1 * 100} ${x2 * 100} ${100 - y2 * 100} 100 0`;
