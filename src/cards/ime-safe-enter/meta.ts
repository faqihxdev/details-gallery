import type { CardMeta } from '../types';

export const meta: CardMeta = {
  slug: 'ime-safe-enter',
  title: 'IME-safe Enter',
  medium: 'Chat boxes and search fields',
  category: 'Actions',
  family: 'Intent',
  colour: '#5c7cfa',
  cardSummary: 'The Enter that confirms a word in a Japanese, Chinese or Korean keyboard never sends the message.',
  description:
    'People who write Japanese, Chinese or Korean type through an input method: letters build a word, Space offers the characters for it, and Enter confirms the one they want. That Enter reaches the page too. A chat box that sends on every Enter sends the message the moment its first word is confirmed, so it goes out a word at a time, and some browsers then put the confirmed word back in the empty box. While a word is being written the key event says so, with isComposing set, so a careful box lets that Enter finish the word and sends only on the next one.',
  seoDescription:
    'Write Japanese in two chat boxes that send on Enter. One sends each word as you confirm it; the other waits until the word is finished and sends the whole message.',
  keywords: [
    'IME composition',
    'isComposing',
    'keyCode 229',
    'compositionend',
    'Enter to send',
    'Japanese input',
    'CJK input method',
    'UI micro-interactions',
  ],
  doRule:
    'Ignore an Enter that has isComposing set, or keyCode 229, and in Safari one that arrives just after compositionend. That Enter confirms a word; send on the next one.',
  dontRule:
    'Send on every Enter keydown. The Enter that confirms a word in an input method sends half a message, and the word can land in the box again after it has gone.',
  a11y: {
    keyboard: [
      'With Japanese input on, letters in either box become kana, Space offers kanji for the words the card knows and then cycles them, Arrow Up and Down cycle too, Backspace undoes a letter, and Escape goes back to the kana and then drops the word. Tab, a click or any other key confirms the word as it stands.',
      'Turn Japanese input off to use your own input method: the With card ignores an Enter with isComposing set, or keyCode 229, or one within 100 ms of compositionend, as Safari sends it, and the Without card sends on all of them. Real input methods behave the same way as the card’s own.',
    ],
    pointerAndTouch: [
      'The message box is 48 px tall with 16 px text, so phones do not zoom in on it, and its Enter key is labelled Send. Send is a 48 px button, and the tray buttons have 44 px hit areas.',
      'A phone keyboard often runs an input method of its own, and the card’s steps aside for it. Type it for me writes the same phrase, nihongo de kaite imasu, into both boxes for anyone who would rather watch. Stepping into a box stops it and hands the typing over.',
    ],
    screenReader: [
      'Each box has a real label and points at its help line with aria-describedby. Sent messages are a list, and a message in Japanese is marked lang="ja" so it is read in Japanese.',
      'Sending and confirming are announced once, politely: Sent “日本語” too early, or Confirmed “日本語”. Composing itself is not announced; your own input method speaks for itself. The counts, meter and hint are plain text, not live regions.',
    ],
    motion:
      'A sent message rises a few pixels into the thread. Under prefers-reduced-motion it appears at once, and the tray types at the same pace.',
  },
  publishedAt: '2026-12-10',
  updatedAt: '2026-12-10',
};
