import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Tooltip warmup',
  category: 'Feedback',
  group: 'Dialogs, menus and popovers',
  colour: { c: '#18a4f2', hi: '#84d6ff', lo: '#0b6fc0', k: '#0b78cf' },
  cardSummary: 'Delay the first tooltip, then show the neighbours’ at once while the group is warm.',
  description:
    'A tooltip that opens the instant a pointer touches an icon flickers every time the pointer passes through, so tooltips wait about half a second first. But once someone has waited for one label they are reading the toolbar, and making them wait again on every icon turns a glance into a chore. A shared warm state pays the delay once: while it lasts, each neighbour answers at once, and it cools a moment after the pointer leaves.',
  seoDescription:
    'Hover a toolbar with a fixed 450 ms tooltip delay, then one with a shared warmup that shows neighbouring tooltips instantly. Watch the hidden warm state.',
  keywords: [
    'tooltip delay',
    'tooltip warmup',
    'tooltip group',
    'skip delay duration',
    'hover intent',
    'toolbar UX',
    'UI micro-interactions',
  ],
  doRule:
    'Share one delay across a group of tooltips. Wait before the first, show the rest at once while the group is warm, and let it cool about a third of a second after the pointer leaves.',
  dontRule:
    'Charge the full delay on every icon. Don’t drop the delay altogether either, which makes tooltips flash under every passing pointer.',
  principles: [
    {
      slug: 'response-time-limits',
      how: 'Half a second is long enough to notice, so paid again at every icon it breaks one look along the toolbar into a row of waits.',
    },
  ],
  a11y: {
    keyboard: [
      'Each toolbar is one tab stop: Left and Right Arrow move between tools, and Home and End jump to the ends.',
      'Keyboard focus shows a label at once on both toolbars, because moving focus is deliberate. Escape dismisses it.',
    ],
    pointerAndTouch: [
      'Labels stay open while the pointer is over them, and each tool button has a hit area of at least 44 by 44 px with no gaps to fall through.',
      'Touch has no hover, so a first tap shows the label under the same warmup rule without toggling formatting; tapping an already-labelled tool toggles it.',
    ],
    screenReader: [
      'Every tool is a button with its own accessible name and aria-pressed state, so the visual label is hidden from assistive technology instead of being read twice.',
      'The hint line, warm state and counters are plain text, not live regions, so hovering never interrupts a screen reader.',
    ],
    motion:
      'The first label’s short fade and the warmup bar’s fill are skipped under prefers-reduced-motion. Labels appear at once and the bar steps between empty and full.',
  },
  publishedAt: '2026-12-02',
  updatedAt: '2026-12-02',
};
