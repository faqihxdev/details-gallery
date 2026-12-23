import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Whole characters',
  category: 'Forms',
  group: 'Forms and fields',
  colour: '#99d812',
  cardSummary:
    'A character count takes a family emoji as one character, not eleven, and the limit and the delete key never leave a piece of one behind.',
  description:
    'A string in JavaScript is a list of UTF-16 code units, and most emoji take several. A party popper is 2, a thumbs up with a skin tone is 4, and a family of four is 11: four people and the three invisible joiners between them. A counter that shows .length charges all of that to the person typing, so one emoji uses up half of a 20-character status. The limit then cuts by the same unit. maxlength counts code units by its specification, and with room for 3, Chrome 159 kept the father and dropped the rest of the family, on a paste as well as on typing. A polar bear becomes a brown bear, and a skin tone goes back to yellow. Safari’s maxlength counted whole characters until Safari 17, in 2023, when it changed to match the others. A delete key of your own, as in an emoji panel, breaks them the same way when it removes the last code unit. Intl.Segmenter splits text into what people see as one character, which Unicode calls a grapheme cluster, and every current browser has it since Firefox added it in 2024. Count, cut and delete with it, and the numbers agree with the eye. [...text] is not enough: it splits the pairs correctly but still counts the family as 7. The server has to use the same rule, or it will refuse what the counter allowed, and Python’s len() also says 7. Mastodon’s server counts its 500 by grapheme. Give the server a second limit in bytes, since one character can hold any number of accents: Unicode’s own advice is to use the two together, and Bluesky allows 300 characters and 3,000 bytes a post. Some services count differently on purpose. X takes every emoji as 2 of its 280, so a counter for a post on X has to say what X will say. Leave the Backspace key on the keyboard to the browser: Chrome takes a whole emoji with it, but goes back through a Hindi syllable one sign at a time, so a slip in one sign can be fixed alone. Both cards here stop at the limit, so that only the unit differs. A field that keeps what is over is Soft limits.',
  seoDescription:
    'Add a family emoji to two 20-character fields. One counts it as 11 and leaves one man of it; the other counts it as 1 and deletes it in one press.',
  keywords: [
    'Intl.Segmenter',
    'grapheme cluster',
    'emoji string length',
    'character counter emoji',
    'maxlength emoji',
    'truncate emoji',
    'form design UX',
  ],
  doRule:
    'Count, cut and delete by the segments of new Intl.Segmenter(undefined, { granularity: "grapheme" }), and enforce the limit in your input handler, not with maxlength. Count the same way on the server, with a cap in bytes too.',
  dontRule:
    'Count with .length, limit with maxlength or cut with slice(): they work in UTF-16 code units, so a family emoji costs 11 and the limit can leave one parent of it, or half a character.',
  a11y: {
    keyboard: [
      'The field is a plain text input, and the emoji and the delete key after it are buttons. Each emoji goes in at the caret, and focus stays on its button so several can be added in a row.',
      'Backspace on your own keyboard is left to the browser in both cards. The delete key beside the emoji is the card’s own, and takes one code unit in Without and one character in With.',
      'Ctrl+Z, or Cmd+Z on a Mac, takes back an emoji or a delete made while the caret is in the field. One made from the keyboard on its button cannot be undone that way, and clears what the browser could undo before it.',
    ],
    pointerAndTouch: [
      'Every button in the card is 44 px tall. With a mouse, pressing one keeps the caret in the field, and on a phone it does not open the keyboard.',
      'The field uses 16 px text, so phones do not zoom in on it. An emoji from your own keyboard, or pasted, is counted and cut the same way.',
    ],
    screenReader: [
      'The field points at its count with aria-describedby. After a press the result and the count are announced once, politely, such as “Counted the family as 1, with room for 2 more. 18 of 20 characters used.” While you type, the count waits for a pause of a second.',
      'The marks under each character are drawn, and hidden from screen readers, which read the status as one text. Each emoji button is named, such as Add polar bear.',
      'Emoji look different on each system. Newer ones draw the family as grey figures, and Windows has no pictures for country flags, so the card has none.',
    ],
    motion: 'Only a pressed button moves, by a slight squeeze. Under prefers-reduced-motion it changes colour instead.',
  },
  publishedAt: '2026-12-23',
  updatedAt: '2026-12-23',
};
