import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Follow new messages',
  category: 'Navigation',
  group: 'Pages, lists and search',
  colour: '#8877c8',
  cardSummary: 'A chat follows new messages while you are at the bottom, and stays where you are once you scroll up to read.',
  description:
    'A chat, a log or a streamed answer keeps its newest line in view, which is right while you are at the bottom. Scroll up to read something and the same habit works against you: every new line pulls the window back down, and you lose your place each time. Scrolling up means “I am reading here”. So look at where the reader was before the new line went in. If they were at the bottom, or within a line of it, follow. If not, leave the window alone and offer a button back down with a count of what is new. Pressing it, or scrolling back down, starts following again. Two things catch people out. The app’s own scrolling fires scroll events too, so take only a move upwards, or a jump cut short on its way down, as the reader leaving. And a chat also grows without a new message, when a preview loads or an answer is streamed, so watch its height with a ResizeObserver, as the use-stick-to-bottom library does. The library counts anything within 70 px as the bottom; this demo uses 24 px. Sending a message of your own is different: it goes to the bottom wherever you were, because you want to see it land.',
  seoDescription:
    'Scroll up in a chat while messages keep arriving. One card pulls you back to the bottom each time; the other stays put and offers Jump to latest with a count.',
  keywords: [
    'stick to bottom',
    'chat auto scroll',
    'jump to latest',
    'streaming chat scroll',
    'log autoscroll',
    'use-stick-to-bottom',
    'UI micro-interactions',
  ],
  doRule:
    'Before a chat or log grows, check whether the reader is within about 24 px of the bottom. If so, set scrollTop to the new end; if not, stay and show “Jump to latest” with a count. Catch growth in place with a ResizeObserver.',
  dontRule:
    'Set scrollTop or call scrollIntoView on every new message or streamed token, measure the distance after the new line is in, or take the app’s own scrolling for the reader’s.',
  a11y: {
    keyboard: [
      'The messages are one tab stop. The arrow keys, Page Up, Page Down, Home and End scroll them, and count as reading further up like any other scroll.',
      'Jump to latest is the next tab stop after the messages while you are further up. Pressing it moves focus to the messages, since the button then goes away.',
    ],
    pointerAndTouch: [
      'Jump to latest is 40 px tall with a 44 px hit area. It sits in a row of its own under the messages, so it never covers the line you are reading, and nothing moves when it appears.',
      'Only the chat’s own window scrolls, never the page, and reaching either end of it does not move the page.',
    ],
    screenReader: [
      'The messages are in a role="log" with a name. A log is a polite live region, so each new message is read out when the screen reader is free.',
      'Once you scroll up in the With card, the log’s aria-live turns to off, so new messages do not talk over what you are reading. A status says once that there are new messages below, and the button’s name carries the count.',
      'Nothing arrives until you scroll up in a chat or press Add a message to both. Only the chat you last scrolled up in gets messages by itself, and Pause messages stops them.',
    ],
    motion:
      'New messages fade in, and Jump to latest scrolls smoothly. Under prefers-reduced-motion the messages appear and the jump lands at once.',
  },
  publishedAt: '2026-12-23',
  updatedAt: '2026-12-23',
};
