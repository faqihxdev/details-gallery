import type { CardMeta } from '../types';

export const meta: CardMeta = {
  slug: 'accent-free-search',
  title: 'Accent-free search',
  medium: 'Search boxes and list filters',
  category: 'Controls',
  family: 'Intent',
  colour: '#44d011',
  cardSummary: 'Typing “sao” finds São Paulo and “zurich” finds Zürich, because the search compares letters without their accents.',
  description:
    'Someone looking for São Paulo types “sao”, because their keyboard has no ã or they do not know the name has one. A filter that lower-cases both sides and calls includes() treats ã and a as different letters and shows nothing, so the person decides the city is not there. Compare letters without their accents instead: lower-case the name and the query, split each accented letter into its letter and its mark with normalize("NFD"), and drop the marks. A few letters, such as ø, ł, ß and æ, have no mark to drop, so map those as well, or compare with Intl.Collator at sensitivity “base”, where a, á and A are equal, as MDN describes. Highlight the match in the name as written, so São Paulo keeps its accent. Folding is not right for every reader. In Spanish n and ñ are different letters, in Swedish å, ä and ö are letters of their own, and in Turkish so are ı and i. An Intl.Collator made for one of those languages keeps them apart, and Algolia, which folds by default, lets an index keep chosen letters. Teams split on this: a product with one main language often folds as that language does, while one with readers everywhere folds everything, since a missing result costs more than an extra one.',
  seoDescription:
    'Type “sao” into two city searches. One compares ã with a and finds nothing; the other drops the accents on both sides and finds São Paulo.',
  keywords: [
    'accent-insensitive search',
    'diacritic-insensitive search',
    'normalize NFD',
    'Intl.Collator sensitivity base',
    'search filter',
    'internationalisation',
    'UI micro-interactions',
  ],
  doRule:
    'Match search text without accents or case: lower-case both sides, normalize("NFD"), strip /\\p{M}/gu, map ø ł ß æ, or compare with Intl.Collator({ sensitivity: "base" }). Highlight the match in the original name.',
  dontRule:
    'Filter with name.toLowerCase().includes(query.toLowerCase()), so “sao” finds no São Paulo and “izmir” no İzmir, and a person without the accent on their keyboard decides it is not there.',
  a11y: {
    keyboard: [
      'Each box is a labelled search field. The list filters as you type, and Escape clears the box.',
      'Starting a run from the tray leaves focus on the button. Stepping into either box stops the run and hands the typing over.',
    ],
    pointerAndTouch: [
      'Each box is 48 px tall with 16 px text, so phones do not zoom in on focus. The switch and tray buttons have 44 px hit areas.',
      'Type it for me types the same name, without its accents, into both boxes for anyone who would rather watch than type: “sao”, then “zurich”, “lodz” and “izmir”.',
    ],
    screenReader: [
      'Each box is described by its results line, which says how many cities match. When typing pauses for 600 ms a polite live region reads the count, so the Without box says “No cities match” where the With box names a number. A run from the tray is read out once, when it starts and when it ends, naming what each box found.',
      'The matched letters are marked with mark, and the hint says in words which cities the Without box missed and why. Show folded writes the text the With box compares next to each name.',
    ],
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
};
