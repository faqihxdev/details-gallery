import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Enter key hints',
  category: 'Forms',
  group: 'Forms and fields',
  colour: '#9f1ee7',
  cardSummary:
    'The Enter key on a phone says what it will do in each field: search, next, done or send, in place of the same return everywhere.',
  description:
    'On a phone the Enter key is a button of your page: it searches, moves to the next field, closes the keyboard or sends. Left alone it often says only return, so the only way to learn which is to press it. One attribute names it. enterkeyhint takes seven values: enter, done, go, next, previous, search and send. The phone picks the word or the symbol, in its own language, which is why search is a word on one keyboard and a magnifier on another. The attribute changes the label and nothing else, so the key still has to do what it says. That matters most for next. In a form with a submit button, Enter submits the form, so a key that says next would send it half filled in. Chrome on Android even takes help away: with no hint it guesses next when another text field follows, and moves there itself, but once you set the hint it sends your page a plain Enter. Handle that Enter and focus the next field. Without the attribute, browsers guess, and not alike. By their source code, Safari on the iPhone says return, unless the form has an action address, and then go, or search in a type="search" field. Chrome on Android says search in a type="search" field, next when another field follows, go on the last one, and shows the plain arrow in a textarea. Safari has no key for previous and treats it as not set. Every current browser takes the attribute, since Firefox 94 in 2021. Teams differ on message boxes. Where Enter sends, say send. Where people write several lines on a phone, many leave Enter to start a new one and send with a button beside the box, and then the honest value is enter. The keyboard in this card is drawn, since a computer has no Enter key that changes.',
  seoDescription:
    'Press Enter in a search field, a form and a message box on a drawn phone keyboard that only says return, then on one that says search, next, done and send.',
  keywords: [
    'enterkeyhint',
    'enterkeyhint next',
    'mobile keyboard return key',
    'virtual keyboard search button',
    'mobile form next field',
    'keyboard go button html',
    'form design UX',
  ],
  doRule:
    'Give each text field the enterkeyhint for what Enter does there: search, next, done, go, send, or enter for a new line. It changes only the label, so handle Enter yourself, and make next focus the next field.',
  dontRule:
    'Leave the phone to guess, so the key may say return whether it searches, moves on or sends. Or set enterkeyhint="next" with no handler, so Enter submits a half-filled form.',
  a11y: {
    keyboard: [
      'Tab moves between the fields, and your own Enter key presses the drawn one. It does the same in both cards: it searches, moves to Table, closes the drawn keyboard, or sends.',
      'After done, focus stays in Table, so Tab goes on from there, and another Enter opens the drawn keyboard again. Holding Enter down counts once, and an Enter that confirms a word in an input method is left alone.',
    ],
    pointerAndTouch: [
      'The drawn keys type into the tinted field when released, without moving focus, so a scroll that starts on them types nothing. Shift and 123 are drawn for the look of the keyboard and do nothing.',
      'On a phone, tapping a field opens your own keyboard, and the drawn one steps aside. The With fields carry the real attribute, so read your own Enter key there. The Without fields have none, so your browser may guess a better word than return.',
      'The fields are 44 px tall with 16 px text, so phones do not zoom in. The drawn letters are smaller than a phone’s own, and the Enter key is 36 px tall.',
    ],
    screenReader: [
      'Entering a field announces what its Enter key says, once and politely, and a press announces what it did. On a phone the card does not announce the key, since the screen reader reads the real one.',
      'Each field has a real label, and the same one in both cards. Press Enter for me reads out both cards together. The drawn keyboard and the attributes beside the fields are hidden from screen readers.',
    ],
    motion:
      'The word on the key pops in when it changes, and done slides the keyboard away. Under prefers-reduced-motion both change at once, and a pressed key only changes colour.',
  },
  publishedAt: '2026-12-23',
  updatedAt: '2026-12-23',
};
