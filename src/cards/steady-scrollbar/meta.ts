import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Steady scrollbar',
  category: 'Navigation',
  group: 'Dialogs, menus and popovers',
  colour: '#73a11e',
  cardSummary: 'Opening a dialog hides the page’s scrollbar but keeps its width, so nothing behind the dialog moves.',
  description:
    'A page usually stops scrolling while a dialog is over it, and the usual way is overflow: hidden. Where scrollbars take up room, that hands the scrollbar’s width to the page. In Chrome 159 on Windows it is 15 px: everything held to the right edge jumps 15 px, everything centred jumps 7.5 px, and it all jumps back when the dialog closes. scrollbar-gutter: stable on the html element keeps the width empty instead. It works from Chrome 94, Firefox 97 and Safari 18.2, and in our Chrome test nothing moved. Three things are easy to get wrong. On body it does nothing for the page. Set only while the dialog is open, it moves a page too short to scroll 15 px the other way, so leave it on all the time. And a fixed shade, a dialog’s own ::backdrop included, ends at the gutter and leaves a strip in the page’s background colour, as the With card shows. Where a design cannot have that strip, or an empty gutter on short pages, measure window.innerWidth less the root’s clientWidth before hiding the scrollbar, and add that much padding on the right while the dialog is open. Padding on body does not reach fixed parts: in our test a fixed header still jumped 15 px, so pad those too, as Bootstrap 5 does. Libraries differ. React Aria and Base UI use the gutter where the browser has it, Headless UI pads the root, and people have reported a fixed header moving under Radix Select. Phones, and Macs set to show scrollbars only while scrolling, draw them over the page and never jump, so the fault is easy to miss while building on one. This card draws a 15 px scrollbar on every system, so it can be seen on all of them.',
  seoDescription:
    'Open a dialog over two pages. In one the scrollbar goes and the page jumps 15 px sideways; in the other its gutter stays and nothing moves.',
  keywords: [
    'scrollbar-gutter',
    'modal layout shift',
    'overflow hidden page jump',
    'body scroll lock',
    'dialog scrollbar shift',
    'fixed header shifts when modal opens',
    'UI micro-interactions',
  ],
  doRule:
    'Put scrollbar-gutter: stable on html at all times, and overflow: hidden on html while a dialog is open. If you pad by the scrollbar’s measured width instead, pad fixed headers as well as body.',
  dontRule:
    'Set only overflow: hidden when a dialog opens. Where scrollbars take up room, the page widens by about 15 px and jumps sideways, then jumps back on close.',
  a11y: {
    keyboard: [
      'Enter or Space on Find us or Dates opens a dialog and moves focus into it. Tab reaches Close, and Escape closes it. Focus goes back to the button that opened it.',
      'The page keeps its scroll position while the dialog is open.',
    ],
    pointerAndTouch: [
      'A click that begins and ends on the shade closes the dialog too. Without, the button you pressed is no longer where you pressed it: a dashed box marks the place.',
      'The scrollbar is drawn, because phones and many Macs have none that takes up room. You can drag it or press its track, and the page also scrolls by wheel or finger.',
    ],
    screenReader: [
      'Each dialog has role="dialog", named by its title and described by its text. It covers only its own card, so it is not marked aria-modal, and the page behind it is inert while it is open.',
      'A status says whether the page stayed where it was, or how far it jumped and which way. The drawn scrollbar is hidden from screen readers.',
    ],
    motion:
      'The shade fades in. Under prefers-reduced-motion it appears at once. The jump in the Without card is not an animation, so that setting does not remove it: only keeping the width does.',
  },
  publishedAt: '2026-12-23',
  updatedAt: '2026-12-23',
};
