/**
 * The held phone, drawn on a 320 by 320 stage for a right hand. A left hand mirrors the
 * hand and its reach; the phone's screen is never mirrored, so its parts are placed per side.
 */
export type Hand = 'right' | 'left';
export type Placement = 'top' | 'bottom';

export interface Point {
  x: number;
  y: number;
}

export const STAGE = 320;

export const PHONE = { width: 160, height: 306, top: 6, bezel: 6 } as const;

/** Phone's left edge for each hand, so the hand has room on its own side. */
export const PHONE_LEFT: Record<Hand, number> = { right: 70, left: 90 };

/** Where the thumb pivots, in the right hand's frame. */
export const PIVOT: Point = { x: 250, y: 298 };

/** Easy and stretch radii around the pivot. Past the stretch, the grip has to shift. */
export const REACH = { easy: 150, stretch: 195 } as const;

/** The thumb's pad sits this far from the pivot when the thumb is neither drawn in nor out. */
export const PAD = 100;

export const REST = { angle: -128, out: 0 } as const;

/** The action's centre on the screen, in screen coordinates (screen is 148 by 294). */
const SCREEN_W = PHONE.width - PHONE.bezel * 2;
export const ACTION = {
  top: { right: 10, top: 24, width: 46, height: 28 },
  bottom: { side: 10, bottom: 12, width: 72, height: 36 },
} as const;
const SCREEN_H = PHONE.height - PHONE.bezel * 2;

function actionOnScreen(placement: Placement, hand: Hand): Point {
  if (placement === 'top') {
    const a = ACTION.top;
    return { x: SCREEN_W - a.right - a.width / 2, y: a.top + a.height / 2 };
  }
  const a = ACTION.bottom;
  const y = SCREEN_H - a.bottom - a.height / 2;
  return { x: hand === 'right' ? SCREEN_W - a.side - a.width / 2 : a.side + a.width / 2, y };
}

/** The action's centre on the stage, in the right hand's frame. */
export function target(placement: Placement, hand: Hand): Point {
  const s = actionOnScreen(placement, hand);
  const x = PHONE_LEFT[hand] + PHONE.bezel + s.x;
  const y = PHONE.top + PHONE.bezel + s.y;
  return { x: hand === 'right' ? x : STAGE - x, y };
}

export interface ThumbPose {
  angle: number;
  out: number;
}

export interface PhonePose {
  x: number;
  y: number;
  turn: number;
}

export const STILL: PhonePose = { x: 0, y: 0, turn: 0 };

const deg = (rad: number) => (rad * 180) / Math.PI;
const rad = (d: number) => (d * Math.PI) / 180;

export const distance = (p: Point) => Math.hypot(p.x - PIVOT.x, p.y - PIVOT.y);

export function poseFor(p: Point): ThumbPose {
  return { angle: deg(Math.atan2(p.y - PIVOT.y, p.x - PIVOT.x)), out: distance(p) - PAD };
}

/** The furthest the thumb gets toward a point it cannot reach. */
export function stretchToward(p: Point): ThumbPose {
  return { angle: poseFor(p).angle, out: REACH.stretch - 10 - PAD };
}

export const inReach = (p: Point) => distance(p) <= REACH.stretch;

/**
 * The shift of grip that brings a point within reach: the phone slides along the line from
 * the point to the pivot and tips a little in the palm. Returns the pose, in the right
 * hand's frame, and where the point ends up.
 */
export function shiftFor(p: Point): { phone: PhonePose; lands: Point } {
  const d = distance(p);
  const slide = Math.max(0, d - (REACH.stretch - 15));
  const ux = (PIVOT.x - p.x) / d;
  const uy = (PIVOT.y - p.y) / d;
  const turn = 5;
  const moved = { x: p.x + ux * slide - PIVOT.x, y: p.y + uy * slide - PIVOT.y };
  const c = Math.cos(rad(turn));
  const s = Math.sin(rad(turn));
  const lands = { x: PIVOT.x + moved.x * c - moved.y * s, y: PIVOT.y + moved.x * s + moved.y * c };
  return { phone: { x: ux * slide, y: uy * slide, turn }, lands };
}

/** Arc path helpers for the reach zones, in the right hand's frame. */
const circle = (r: number) =>
  `M ${PIVOT.x - r} ${PIVOT.y} a ${r} ${r} 0 1 0 ${r * 2} 0 a ${r} ${r} 0 1 0 ${-r * 2} 0 Z`;

export const ZONES = {
  easy: circle(REACH.easy),
  stretch: `${circle(REACH.stretch)} ${circle(REACH.easy)}`,
  shift: `M 0 0 H ${STAGE} V ${STAGE} H 0 Z ${circle(REACH.stretch)}`,
  stretchEdge: circle(REACH.stretch),
} as const;

/** The screen's rectangle on the stage, in the right hand's frame. */
export const SCREEN_RECT = {
  x: PHONE_LEFT.right + PHONE.bezel,
  y: PHONE.top + PHONE.bezel,
  width: SCREEN_W,
  height: SCREEN_H,
  radius: 17,
} as const;
