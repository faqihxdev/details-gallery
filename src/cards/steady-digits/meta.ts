import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Steady digits',
  category: 'Feedback',
  group: 'Loading, saving and status',
  colour: '#af1b00',
  cardSummary:
    'A number that keeps changing has digits of one width and room to grow, so it does not shake or push what is beside it.',
  description:
    'In many fonts a 1 is much narrower than a 0: in Instrument Sans, used here, a little over half the width. That suits a sentence, but a running timer, a live price or a download count gets wider and narrower with every change, and pushes whatever follows it. The button you are about to press will not keep still. font-variant-numeric: tabular-nums swaps in digits of one width, if the font has them. We checked some font files. Inter, Geist and Montserrat have both kinds, and use the uneven ones unless told otherwise. So does Apple’s system font, where native apps ask for monospacedDigit. The Poppins and DM Sans files from Google Fonts have only uneven digits, so there tabular-nums changes nothing, and the number needs another font or a fixed-width box around each digit. Lato and Roboto are even from the start. Arial is too, but it sets two 1s closer together, so 11 still moves until tabular-nums is on. That is one way to miss the problem: it can arrive with the web font. Even digits do not fix the length. Going from 9:59 to 10:00 adds a digit, and a minus sign adds one more character, so give the number a box as wide as the longest value it can show and align it to the right. Here a hidden copy of 00:00.0 sits in the same grid cell and holds the room. The ch unit is only close, because it measures the font’s ordinary 0: that is 0.68 em here, where an even digit is 0.60 em, and in Inter it is a little too narrow. Keep the ordinary digits for numbers in a sentence, where a 1 of full width leaves gaps. Rauno Freiberg’s interface guidelines ask for tabular figures in tables and timers, and Vercel’s ask for them wherever numbers are compared.',
  seoDescription:
    'Run two timers side by side. In one, narrow and wide digits shake the time and push the Stop button about; in the other, tabular-nums keeps both still.',
  keywords: [
    'tabular-nums',
    'font-variant-numeric',
    'tabular figures',
    'monospaced digits',
    'counter',
    'stopwatch',
    'timer jitter',
    'number layout shift',
    'live price',
    'UI micro-interactions',
  ],
  doRule:
    'Set font-variant-numeric: tabular-nums on numbers that change or line up. If the font’s digits differ in width and it has no tnum feature, use another font for them. Right-align the number over a hidden copy of its longest value in the same grid cell, sign included.',
  dontRule:
    'Let a changing number size its own box beside a button or text, reserve the room in ch, which measures the font’s ordinary 0, trust tabular-nums in Poppins or DM Sans, which lack it, or set it on numbers in a sentence.',
  principles: [
    {
      slug: 'visual-stability',
      how: 'No single change here is big enough to look like a jump, but a timer can make ten a second, and the button beside it never rests.',
    },
  ],
  a11y: {
    keyboard: [
      'Start and Stop are one button, so focus stays on it and Enter or Space starts and stops the time.',
      'A button that moves is no trouble from the keyboard. The shaking is still there to read past.',
    ],
    pointerAndTouch: [
      'Each button is 44 px tall. In the Without card it moves under the pointer up to ten times a second, which is hardest on anyone who aims slowly.',
      'Start at 9:57 sets both timers to gain a digit three seconds in. In the With card the room for it is already there, drawn as an empty box while Show widths is on.',
    ],
    screenReader: [
      'The time has role="timer", which screen readers do not read out on each change. Stopping announces how far the button moved.',
      'tabular-nums changes only how digits are drawn. The text that is read out and copied is the same.',
      'The line that traces the button is hidden from screen readers. Moves and Shift give the same facts as text.',
    ],
    motion:
      'The shaking is layout, not an animation, so prefers-reduced-motion does not stop it. Only even digits do. Under that setting the traced line appears once you press Stop.',
  },
  publishedAt: '2026-12-23',
  updatedAt: '2026-12-23',
};
