import type { CardMeta } from '../types';

export const meta: CardMeta = {
  slug: 'slider-precision',
  title: 'Slider precision',
  medium: 'Price and range sliders in filters',
  category: 'Controls',
  family: 'Intent',
  colour: '#e43bae',
  cardSummary: 'A price slider gives most of its track to the prices most products have, and takes a typed price too.',
  description:
    'A shop’s price filter runs from $0 to its dearest product, say $5,000, while most of what it sells costs under $200. On a slider spaced evenly, that range is the first few pixels of the track. On a track 250 px wide each pixel is worth $20, so $100 is a target a pixel or two wide, under the thumb, and on a phone a fingertip covers the whole stretch. With $10 steps, the arrow keys take 490 presses to go from $5,000 to $100. In 2015 Baymard found that 83% of the top shops with a slider spaced it evenly over values that are not spread evenly. Space the track by where the prices are instead: every step takes the same width, small steps where products cluster and large ones where they thin out. A list of stops does it, as does a logarithmic curve or a scale drawn from the prices themselves. An uneven track no longer tells the price by where the thumb is, so the price has to show while it moves. Baymard also asks for a text field beside every price slider, for anyone who already knows their number. NN/g goes further: when the exact value matters, use a field and no slider at all. A slider with a field serves both, the slider for looking around and the field for the number.',
  seoDescription:
    'Try to show only headphones under $100. One price slider packs $0 to $200 into a few pixels; the other gives $5 steps where prices cluster and takes a typed price.',
  keywords: [
    'price range slider',
    'logarithmic slider',
    'non-linear slider scale',
    'price filter UX',
    'aria-valuetext',
    'input type range',
    'UI micro-interactions',
  ],
  doRule:
    'Space a price slider by where prices cluster: an input type="range" over an index into a list of stops, small steps where products sit. Set aria-valuetext to the price, show it while dragging, and add a typed field.',
  dontRule:
    'Map a range input evenly from $0 to the dearest product, so the prices most products have fit in a few pixels, and the arrow keys take hundreds of presses to reach them.',
  a11y: {
    keyboard: [
      'Both sliders are native input type="range". In the Without card each arrow key steps $10, as its step says, so $5,000 to $100 is 490 presses. In the With card each arrow key moves one stop: $5 up to $200, then $25, $100 and $500. Page Up and Page Down move ten stops, and Home and End go to either end.',
      'The With card’s price field filters as you type and counts as a move on Enter or on leaving the field. Anything but digits is dropped, and a price over $5,000 is read as $5,000.',
    ],
    pointerAndTouch: [
      'In the Without card $0 to $200 is the first 4% of the track. In the With card it is about 60% of it, and each $5 step there is as wide as a $500 step at the top end.',
      'The price shows above the thumb while it is held, where a finger does not cover it. Each slider is 44 px tall; a sideways drag moves the thumb, and an upward or downward one scrolls the page.',
      'Show the prices puts a dot under the With track at each pair’s price, filled while that pair is shown.',
    ],
    screenReader: [
      'The With slider’s value is a stop number, so aria-valuetext gives the price, and a screen reader says “$100” rather than “20”. The Without slider’s value is the price itself, read as a bare number, as most price sliders are.',
      'Pairs that are filtered out are hidden from screen readers, and the list is named for the price it is filtered to. The result of each move is announced once, politely, after the keys stop.',
    ],
    motion: 'Pairs fade as they are filtered out. Under prefers-reduced-motion they change at once.',
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
};
