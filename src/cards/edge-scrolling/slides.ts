export interface Slide {
  id: string;
  title: string;
}

export const SLIDES: readonly Slide[] = [
  { id: 'welcome', title: 'Welcome' },
  { id: 'thanks', title: 'Thank you' },
  { id: 'agenda', title: 'Agenda' },
  { id: 'problem', title: 'The problem' },
  { id: 'tried', title: 'What we tried' },
  { id: 'stories', title: 'Customer stories' },
  { id: 'idea', title: 'The idea' },
  { id: 'works', title: 'How it works' },
  { id: 'demo', title: 'Live demo' },
  { id: 'results', title: 'Results' },
  { id: 'costs', title: 'Costs' },
  { id: 'timeline', title: 'Timeline' },
  { id: 'team', title: 'The team' },
  { id: 'next', title: 'Next steps' },
];

/** The slide that sits near the top and belongs at the end. */
export const GOAL = 'thanks';

/** Pixels a press on a handle may wander before it becomes a drag. */
export const DEAD_ZONE = 6;

/** How long a moved row takes to slide into its new place, in ms. */
export const SETTLE_MS = 280;

/** How near the top or bottom edge the pointer has to be for the list to scroll, in px. */
export const EDGE = 40;

const SLOWEST = 60;
export const FASTEST = 480;

/** Scroll speed in px per second, from 0 at the inner side of the zone to 1 at the edge and past it. */
export const speedAt = (depth: number) => (depth <= 0 ? 0 : SLOWEST + (FASTEST - SLOWEST) * Math.min(1, depth) ** 2);

/** The tray's run, in ms, and how far from the bottom edge it holds the slide, in px. */
export const RUN = { appear: 350, travel: 700, hold: 2200, rest: 300, leave: 500, inset: 12 };

export const at = (index: number, count: number) => `position ${index + 1} of ${count}`;
export const drags = (count: number) => `${count} ${count === 1 ? 'drag' : 'drags'}`;
