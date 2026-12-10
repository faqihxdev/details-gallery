import type { CardMeta } from '../types';

export const meta: CardMeta = {
  slug: 'type-to-select',
  title: 'Type to select',
  medium: 'Custom selects and listboxes',
  category: 'Controls',
  family: 'Intent',
  colour: '#c92a8a',
  cardSummary: 'Typing a few letters in an open custom select jumps to the option that starts with them, as a native select does.',
  description:
    'In a native select, someone who wants Portugal types “por” and is there. They have done it in every country list for years, so they do it without thinking. A hand-built select that answers only to the arrow keys and the pointer ignores the letters, and Portugal is 36 presses of Down away. Typeahead keeps the letters typed in quick succession as one search, matches the options that start with them, and forgets them after half a second of quiet. Pressing the same letter again steps through the options that start with it.',
  seoDescription:
    'Open two country selects and type “por”. One ignores the letters and leaves you 36 presses of Down from Portugal; the other jumps straight to it.',
  keywords: [
    'typeahead',
    'listbox type to select',
    'custom select keyboard',
    'select-only combobox',
    'aria-activedescendant',
    'ARIA APG combobox',
    'UI micro-interactions',
  ],
  doRule:
    'Let typed letters move to the first option that starts with them. Keep letters typed within about half a second as one search, let the same letter again step through its options, and let typing on the closed select open it at the match.',
  dontRule:
    'Build a select that answers only to the arrow keys and the pointer, so the letters someone types out of habit do nothing and a long list has to be walked one option at a time.',
  a11y: {
    keyboard: [
      'Each select is a select-only combobox, as in the ARIA Authoring Practices: Down, Up, Enter or Space opens it, Down and Up move, Home, End, Page Up and Page Down jump, Enter or Space chooses, Escape closes without choosing, and Tab chooses and moves on.',
      'In the With select letters typed within 500 ms build one search, a space included while a search is running, so “united k” reaches United Kingdom. Typing on the closed select opens it at the match. In the Without select letters do nothing, and the card says how far the arrow keys would have to go.',
    ],
    pointerAndTouch: [
      'A click or tap opens the list and another on an option chooses it. Options are 44 px tall, and the select is 48 px tall with 16 px text. The list fades at an edge where there is more to scroll.',
      'A phone shows no keyboard for a select, so typing to select needs a hardware keyboard. Type it for me presses the same keys on both selects for anyone who would rather watch, and stepping into either one stops it.',
    ],
    screenReader: [
      'Focus stays on the select, which points at the active option with aria-activedescendant, so each option is read as it is reached, including the one typed letters jump to. The list is a listbox named Country, and the select says whether it is open.',
      'The typed letters, the counts and the hint are plain text, not live regions, so typing is never talked over. A run from the tray is announced once when it starts and once when it ends.',
    ],
    motion:
      'The list fades in and drops a few pixels as it opens, and the bar under the typed letters empties over 500 ms. Under prefers-reduced-motion the list appears at once and the bar stays full until the letters are forgotten.',
  },
  publishedAt: '2026-12-10',
  updatedAt: '2026-12-10',
};
