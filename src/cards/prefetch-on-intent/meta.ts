import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Prefetch on intent',
  category: 'Navigation',
  group: 'Loading, saving and status',
  colour: '#1885b1',
  cardSummary: 'A page starts loading while the pointer rests on its link, so most of the wait is over by the time of the click.',
  description:
    'A click comes late. The pointer reaches a link, stops, and only then does the finger press, and a page that waits for the click wastes that time. Start the load when the pointer rests on the link. The rest is what tells a choice from a pointer on its way past. instant.page waits 65 ms, after which it says one hover in two ends in a click, with over 300 ms still to go on average. Astro waits 80 ms, and Chrome 200 ms for a speculation rule set to moderate. A finger gives no such warning, only the press itself, about 90 ms before the click on average, so on a phone the gain is smaller. You rarely have to write this. Speculation rules do it in Chrome, Edge and Safari 27.3 from a few lines of JSON, and Astro and SvelteKit have it built in. An early load is a real request, so ask only for pages that are safe to fetch unasked. Never a link that signs someone out, adds to a cart or sends a code. Some early loads are wasted, which costs the visitor data and the server work, so hold back when the browser asks to save data. Teams differ on when to begin. Next.js loads each link as it scrolls into view, which hides more of the wait and wastes more loads. A page whose content changes by the second is better left to the click. Here the network is simulated: nothing is fetched, the load time is the one set under the cards, and the waits are timed on your screen.',
  seoDescription:
    'Rest the pointer on a link, then click. One site starts loading at the click; the other had already begun. See the wait on each side in ms.',
  keywords: [
    'prefetch on hover',
    'link prefetching',
    'speculation rules',
    'instant.page 65 ms',
    'rel=prefetch',
    'preload page on hover',
    'UI micro-interactions',
  ],
  doRule:
    'Prefetch a same-site page once the pointer or focus has rested on its link for about 65 ms, and at once on pointerdown. Use your framework’s hover prefetch, or speculation rules with eagerness “moderate”, before writing your own.',
  dontRule:
    'Wait for the click to start loading, fetch every link the pointer crosses, or prefetch when navigator.connection?.saveData is true. Never prefetch a URL that acts, such as sign out or add to cart: make it a POST button.',
  principles: [
    {
      slug: 'occupied-time',
      how: 'The load moves into the moment when the hand is still busy aiming and pressing, which nobody counts as waiting.',
    },
  ],
  a11y: {
    keyboard: [
      'Tab moves through the menu and Enter opens a page. In With, focus that rests on a link for 65 ms starts its load, as the pointer does, so holding Tab to pass through the menu loads little or nothing.',
      'Focus stays on the link that was pressed. A held Enter opens a page once.',
    ],
    pointerAndTouch: [
      'In With, a mouse or pen that rests on a link for 65 ms starts its load, and a press starts it at once. Leaving sooner loads nothing.',
      'A tap starts the load as the finger lands. A scroll that begins on a link does too, which is the price of a head start on touch.',
      'Links are 44 px tall. Play it in both runs both menus with a drawn pointer, so a touch screen can see the difference.',
    ],
    screenReader: [
      'An early load is never announced: nothing has happened yet that the person asked for. The page that opened and how long it took are announced once, politely.',
      'The open page’s link has aria-current, and the page is marked aria-busy while the next one loads.',
      'Sign out is a button, not a link, because it does something.',
    ],
    motion:
      'Under prefers-reduced-motion the tab’s spinner goes and the word Loading stays, the bars appear once a page is in instead of filling, and the drawn pointer appears on its link without travelling.',
  },
  publishedAt: '2026-12-23',
  updatedAt: '2026-12-23',
};
