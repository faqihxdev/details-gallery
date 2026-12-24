import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Instant cached views',
  category: 'Feedback',
  group: 'Loading, saving and status',
  colour: '#10e187',
  cardSummary: 'Going back to a list you have already seen shows it at once from memory and refreshes it quietly, instead of loading it all again.',
  description:
    'People go through a list by opening an item, going back and opening the next. A screen that clears its list on every return makes them wait each time for something they were looking at seconds ago. Keep the last answer in memory, draw it at once, ask the server again, and put in only what changed. The first visit still has to load. This is called stale-while-revalidate, after the HTTP setting that does the same for a browser’s cache, and libraries do it for you. TanStack Query shows its copy and refetches when a view mounts, since its staleTime is 0, and drops a copy nobody has used for 5 minutes, its gcTime. SWR does the same, unless it asked less than 2 seconds ago. A refresh must not move the row someone is pointing at or reading. Here a changed status is written in place, in a column of fixed width, and a new order waits behind a button until it is pressed or the list is next opened. Teams differ on that: some put new rows in at once, which suits a feed people only watch. Sometimes an old copy is wrong to show. For a balance, stock at checkout or what someone is allowed to do, wait for the server. After the person’s own change, update the copy or drop it, or their edit seems to have been lost. On sign-out or a change of account, clear every copy, so nobody sees another person’s data. When a refresh fails, keep the list, but say that it may be old and from when.',
  seoDescription:
    'Open an order and go back. One list clears and loads again every time; the other is there at once from memory and refreshes quietly, without moving a row.',
  keywords: [
    'stale-while-revalidate',
    'client-side cache',
    'background refetch',
    'staleTime gcTime',
    'TanStack Query SWR',
    'back navigation loading',
    'UI micro-interactions',
  ],
  doRule:
    'On a return visit, render the cached list at once and refetch behind it with a small “Updating”. Update rows in place and hold new ones behind a button. If the refetch fails, keep the list and say how old it is.',
  dontRule:
    'Swap a list already seen for a spinner or skeleton while it refetches: show those only when there is no data. Don’t show cached balances or permissions as current, or keep the cache after sign-out.',
  principles: [
    {
      slug: 'response-time-limits',
      how: 'From memory the list is back within the tenth of a second that feels instant, so going through ten orders feels like staying on one page.',
    },
  ],
  a11y: {
    keyboard: [
      'Each order is a button. Enter or Space opens it and moves focus to Back. Back, or Escape while focus is in the order, returns to the list.',
      'With puts focus back on the order that was opened, and a refresh never moves it. Without has no rows to focus until they load, so focus goes to the Orders heading.',
      'Show 1 new order puts the order at the top of the list and moves focus to it.',
    ],
    pointerAndTouch: [
      'Rows are full width and 44 px tall. Back, Try again and Show 1 new order are 40 px tall with a 44 px hit area.',
      'A refresh writes into the row and never moves it, so a press on its way to an order lands on that order.',
    ],
    screenReader: [
      'A quiet refresh is announced only when it changed something or failed, politely. One that changed nothing is not, since it would interrupt on every return.',
      'Without announces that it is loading, then how long it took. The hint shows the same results and is hidden from assistive technology once they have been spoken.',
      '“Updating”, the time of the last update and “Not updated since” are text under the heading, not a colour or a spinner alone.',
    ],
    motion:
      'Under prefers-reduced-motion the spinner is removed and the words show the wait, an opened order appears without sliding, a changed status is tinted without fading, and rows make room for a new order at once.',
  },
  publishedAt: '2026-12-23',
  updatedAt: '2026-12-23',
};
