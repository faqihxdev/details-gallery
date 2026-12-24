import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Keyboard-aware sheets',
  category: 'Forms',
  group: 'Dialogs, menus and popovers',
  colour: '#b2bf22',
  cardSummary:
    'A bottom sheet with a text field rises with the phone keyboard, so the field and its button stay in view.',
  description:
    'A bottom sheet is usually placed with position: fixed and bottom: 0. When its field takes focus, the phone keyboard slides up over the lower half of the screen, and on today’s phones it leaves the sheet where it was. Safari on the iPhone works this way, and so have Chrome on Android since version 108 and Firefox on Android since 132: the keyboard shrinks only the visual viewport, the part of the page you can see, and leaves the layout viewport, which fixed elements are placed in, at full height. The browser then slides the whole page up just far enough to show the field, so the header leaves the top of the screen and the Post or Save button under the field stays behind the keyboard. To press it, people first have to close the keyboard. A sheet can follow the visual viewport instead. window.visualViewport works in every current browser: on its resize and scroll events, move the sheet so its bottom sits at the visual viewport’s bottom. interactive-widget=resizes-content in the viewport meta tag asks the browser to shrink the layout viewport as well, so fixed elements move up with no script. Chrome and Firefox on Android honour it, and WebKit added it in July 2026, so older iPhones still need the script. The VirtualKeyboard API hands the keyboard’s size to CSS as env(keyboard-inset-height), but only in Chromium. Teams disagree on which to use. resizes-content is one line, but it reflows the whole page each time the keyboard opens. The script works everywhere, but Bramus Van Damme found Safari updated the visual viewport only once a scroll had finished, so the sheet arrives late. Chrome’s own write-up of the change says a page cannot tell which behaviour it gets without sniffing the browser or extensive scripting.',
  seoDescription:
    'Type a comment into a bottom sheet on two drawn phones. One keyboard covers the Post button; on the other the sheet rides up with the visual viewport.',
  keywords: [
    'bottom sheet keyboard',
    'keyboard covers input mobile',
    'visualViewport resize',
    'interactive-widget resizes-content',
    'VirtualKeyboard API',
    'keyboard-inset-height',
    'mobile form UX',
  ],
  doRule:
    'Keep a bottom sheet’s field and buttons above the phone keyboard: on window.visualViewport resize and scroll, lift the sheet by innerHeight − visualViewport.height − visualViewport.offsetTop, or set interactive-widget=resizes-content in the viewport meta where it is supported.',
  dontRule:
    'Pin a sheet that holds a text field to bottom: 0 and leave it there, so the keyboard covers its Post or Save button and the page jumps up to show the field.',
  principles: [
    {
      slug: 'recognition',
      how: 'A Post button behind the keyboard has to be remembered, and so does the way to get it back.',
    },
  ],
  a11y: {
    keyboard: [
      'Tab to the comment field in either phone and the drawn keyboard rises. In Without it covers Post and the page slides up to show the field; in With the sheet rises above it. Enter types a new line.',
      'Tab from the field to Post closes the drawn keyboard, as leaving a field does on a phone, and Enter or Space posts.',
    ],
    pointerAndTouch: [
      'Clicking the field opens the drawn keyboard, and its keys type without moving focus. Its arrow key, at the bottom left, or a click on the page above the sheet closes it. In With, Post can be pressed with the keyboard up, and the field keeps focus so the keyboard stays for the next comment.',
      'On a phone your own keyboard opens as well and types into the field, and the drawn keyboard shows what happens to the drawn sheet. Post has a 44 px hit area, and on touch screens the field uses 16 px text so phones do not zoom in.',
    ],
    screenReader: [
      'The sheet is a form named Add a comment, and its field has the same name. Opening the keyboard is announced once, politely: in Without that it covers Post, in With that the sheet rose above it.',
      'Each post is announced with what it says and whether the keyboard had to close first. The drawn keyboard and the post behind the sheet are hidden from screen readers.',
    ],
    motion:
      'The keyboard slides up in 260 ms and the With sheet rides up with it. Under prefers-reduced-motion both appear at once.',
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
};
