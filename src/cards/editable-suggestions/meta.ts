import type { CardMeta } from '../types';

export const meta: CardMeta = {
  slug: 'editable-suggestions',
  title: 'Editable suggestions',
  medium: 'Search boxes with suggestions',
  category: 'Navigation',
  family: 'Intent',
  colour: '#9b5de5',
  cardSummary: 'Arrowing to a search suggestion puts it in the field, so you can keep typing from it.',
  description:
    'A suggestion list often holds most of what someone means to search for. Type “run” and “running shoes” is second in the list, but what they want is running shoes for women. If the arrow keys only move a highlight, the field still says “run”, and the next letters go after that, so the search is for “run women” and finds nothing. Putting the highlighted suggestion in the field lets them carry on from it. Up past the first suggestion, or Escape, brings back exactly what they typed. On a touch screen an arrow beside each suggestion does the same.',
  seoDescription:
    'Type “run” in two shop search boxes and arrow to “running shoes”. One leaves the field as you typed it; the other puts the suggestion in so you can add “women”.',
  keywords: [
    'search suggestions',
    'autocomplete keyboard navigation',
    'combobox arrow keys',
    'query suggestions UX',
    'aria-activedescendant',
    'search autocomplete',
    'UI micro-interactions',
  ],
  doRule:
    'When Up or Down highlights a suggestion, put its text in the field and keep what was typed. Bring that back on Up past the first suggestion or on Escape, and let typing carry on from the suggestion.',
  dontRule:
    'Move a highlight while the field keeps the old text, so the next letters land after what was typed and the suggestion has to be typed out in full.',
  a11y: {
    keyboard: [
      'Each box is a combobox with a list of suggestions: Down and Up move through them and wrap back to what you typed, Enter searches, and Escape closes the list. In the With box Escape also brings back what you typed; a second Escape clears the field.',
      'Focus stays in the field the whole time, so typing always lands there. In the Without box Enter on a highlighted suggestion searches for it straight away.',
    ],
    pointerAndTouch: [
      'A click or tap on a suggestion searches for it in both boxes. In the With box the arrow beside each suggestion puts it in the field without searching, so a phone keyboard can carry on from it. Each suggestion is 44 px tall, and its arrow is a 44 px square.',
      'The field is 48 px tall with 16 px text, so phones do not zoom in on it. Type it for me runs the same keys in both boxes for anyone who would rather watch, and stepping into a field stops it.',
    ],
    screenReader: [
      'The field has role="combobox" with aria-expanded and aria-controls, and points at the highlighted suggestion with aria-activedescendant, so it is read out as it is reached. In the With box the field’s new text is read too.',
      'The number of suggestions is announced once typing pauses, and each search result once. The arrow beside a suggestion is hidden from screen readers, since Down does the same. The hint, counts and kept text are plain text, not live regions.',
    ],
    motion: 'Nothing in this card moves. The tray types at the same pace under prefers-reduced-motion, and the page jumps to the pair instead of scrolling.',
  },
  publishedAt: '2026-12-10',
  updatedAt: '2026-12-10',
};
