import { ART } from '../../components/pictures';

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** How far along its way something is, 0 in the album to 1 on the page, and how fast it is going. */
export interface Body {
  x: number;
  v: number;
}

/** How hard the spring pulls on the first trip, the second, and every one after: seen before, it goes quicker. */
const PULL = [16, 19, 22];

export const pullFor = (trip: number): number => PULL[Math.min(trip, PULL.length) - 1] ?? PULL[0];

/** Moves `body` toward `target` on a critically damped spring, which can be turned round at any moment. */
export function stepSpring(body: Body, target: number, pull: number, seconds: number): void {
  const gap = body.x - target;
  const drive = body.v + pull * gap;
  const decay = Math.exp(-pull * seconds);
  body.x = Math.min(1, Math.max(0, target + (gap + drive * seconds) * decay));
  body.v = (body.v - pull * drive * seconds) * decay;
}

export const isSettled = (body: Body, target: number): boolean =>
  Math.abs(body.x - target) < 0.002 && Math.abs(body.v) < 0.05;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** The size at which the whole drawing covers `rect`, as `object-fit: cover` would have it. */
export const coverScale = (rect: Rect): number => Math.max(rect.width / ART.width, rect.height / ART.height);

/**
 * The whole drawing is laid out at its size on the page, then moved and scaled with a transform and
 * cropped with a clip, so it can change shape on the way without being stretched or laid out again.
 */
export function place(home: Rect, page: Rect, t: number, corner: number): { transform: string; clip: string } {
  const full = coverScale(page);
  const scale = mix(coverScale(home), full, t) / full;
  const width = mix(home.width, page.width, t);
  const height = mix(home.height, page.height, t);
  const cx = mix(home.x + home.width / 2, page.x + page.width / 2, t);
  const cy = mix(home.y + home.height / 2, page.y + page.height / 2, t);
  const w = ART.width * full;
  const h = ART.height * full;
  const cropX = Math.max(0, (w - width / scale) / 2);
  const cropY = Math.max(0, (h - height / scale) / 2);
  return {
    transform: `translate(${(cx - w / 2).toFixed(2)}px, ${(cy - h / 2).toFixed(2)}px) scale(${scale.toFixed(5)})`,
    clip: `inset(${cropY.toFixed(2)}px ${cropX.toFixed(2)}px round ${((corner * (1 - t)) / scale).toFixed(2)}px)`,
  };
}

/** How far the picture's middle has to go between the two places. */
export const distance = (a: Rect, b: Rect): number =>
  Math.hypot(b.x + b.width / 2 - a.x - a.width / 2, b.y + b.height / 2 - a.y - a.height / 2);
