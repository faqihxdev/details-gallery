import type { CardMeta } from '../types';

export const meta: CardMeta = {
  slug: 'message-direction',
  title: 'Message direction',
  medium: 'Chat threads, comments and reply boxes',
  category: 'Forms',
  family: 'Layout',
  colour: '#4805ff',
  cardSummary:
    'Each message follows its own writing direction, so an Arabic or Hebrew reply keeps its punctuation and numbers in place on a left-to-right page.',
  description:
    'A page set left to right still shows what people write in Arabic, Hebrew or Persian, which run right to left. The letters of each word come out right, but the line keeps the page’s direction, and that decides where everything without a direction of its own goes: punctuation, numbers and spaces. So Layla’s \u2068أنا قادمة!\u2069 (I’m coming!) shows its exclamation mark at the right-hand end, where an Arabic reader starts, and Noa’s \u20682 בקבוקי יין עליי!\u2069 (2 bottles of wine on me!) puts the 2 at the left-hand end, where a Hebrew reader finishes. A name in Arabic before a time, as in \u2068ليلى\u2069 8 min, pulls the 8 in front of itself. The W3C’s advice is to set dir="auto" on forms and inserted text. Each message then takes the direction of its first letter and reads right to left, with its punctuation and numbers in place, while the page around it stays left to right. A name set inside a line of other text goes in <bdi>, which keeps it apart and works out its own direction, so the time after it stays after it. On the reply box, dir="auto" turns what is typed right to left from the first Arabic or Hebrew letter, and dirname sends that direction along with the form. It goes by the first letter, not the language, so a Hebrew message that opens with an English name is set left to right. MDN calls it a heuristic and says to set the direction yourself where it is known, such as from a language the app stored with the message. Some teams use the CSS unicode-bidi: plaintext instead, which decides each paragraph of a long post on its own; MDN recommends the dir attribute over CSS where it can be used.',
  seoDescription:
    'Arabic and Hebrew messages in a left-to-right chat. One thread puts their punctuation and numbers on the wrong side; the other sets dir="auto" and keeps them in place.',
  keywords: [
    'dir auto',
    'right to left text',
    'bdi element',
    'bidirectional text',
    'Arabic Hebrew chat messages',
    'textarea dir auto dirname',
    'unicode-bidi plaintext',
    'internationalisation UX',
  ],
  doRule:
    'Set dir="auto" on each message, comment or post body and on the reply <textarea> (with dirname), and wrap a name shown inside other text in <bdi>, so each follows its own writing direction.',
  dontRule:
    'Let user-written text inherit the page’s left-to-right direction, so an Arabic or Hebrew message shows its punctuation and leading numbers on the wrong side, and an Arabic name swaps places with the time after it.',
  a11y: {
    keyboard: [
      'The reply box is a text area. Enter sends, Shift+Enter starts a new line, and an Enter that ends an input method’s composition is left to the input method. Send is the next Tab stop.',
      'In With the reply box turns right to left with the first Arabic or Hebrew letter typed, and back with the first Latin one. Without dir="auto" a writer can still turn a box by hand, from the context menu in Chrome and Safari or with Ctrl+Shift+X in Firefox, as the W3C notes, if they know to.',
    ],
    pointerAndTouch: [
      'Send a sample reply types a reply in Arabic or Hebrew into both boxes and sends it, for anyone without those keyboards. Each press brings the next of three: \u2068سأحضر الحلوى!\u2069 (I’ll bring dessert!), \u206820 דקות ואני שם!\u2069 (20 minutes and I’m there!) and \u20687:30 يناسبني.\u2069 (7:30 suits me.).',
      'The reply box uses 16 px text, so phones do not zoom in, and Send is 44 px tall.',
    ],
    screenReader: [
      'A screen reader reads the characters in the order they were typed, so both cards sound the same: the fault is only on screen. The thread is a list, and each message whose language is known carries it in lang, ar or he, so a screen reader can switch to an Arabic or Hebrew voice.',
      'Each reply sent is announced politely, naming what the line put on the wrong side in Without, or kept in place in With. The counts under each card say how many are out of place, or kept in place.',
    ],
    motion:
      'Nothing moves. The marks are a tint with an underline, wavy in Without and straight in With, so they do not rest on colour alone.',
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
};
