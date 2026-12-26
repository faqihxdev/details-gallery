import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Not colour alone',
  category: 'Feedback',
  group: 'Loading, saving and status',
  colour: '#867208',
  cardSummary: 'A status carries a shape and a word as well as its colour, so it still reads to someone who cannot tell red from green.',
  description:
    'About one man in twelve, and one woman in two hundred, sees red and green as much the same colour. To them a status list of red and green dots is a list of identical dots, and a chart with a red line and a green line is two lines and a legend that cannot be matched to them. WCAG 1.4.1 Use of Color asks that colour is never the only thing carrying a meaning. Keep the colour, since it helps everyone else scan, and add a cue that survives without it: a shape that differs, a check or a cross inside it, and the word itself, Up or Down. On a chart, name each line where it ends, as the UK’s Office for National Statistics does, so nobody has to match swatches to lines. Design systems differ on how much to add: some settle for a distinct icon, others always write the word. Where there is room, write the word, since a shape has to be learned and a word does not.',
  seoDescription:
    'Find the services that are down in two status lists, then see both with deuteranopia. One marks status with red and green dots; the other adds shapes and words.',
  keywords: [
    'use of color',
    'color blindness',
    'colorblind',
    'colourblind',
    'deuteranopia',
    'WCAG 1.4.1',
    'status indicators',
    'direct labelling',
    'accessible charts',
    'UI micro-interactions',
  ],
  doRule:
    'Give every status, alert and chart series a cue besides its colour: a shape or icon that differs, and a word where there is room. Name chart lines where they end rather than in a legend.',
  dontRule:
    'Tell states or series apart by colour alone, such as red and green dots, rows tinted by status, or a legend of coloured swatches.',
  principles: [
    {
      slug: 'solve-for-one',
      how: 'The check and the word Up are there for someone who cannot tell the dots apart, and they also hold on a screen in the sun and on a page printed in grey.',
    },
  ],
  a11y: {
    keyboard: [
      'Tab moves through the five checkboxes, then Restart, in each window. Space ticks a box, and Enter restarts what is ticked, from Restart or from a box.',
      'See it with deuteranopia is a checkbox in the tray. Reset both makes two new services go down in each window.',
    ],
    pointerAndTouch: [
      'Click or tap anywhere on a row to tick it: the whole row, 44 px tall, is the target, not just the 20 px box.',
      'See it with deuteranopia runs both windows through the colour matrix of Machado, Oliveira and Fernandes (2009), which shows red and green roughly as people with deuteranopia see them. It is an approximation: no filter shows exactly what one person sees.',
    ],
    screenReader: [
      'In With, each checkbox is described by its status, so it reads as “Sign-in, checkbox, not checked, Down”. The icons are hidden, since the word says the same.',
      'In Without, the dots are hidden from screen readers because they have no text, as on a site that relies on colour, so a screen reader hears only the names. That gap is part of what the card shows.',
      'What each restart did is announced in a polite live region, and so are the changes made from the tray.',
    ],
    motion: 'Nothing travels. A ticked row is tinted, and the filter turns on and off at once.',
  },
  publishedAt: '2026-12-20',
  updatedAt: '2026-12-20',
};
