import type { CardMeta } from '../types';

export const meta: CardMeta = {
  slug: 'two-step-backspace',
  title: 'Two-step Backspace',
  medium: 'Recipient and tag fields',
  category: 'Forms',
  family: 'Intent',
  colour: '#b319a6',
  cardSummary:
    'In a recipient field, the Backspace after the typed text is gone highlights the last name, and only the next one removes it.',
  description:
    'A To field, a tag box or a filter bar holds its picks as chips, with a text box after them for the next one. Backspace deletes the letters typed there, and once they are gone the next Backspace reaches the chip before them. That press is often still meant for the letters: a key held a moment too long, or pressed once more than the word needed. If it removes the chip at once, a recipient goes without a sound, and the email is sent without them. React-Select and MUI Autocomplete both do that by default: React-Select’s backspaceRemovesValue is true, and MUI removes the last tag whenever the text box is empty. A two-step Backspace stops first. The press after the text is gone highlights the last chip, and the next press removes it, so removing is a choice made while looking at the name. A held key stops at the highlight, since a repeat is not a new press. The same highlight lets the arrow keys walk the chips and Delete remove one, as both libraries already allow from ArrowLeft. Teams differ here. Some keep the one-press removal as the quickest fix for a wrong pick, and some turn removal by Backspace off, which React-Select allows with backspaceRemovesValue={false}. The two steps keep the quick fix and cost one more press.',
  seoDescription:
    'Type a name into a To field, delete it and press Backspace once more. One field loses a recipient; the other highlights the chip first and waits.',
  keywords: [
    'backspace remove chip',
    'tag input backspace',
    'react-select backspaceRemovesValue',
    'MUI Autocomplete multiple backspace',
    'email recipient field',
    'chip input accessibility',
    'form design UX',
  ],
  doRule:
    'In a chip field, when keydown brings Backspace with the text box empty, highlight the last chip and announce it. Remove it only on a later keydown with event.repeat false. Arrow keys move the highlight; typing clears it.',
  dontRule:
    'Remove the last chip on the first Backspace in an empty text box, as React-Select’s backspaceRemovesValue and MUI Autocomplete do by default, so a held key or one extra press drops a recipient unseen.',
  a11y: {
    keyboard: [
      'Backspace deletes the letters in the text box in both cards. With the box empty, the next Backspace removes the last recipient in Without and highlights it in With, where a second Backspace, or Delete, removes it.',
      'A held Backspace repeats in Without until the recipients run out. In With a repeat never removes a recipient, so a held key stops at the highlight.',
      'ArrowLeft at the start of the text box highlights the last recipient in both cards, and the arrow keys move along them; ArrowRight past the last goes back to the text box. Typing or Escape lets go of the highlight. Enter or a comma adds what was typed as a recipient.',
      'The field is one Tab stop. The remove buttons are left out of the Tab order, since the arrow keys and Delete reach every recipient.',
    ],
    pointerAndTouch: [
      'Clicking or tapping a recipient highlights it, and its remove button removes it, with focus kept in the text box. Each remove button’s hit area is 40 px tall and stops short of the name beside it, and the text box uses 16 px text, so phones do not zoom in.',
      'Delete a name for me types Dan into both cards, then holds Backspace a moment too long, for when no keyboard is at hand.',
    ],
    screenReader: [
      'The text box is labelled To and described by the recipients it holds. The recipients are a list, and each remove button is named, such as Remove Ben Okafor.',
      'Focus stays in the text box, so a highlight is announced politely, such as “Chloé Martin highlighted. Press Backspace again to remove.”, and so is each removal, with the number of recipients left. A held Backspace in Without is announced once, when the key is let go, naming every recipient it removed.',
    ],
    motion:
      'A highlighted recipient changes colour and gains a ring; nothing moves. Under prefers-reduced-motion the colour changes at once.',
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
};
