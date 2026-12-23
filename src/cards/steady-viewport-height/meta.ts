import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Steady viewport height',
  category: 'Actions',
  group: 'Pages, lists and search',
  colour: '#674eb0',
  cardSummary:
    'On a phone, a full-height screen is as tall as the space the browser’s toolbar leaves, so the button at its foot is not under the toolbar.',
  description:
    'A phone browser shows a toolbar when a page opens and slides it away as you scroll down. 100vh does not follow it: in today’s browsers vh is the same as lvh, the height with the toolbar away. So a first screen set to 100vh opens taller than the space you can see, and a button at its foot starts under the toolbar, or below the edge of the screen where the toolbar is at the top. Nothing says that the page scrolls. After a small scroll the toolbar goes and the screen fits, and a desktop browser has no such toolbar, so the mistake is easy to miss while building. Three newer units name the heights. svh is the height with the toolbar showing, lvh with it away, and dvh is whichever is true now. With uses svh. The button is in view from the start, and nothing changes size when the toolbar moves. The cost is that once the toolbar goes, the screen is a little shorter than the phone and a strip of what comes next shows. dvh fills the phone exactly in both states, and suits a map or a full-screen menu, but it changes size as the toolbar comes and goes, so whatever follows it moves during a scroll. MDN warns that this can hurt the page and slow it down, and web.dev notes that browsers do not update dvh at 60 frames a second. All three units work from Chrome 108, Safari 15.4 and Firefox 101. For anything older, write the vh line first and the svh line after it: a browser that does not know svh keeps the first. Use min-height, so that larger text can still make the screen grow. The phone’s keyboard changes none of these units unless the page asks for it with interactive-widget=resizes-content. Windows that iPhone apps open for links have reported some of these heights wrongly. The WebKit bug is still open, though a tester there found iOS 26.1 much better, so check your page in one.',
  seoDescription:
    'Press Buy ticket on two drawn phones. At 100vh the button starts under the browser’s toolbar; at 100svh all of it is in view.',
  keywords: [
    '100vh mobile',
    'svh vs dvh',
    '100svh',
    'button hidden behind browser toolbar',
    'mobile viewport height CSS',
    'small viewport units',
    'full-height mobile layout',
  ],
  doRule:
    'Size a full-height phone screen with min-height: 100svh, after a min-height: 100vh line for older browsers, so its bottom button starts above the browser’s toolbar. Use 100dvh only where the screen must fill exactly and may resize.',
  dontRule:
    'Set a full-height screen to 100vh or 100lvh, the height with the phone browser’s toolbar hidden, so the button at its foot opens under the toolbar until people scroll.',
  a11y: {
    keyboard: [
      'Tab reaches the page in each phone, where the arrow keys scroll it, and then Buy ticket. When Tab lands on a button that is partly covered, the page scrolls to show it, as a browser does. Enter or Space presses it.',
      'Scroll both a little slides the toolbars away, and Put the toolbars back returns both pages to the top.',
    ],
    pointerAndTouch: [
      'The phones, their toolbars and both heights are drawn, since a desktop browser has no toolbar that slides away. The drawn toolbar follows the scroll and settles shown or hidden. A press where it covers the button lands on the toolbar.',
      'Each drawn page scrolls by a wheel or a swipe, and passes the scroll on to this page once it reaches its end. The part of Buy ticket in view has a hit area 44 px tall, cut off by the toolbar where it is covered.',
    ],
    screenReader: [
      'Each phone is a region named for its height, 100vh or 100svh, with the ferry’s details, a Buy ticket button and the later boats. The toolbar and the dashed height are hidden from screen readers.',
      'Each press is announced with how much of the button was in view, or that the page had to scroll first. The two buttons under the cards announce what they did.',
    ],
    motion:
      'The toolbar moves with the scroll and settles in 240 ms. Under prefers-reduced-motion it settles at once and the buttons under the cards jump instead of scrolling smoothly.',
  },
  publishedAt: '2026-12-23',
  updatedAt: '2026-12-23',
};
