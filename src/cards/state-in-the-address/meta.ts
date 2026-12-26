import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'State in the address',
  category: 'Navigation',
  group: 'Pages, lists and search',
  colour: '#73c07f',
  cardSummary: 'Filters, sort and tab are written in the address, so Reload and a shared link bring back the same view.',
  description:
    'People filter a list, sort it, then press Reload or send a friend the address. If those choices live only in the page, Reload puts everything back to the start, and the friend opens a different list from the one they were sent. Nothing says so on either side. The address bar is where a page can keep them: write each choice into the query string with URLSearchParams, and read the view back from it on load. Leave out whatever is at its default, so the plain address stays plain, and treat a value you do not know as the default, since anyone can edit an address. Teams differ on Back. history.replaceState swaps the current entry, so ten filter changes do not take ten presses of Back to leave; history.pushState adds one, so Back undoes the choice. The nuqs library replaces by default and keeps push for changes that feel like navigation, such as a tab. If you push, listen for popstate and show the view it returns to. Browsers limit how often the address may change, so wait for a pause in a search field or a slider. An address also ends up in browser history, server logs and chat messages, so names, email addresses, tokens and other private data stay out of it.',
  seoDescription:
    'Filter and sort a list, then press Reload or open the link as a friend. One page forgets the view; the other keeps it in the address with URLSearchParams.',
  keywords: [
    'URL state',
    'URLSearchParams',
    'filters in URL',
    'deep link',
    'permalink',
    'history replaceState pushState',
    'shareable link',
    'query string filters',
    'UI micro-interactions',
  ],
  doRule:
    'Write filters, sort and tab to the query string with URLSearchParams, leaving out defaults: history.replaceState for small changes, once typing or dragging pauses, and pushState where Back should undo one. On load and popstate, read the view back, taking unknown values as defaults.',
  dontRule:
    'Keep filters, sort or tab only in component state, so Reload and a shared link open the default view, or put private data such as names, emails or tokens in the address.',
  principles: [
    {
      slug: 'restored-state',
      how: 'Reload is leaving and coming back in one press, and a shared link is the same return made by someone else.',
    },
  ],
  a11y: {
    keyboard: [
      'Tab goes through the two browsers’ names, Reload, the three levels and the sort. Enter or Space presses a button, and the arrow keys change the sort.',
      'Focus stays on the control that was pressed, Reload included, so it can be pressed again.',
      'Your browser’s own address and history are not touched. The address bar here is drawn.',
    ],
    pointerAndTouch: [
      'Reload and the sort are 44 px tall. The levels and the two browsers are 38 px tall with a 44 px hit area.',
      'On a narrow card the site’s name is shortened first, so the part of the address that changes stays in view.',
    ],
    screenReader: [
      'The level and the browser on show are buttons with aria-pressed, and the sort is a native select with a label.',
      'Each choice announces how many walks are left and what the address says. Reload and opening the link announce whether the view was kept. Each is said once, politely.',
    ],
    motion:
      'Walks slide to their new places, Reload turns once and the page fades back in over 240 ms. Under prefers-reduced-motion all of it happens at once.',
  },
  publishedAt: '2026-12-22',
  updatedAt: '2026-12-22',
};
