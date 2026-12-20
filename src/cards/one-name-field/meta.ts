import type { CardMeta } from '../types';

export const meta: CardMeta = {
  slug: 'one-name-field',
  title: 'One name field',
  medium: 'Name fields in forms',
  category: 'Forms',
  family: 'Intent',
  colour: '#5a6fb0',
  cardSummary:
    'One Full name field takes a name as its owner writes it, a name of one word included, instead of a required first and last name.',
  description:
    'Not everyone has a last name to give. Sukarno, Indonesia’s first president, had one name, as many Indonesians do. In Korea, Japan and Hungary the family name comes first, and in parts of southern India and Malaysia a given name is followed by a father’s name rather than a family name. A form that requires a first name and a last name refuses some of these people and rearranges the rest: they type their one name twice, or a dot, and the form prints that on every parcel and letter it sends. One field labelled Full name takes the name as it is written. Baymard found more than one name field on 89% of the shops in its benchmark, and 42% of the people it watched typed their whole name into First name at least once. Teams split the name to sort by surname or to greet people by their first name, and neither works across cultures, as the W3C points out. To greet people, ask separately what to call them. Where the parts are needed, such as to match a passport, label them Given names and Family name, as GOV.UK does, and do not require the family name.',
  seoDescription:
    'Enter a name of one word, Sukarno, into a form that demands a last name, then into one Full name field that saves it as written.',
  keywords: [
    'full name field',
    'first name last name form',
    'single name field',
    'mononym form validation',
    'personal names around the world',
    'GOV.UK names pattern',
    'form design UX',
  ],
  doRule:
    'Ask for the name in one field labelled Full name, with autocomplete="name", and save it as written, one word or many. If you need a name to greet people by, ask for it separately.',
  dontRule:
    'Require a first name and a last name, so a person with one name is turned away or types it twice, and a family name that comes first is printed last.',
  a11y: {
    keyboard: [
      'Enter in any field presses Continue. A refused Continue puts focus in the first field with an error, so you can fix it there.',
      'Each tray button fills in both forms and presses Continue in each, and leaves focus on the button.',
    ],
    pointerAndTouch: [
      'Each field is 48 px tall with 16 px text, so phones do not zoom in on focus, and it capitalises words as you type without correcting their spelling. Continue, the switch and the tray buttons have 44 px hit areas.',
      'The With field sets autocomplete="name", so the browser can fill in the whole name at once. The Without fields set given-name and family-name.',
    ],
    screenReader: [
      'Each field has a real label. An error is tied to its field with aria-describedby and marks it with aria-invalid, and it clears as soon as the field has something in it.',
      'A refused or saved Continue is announced once, politely, and the tray reads out what both forms did. Show words adds a line under the With form that says the name was kept as written and how many words it has, as plain text.',
    ],
    motion:
      'Nothing in the pair moves. Under prefers-reduced-motion the page jumps to the pair instead of scrolling smoothly when you use the tray.',
  },
  publishedAt: '2026-12-20',
  updatedAt: '2026-12-20',
};
