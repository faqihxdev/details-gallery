import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'No hard cuts',
  category: 'Motion',
  group: 'Motion',
  colour: '#b9790b',
  cardSummary: 'A picture grows from its place into its page and goes back the same way, instead of cutting between the two.',
  description:
    'When a picture in a list opens into its own page by cutting to it, the picture you were looking at vanishes and turns up somewhere else, at another size. For a moment you have to find it again, and once more on the way back. Here the same picture grows from its place into the page, and Back sends it home. The rule has two halves. The same thing moves, because it is still there. Different content may cut, because nothing has gone anywhere: the page’s words fade in, the bar changes at once, and Next puts a new picture in the last one’s place without a slide. It holds for a card that opens into its details, a song that grows from a bar into a player, a tab’s underline and a chip that moves into a search field. Apple’s zoom transition in iOS 18 works this way, and can be caught and turned round while it runs. On the web, give both views of the thing one view-transition-name and change the page inside document.startViewTransition, which every major browser has had since October 2025. Between two pages with the @view-transition rule, support is still partial in Firefox. A new view transition skips the one that is running to its end, so where people change their minds halfway, move one element with transforms instead, as this demo does. Keep it short, and quicker each time: the third trip here is about a quarter shorter than the first. Teams differ on how much should travel. Many fade the whole page, which is calmer, but the picture is then in two places at once, so keep that for pages that share nothing.',
  seoDescription:
    'Open a picture from an album and go back. One side cuts between list and page; the other grows the same picture into place, and turns round halfway.',
  keywords: [
    'shared element transition',
    'view transitions API',
    'view-transition-name',
    'FLIP animation',
    'hero animation',
    'list to detail transition',
    'UI micro-interactions',
  ],
  doRule:
    'When a thumbnail or card opens its own view, move that same element there and back: one view-transition-name on both views, or FLIP with transforms if Back must reverse it midway. Let new content fade in or cut.',
  dontRule:
    'Swap views so a picture that is in both vanishes and reappears elsewhere, fade or slide the whole page over it, or animate content that has nothing in common.',
  principles: [
    {
      slug: 'object-constancy',
      how: 'The picture that travels is the one you pressed, and Next does not slide, because moving smoothly into a different picture would say the two were the same.',
    },
    {
      slug: 'fluid-interfaces',
      how: 'A picture that goes home by the way it came shows that the album was there all along, and where in it you are.',
    },
  ],
  a11y: {
    keyboard: [
      'Each album is one tab stop: the arrow keys move between pictures, Home and End jump to the ends, and Enter or Space opens the focused one.',
      'Opening a picture moves focus to Back at once, without waiting for the motion. Back, or Escape while focus is in the page, returns focus to the picture you came from, or to the last one Next showed.',
      'Speed is a native range input: arrow keys step between 0.25× and 1×, and Home and End jump to the limits.',
    ],
    pointerAndTouch: [
      'Pictures are 92 px square on a phone 390 px wide, and larger on a desktop. Back and Next are 40 px tall with a 44 px hit area.',
      'Back works while the picture is still growing: it turns round from where it is, at the speed it has. Pressing a picture on its way home opens it again.',
      'The album keeps its scroll position on both sides, and the picture lands in its place even if the list is scrolled on the way.',
    ],
    screenReader: [
      'Pictures are buttons in a list, each named by its title. The album is inert while a page is open, and the page is an article named by its picture.',
      'What the picture did is announced once, politely, on both sides. The picture in flight is decorative and hidden.',
    ],
    motion:
      'Under prefers-reduced-motion nothing travels. With fades the page in and out where it stands, and on the way back a ring marks the picture you came from, since no motion points to it. Without cuts, as before.',
  },
  publishedAt: '2026-12-24',
  updatedAt: '2026-12-24',
};
