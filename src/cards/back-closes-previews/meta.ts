import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Back closes previews',
  category: 'Navigation',
  group: 'Dialogs, menus and popovers',
  colour: '#8529c2',
  cardSummary: 'Back closes a full-screen photo, instead of leaving the album underneath it.',
  description:
    'A photo opened full screen looks like a new page, so people leave it the way they leave a page: with Back, or on a phone with the back gesture. If the photo is only an overlay drawn over the album, the browser has no entry for it, and Back skips the photo and leaves the album as well. Baymard’s 2020 benchmark found 37% of shops did not close overlays and lightboxes on Back, and saw people expect it on desktop and mobile alike, mobile most. The fix is one history entry: history.pushState when the photo opens, with the photo in the address, such as ?photo=3, so a reload or a shared link opens it too, and close it on popstate. When Close or Escape shuts it instead, take the entry away as well, or Back has to be pressed twice: history.back() if the page pushed it, or history.replaceState back to the album if the photo was opened from a link, where Back would leave the site. Moving to the next photo replaces the entry rather than adding one. A modal <dialog>, a popover and the CloseWatcher API, Baseline since December 2026, close on Android’s back gesture without any history, but not on the browser’s own Back button, which only moves through history. Teams differ on overlays that do not look like a page: many leave a menu or a small dialog out of history, so Back still means the page. A full-screen photo looks like a page, so here it gets its entry.',
  seoDescription:
    'Open a photo full screen on a drawn phone and press Back. One phone leaves the album; the other closes the photo, using pushState and popstate.',
  keywords: [
    'back button closes modal',
    'browser back button overlay',
    'history pushState popstate',
    'lightbox back button',
    'CloseWatcher',
    'Android back gesture',
    'UI micro-interactions',
  ],
  doRule:
    'When a full-screen photo or overlay opens, history.pushState an entry for it and close it on popstate. When Close or Escape shuts it, call history.back() if your page pushed that entry, or replaceState the photo out of the URL if it came from a link.',
  dontRule:
    'Open a full-screen photo or lightbox with no history entry, so Back leaves the page under it, or leave its entry behind after Close, so Back must be pressed twice.',
  principles: [
    {
      slug: 'consistency',
      how: 'Back has meant “the screen before this one” in every browser and app people used before yours, and a photo that fills the screen is a screen.',
    },
  ],
  a11y: {
    keyboard: [
      'Tab to a photo and press Enter to open it. Focus goes to Close, and Close or Escape shuts the photo on both phones and puts focus back on its tile.',
      'The phone’s Back is the next tab stop after Close, since it sits outside the page. Focus stays on it, so it can be pressed again. A held Enter opens or closes a photo once.',
      'Your browser’s own Back, and Alt+Left Arrow, still leave this page: each phone keeps a history of its own, shown under it.',
    ],
    pointerAndTouch: [
      'Photos are 72 by 58 px, and Back, Close and the album rows have hit areas at least 44 px tall.',
      'Back sits in the phone’s navigation bar, where Android puts it. An iPhone has no Back button, but swiping from the left edge in Safari goes back through the same history.',
    ],
    screenReader: [
      'The open photo is a dialog named by the photo and its place, such as “Temple gate, photo 1 of 6”, and the album under it is inert while it is open.',
      'What Back, Close or Escape did is announced once, politely. History is a list, and its current entry is marked as the current page.',
    ],
    motion:
      'A page slides a few pixels in from the side it came from, and a photo grows slightly as it opens. Under prefers-reduced-motion both appear at once.',
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
};
