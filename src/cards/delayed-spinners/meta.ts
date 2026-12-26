import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Delayed spinners',
  category: 'Feedback',
  group: 'Loading, saving and status',
  colour: '#9c2f7a',
  cardSummary: 'A spinner waits a moment before it appears, and once it appears it stays long enough to be seen.',
  description:
    'A spinner that appears the moment a load starts flashes on screen for a split second when the load is quick, and a flicker makes a fast app feel unsure of itself. NN/g finds a looped animation on a wait under a second distracting, because people cannot tell what flashed. So leave the old content in place for the first few hundred milliseconds, and show a spinner only if the load is still going. Once it is up, keep it up for a minimum time, so it never blinks on and off.',
  seoDescription:
    'Refresh a team list with a spinner that shows at once, then with one that waits 400 ms and stays 600 ms. Pick load times from 150 ms to 3 s and count flashes.',
  keywords: [
    'delayed spinner',
    'loading spinner',
    'loader',
    'throbber',
    'loading indicator',
    'spinner flicker',
    'minimum display time',
    'response time',
    'perceived performance',
    'UI micro-interactions',
  ],
  doRule:
    'Wait a few hundred milliseconds before showing a spinner, and keep the old content on screen meanwhile. Once the spinner is shown, keep it up for a minimum time, even if the data arrives sooner.',
  dontRule:
    'Swap the content for a spinner the instant a load starts and take it away the instant the data lands. On a quick load that is a flash, not feedback.',
  principles: [
    {
      slug: 'response-time-limits',
      how: 'A load of a few hundred milliseconds is noticed but does not break a train of thought, so the old list can cover it with nothing added.',
    },
    {
      slug: 'feedback',
      how: 'A flash too short to read is the poor kind of feedback: it asks for a glance and has nothing to tell.',
    },
  ],
  a11y: {
    keyboard: [
      'Each card’s Refresh is an ordinary button. While a load runs it is marked aria-disabled and ignores presses, so it keeps focus from start to finish.',
      'Load time is a native radio group: Tab moves into it and the arrow keys choose a time. The Show timing switch is a checkbox with role="switch".',
    ],
    pointerAndTouch: [
      'Refresh is 40 px tall with a 44 px hit area, and the tray chips and the switch reach 44 px too. Refresh sets touch-action: manipulation, so two quick taps are two presses and not a zoom. Nothing depends on hover.',
      'The spinner sits over the list, which keeps its size, so the panel and the Refresh button do not move during a load.',
    ],
    screenReader: [
      'Each card has its own polite live region. The Without card says “Loading the team…” at once and “Team updated.” when the data lands, so on a quick load the first message is cut short by the second, much as the spinner is.',
      'The With card says nothing until the delay has passed. A quick load is announced only as “Team updated.”; a slow one adds “Still loading the team…” when its spinner appears.',
      'While the spinner shows, the list is hidden and the text “Loading…” is read in its place. Statuses are words beside their coloured dots, and the hint line says how long the spinner was shown.',
    ],
    motion:
      'Under prefers-reduced-motion the spinner stops turning and holds still beside its “Loading…” label, and the timing line is drawn whole at the start of a load instead of being uncovered as it runs.',
  },
  publishedAt: '2026-12-09',
  updatedAt: '2026-12-09',
};
