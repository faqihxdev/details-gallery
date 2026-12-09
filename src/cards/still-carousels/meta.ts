import type { CardMeta } from '../types';

export const meta: CardMeta = {
  slug: 'still-carousels',
  title: 'Still carousels',
  medium: 'Carousels and slideshows',
  category: 'Motion',
  family: 'Intent',
  colour: '#c2185b',
  cardSummary: 'A carousel moves when the person moves it, not on a timer.',
  description:
    'A carousel that moves on a timer takes the slide away while people are still reading it or reaching for its button, and the slides it skips past are easy to miss. It is hardest on anyone who reads, points or follows moving things slowly. Nielsen Norman Group found that losing control like this annoys people, and Baymard watched slides change just before participants clicked. A carousel that waits to be moved lets each person read at their own pace, and the edge of the next slide, a count and labelled controls show that there is more.',
  seoDescription:
    'Read a slide and press its button in a carousel that moves every 4 seconds, then in one that waits for arrows, dots or a swipe. Count the presses that miss.',
  keywords: [
    'carousel accessibility',
    'auto-rotating carousel',
    'auto-advancing slider',
    'WCAG 2.2.2 Pause, Stop, Hide',
    'inert',
    'slideshow',
    'UI micro-interactions',
  ],
  doRule:
    'Move slides only when the person asks: give Previous and Next buttons, a count, labelled slide buttons, arrow keys and swipe, let the next slide’s edge show, and make slides out of view inert.',
  dontRule:
    'Don’t advance slides on a timer. If one must play by itself, give it a visible pause button and stop it for good on any interaction; pausing only while it is hovered or focused is not enough.',
  a11y: {
    keyboard: [
      'In the With card, Tab reaches the visible slide’s button, then Previous, the selected dot and Next. Slides out of view are inert, so their buttons are skipped.',
      'Left and Right Arrow on Previous or Next move one slide and leave focus where it is. The dots are tabs: Left and Right Arrow, Home and End pick a slide and take focus with them. Neither wraps round, and at either end Previous or Next is marked aria-disabled, so it keeps focus.',
      'In the Without card all four slide buttons stay in the Tab order. Tabbing to one that is out of sight leaves focus on a button you can’t see, and the hint says so.',
    ],
    pointerAndTouch: [
      'Previous, Next and each dot have 44 px targets, and the slide buttons keep a 44 px hit area. Nothing depends on hover.',
      'Drag or swipe the With slides sideways to move one slide. A short drag springs back, a drag past either end gives only a little, and an up or down swipe still scrolls the page. Pressing the visible edge of the next slide moves to it.',
      'The Without card counts a press as missed when its slide had changed less than a second before, when the slide moved away between press and release, or when the button belongs to a slide out of sight.',
    ],
    screenReader: [
      'The With carousel follows the WAI-ARIA tabbed carousel pattern: a group with aria-roledescription “carousel”, each slide a tab panel, and the dots a tablist named “Choose slide to display”, each tab named after its slide. Slides out of view are inert, so they are also hidden from assistive technology.',
      'After Previous, Next, an arrow key or a swipe, a polite live region names the new slide, such as “Slide 2 of 4: Free delivery this week”. Choosing a tab is not announced again, because the tab itself is read out.',
      'The Without card moves without announcing it, so its timer never talks over anything. It exposes all four slides, as such carousels usually do. Missed presses, and focus that lands out of sight, are announced.',
    ],
    motion:
      'Under prefers-reduced-motion the slides change in place without sliding, and the timer bar fills in one step a second. The Without card keeps changing slides on its timer, because the timer is the flaw shown; Pause timer in the tray stops it, and it stops by itself while the page is hidden.',
  },
  publishedAt: '2026-12-09',
  updatedAt: '2026-12-09',
};
