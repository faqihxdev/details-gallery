import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Selectable cards',
  category: 'Controls',
  group: 'Buttons and actions',
  colour: '#fe8cfb',
  cardSummary: 'Dragging across the text of a clickable card selects it, and a plain click still opens the card.',
  description:
    'A card that opens wherever you click it is easy to hit, but people also copy from it: a booking code, an address, a name. A mouse sends the same click at the end of a drag as at the end of a press, so a card that opens on every click opens as the drag ends, and the selection goes with the list. The other common builds do worse. A link stretched over the card with ::after, or a card wrapped in one link, selects nothing, because the browser drags the link instead. Here the title is a real link, and a click on the rest of the card follows it unless text is selected and the press moved more than 4 px or was a double-click. Both halves matter. Movement alone would swallow a shaky click on the padding. Selected text alone would swallow a plain click: in Chrome an earlier selection is still there when the click arrives, and 2 px of drift can select a letter. Teams differ on the test. Inclusive Components times the press and opens under 200 ms, which is less code, but a slow click does nothing and a quick drag still opens. A double-click cannot be known at its first click, so on the code alone the card waits 300 ms before it opens. Many leave that out, and there a double-click opens the card.',
  seoDescription:
    'Drag across a booking code on two clickable cards. One opens as you let go and loses the selection; the other keeps it, and still opens on a plain click.',
  keywords: [
    'clickable card',
    'block link',
    'select text in a card',
    'card click handler',
    'getSelection',
    'stretched link text selection',
    'UI micro-interactions',
  ],
  doRule:
    'Put one real link on the card’s title, and follow it from a click listener on the card, unless getSelection() holds text and the press moved more than 4 px or was a double-click (event.detail > 1).',
  dontRule:
    'Open the card on every click, stretch its link over it with ::after, or wrap the whole card in a link: a drag across its text then opens the card, or drags the link and selects nothing.',
  a11y: {
    keyboard: [
      'Each card is one Tab stop, the link on its title, and Enter opens it. Focus moves to Bookings, the way back, and returns to the same link after it.',
      'Middle click, Ctrl+click and the link’s own menu work on the title, since it is a real link. Ctrl+click on the rest of the card does the same.',
      'The page opens inside the card’s window. The real address does not change.',
    ],
    pointerAndTouch: [
      'With a mouse, a drag or a double-click on a booking code selects it, and the text cursor over the code says so. A click anywhere else on the card opens it at once.',
      'On a touch screen a long press selects and a tap opens, in both cards, because a phone sends no click after a long press. A card wrapped in a link opens the link’s menu instead.',
      'Drag across both codes plays the same drag in each window, one after the other, for anyone without a mouse.',
    ],
    screenReader: [
      'Each card is a list item with one link, named by its title alone. The date and the code are read as text after it, not as part of a long link.',
      'What a drag did is announced politely, such as “Stayed on the list, with ‘QK7X2M’ selected and ready to copy.”',
    ],
    motion:
      'The page slides in over 240 ms, and the played drag shows a moving pointer. Under prefers-reduced-motion the page appears at once and the pointer goes straight to the end of the code.',
  },
  publishedAt: '2026-12-23',
  updatedAt: '2026-12-23',
};
