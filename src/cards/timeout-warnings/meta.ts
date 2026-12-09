import type { CardMeta } from '../types';

export const meta: CardMeta = {
  slug: 'timeout-warnings',
  title: 'Timeout warnings',
  medium: 'Signed-in sessions and timed forms',
  category: 'Feedback',
  family: 'Feedback',
  colour: '#d9480f',
  cardSummary: 'Before a session runs out, a countdown offers more time, and nothing typed is lost.',
  description:
    'Sessions end for good reasons, but the clock is hidden. Typing a long message does not reach the server, so it does not count as activity, and someone halfway through a careful answer can be signed out without notice and come back to an empty form. A warning a few minutes before the end shows the time left and lets them stay signed in with one press. If the time runs out anyway, the text they had typed is kept and put back after they sign in again.',
  seoDescription:
    'Type a message while a session runs down. One signs you out without notice and loses the text; the other warns you first and keeps what you typed.',
  keywords: [
    'session timeout warning',
    'session expired',
    'timeout dialog',
    'WCAG 2.2.1 timing adjustable',
    'lost form data',
    'alertdialog',
    'UI micro-interactions',
  ],
  doRule:
    'Warn people a few minutes before a session ends, with the time left and a Stay signed in button, and give them at least 20 seconds to press it. If it ends anyway, keep what they typed and put it back after they sign in.',
  dontRule:
    'End a session without warning, or let it throw away what someone has typed but not yet sent.',
  a11y: {
    keyboard: [
      'The warning moves focus into itself only when focus was in that card, so someone typing in the other card keeps their place. Tab and Shift+Tab stay inside it, and Escape stays signed in.',
      'Stay signed in sends focus back to where it was, with the caret where you left it. When a session ends, focus moves to the “Your session has expired” heading, and Sign in puts it back in the message with the caret at the end.',
    ],
    pointerAndTouch: [
      'The buttons have 44 px hit areas, and the message field uses 16 px text, so phones do not zoom in on it. Start both fills both cards with a message and starts their clocks; Skip ahead moves them on to 3 minutes 30 seconds left.',
      'Each clock stops while its card is less than half in view, or the tab is in the background, so a session never ends unseen.',
    ],
    screenReader: [
      'The warning has role="alertdialog" and aria-modal="true", is named by its title and described by a line that gives the minutes left. The fast-moving countdown is hidden from screen readers.',
      'Time left is announced politely once a minute, not every second, and the end of a session, staying signed in and signing back in are each announced once. The clock, counts and hint are plain text, not live regions.',
    ],
    motion:
      'The shade fades in and the warning rises a few pixels as it opens. Under prefers-reduced-motion both appear at once; the clock still counts down in text.',
  },
  publishedAt: '2026-12-10',
  updatedAt: '2026-12-10',
};
