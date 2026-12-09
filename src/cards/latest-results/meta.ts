import type { CardMeta } from '../types';

export const meta: CardMeta = {
  slug: 'latest-results',
  title: 'Latest results',
  medium: 'Search that updates as you type',
  category: 'Controls',
  family: 'Intent',
  colour: '#a8a000',
  cardSummary: 'A search box shows the answer for what you typed last, not whichever answer came back last.',
  description:
    'A search that runs as you type sends a request for each pause, and the answers can come back in any order. A short search often matches more and takes longer, so its answer can land after the one for the full word and replace it. Waiting a moment before each search sends fewer requests, but a slow one can still finish after a quick, newer one. Tag each request and show only the answer for the latest; keep the last list on screen, dimmed, until that answer arrives.',
  seoDescription:
    'Type a city into two search boxes with a slow server. In one, an old answer lands late and replaces the new list; the other shows only the latest search.',
  keywords: [
    'race condition',
    'out-of-order responses',
    'search as you type',
    'stale results',
    'debounce',
    'AbortController',
    'UI micro-interactions',
  ],
  doRule:
    'Tag each search and show an answer only if it belongs to the latest one. While that answer is on its way, keep the last results on screen, dimmed, and say they are updating.',
  dontRule:
    'Show each answer as it arrives, or rely on a debounce to keep them in order. Don’t blank the list on every key either.',
  a11y: {
    keyboard: [
      'Each box is a labelled search field. Typing searches 200 ms after the last key, and Enter searches at once. Escape clears the box.',
      'Starting a run from the tray leaves focus on the button. Stepping into either box stops the run and hands the typing over.',
    ],
    pointerAndTouch: [
      'Each box is 48 px tall with 16 px text, so phones do not zoom in on focus. The switch and tray buttons have 44 px hit areas.',
      'Type it for me types the same city into both boxes, with the pauses that start the race, for anyone who would rather watch than type.',
    ],
    screenReader: [
      'Each box is described by its results line, which names the search the list is showing and how many cities it found, or says “Updating”. A polite live region says how many cities were found each time a list is shown, so the Without box announces a late, wrong list too.',
      'While the With box waits for its latest answer the list is marked busy and the results line says “Updating”. A wrong list in the Without box is marked in words, “Box says …”, not by colour alone.',
      'The request lane is a list in the order sent. Each row gives the search, the order its answer arrived in, and whether it was shown, ignored or replaced a newer one.',
    ],
    motion:
      'Under prefers-reduced-motion the spinner is removed and the word “Updating” alone shows the wait. Request bars appear whole when their answer lands, and lists change without fading in.',
  },
  publishedAt: '2026-12-09',
  updatedAt: '2026-12-09',
};
