import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Flick to dismiss',
  category: 'Motion',
  group: 'Dialogs, menus and popovers',
  colour: '#ec13ff',
  cardSummary: 'A short, quick flick closes a sheet, because the speed at release counts as well as the distance.',
  description:
    'People throw a sheet away with a flick: a few dozen pixels, very fast, trusting it to carry on. If only distance counts, that flick is a short drag, and the sheet springs back. So look at the speed as the finger lifts too. Past a threshold, 400 px/s here, the flick decides and the sheet goes the way it was thrown: down closes it from anywhere, and up keeps it open even from past half way, when someone has changed their mind. Below the threshold the distance decides as before, so a slow drag past half way still closes. Take the speed from the last 100 ms or so before release and not from the whole drag. A drag that stops before the finger lifts then has no speed, and a flick at the end of a long, slow drag still counts. Then start the closing motion at that speed, so the sheet leaves the finger without a hitch. Teams disagree on the rule. Vaul, a drawer for React, closes at 0.4 px/ms or a quarter of the height, but takes the average speed of the whole drag, so a slow start can hide a flick. The bottom sheet in Android’s Material library adds a tenth of a second of travel at the release speed and closes if that lands past half its resting height, so speed and distance count together. The gesture library @use-gesture calls it a swipe from 0.5 px/ms, over at least 50 px, in under 250 ms.',
  seoDescription:
    'Flick a bottom sheet down on two drawn phones. One measures only distance and springs back; the other reads the speed at release and closes.',
  keywords: [
    'flick to dismiss',
    'swipe to close bottom sheet',
    'drawer velocity threshold',
    'momentum based dragging',
    'drag release velocity',
    'gesture velocity handoff',
    'UI micro-interactions',
  ],
  doRule:
    'When a dragged sheet is let go, measure its speed over the 100 ms before pointerup, so a drag that stopped has none. Above about 400 px/s follow its direction: down closes, up keeps it open. Below that, close past half way. Start the animation at the release speed.',
  dontRule:
    'Decide by distance alone, average the speed over the whole drag, or animate out from a standstill. Don’t leave dragging as the only way to close: keep a Close button and Escape.',
  principles: [
    {
      slug: 'fluid-interfaces',
      how: 'A flick is a small movement that stands for a large one, so the sheet finishes what the hand began instead of measuring how far it got.',
    },
  ],
  a11y: {
    keyboard: [
      'Tab reaches the pin and then the sheet’s Close button. Enter or Space on Close, or Escape anywhere in the phone, closes the sheet, and focus moves to the pin that opens it again.',
      'Play a flick, Play a slow drag and Play a flick back up run the same stroke through both sheets, so the difference shows without a pointer.',
    ],
    pointerAndTouch: [
      'Drag the sheet with a mouse as if it were a finger, or use a finger on a phone. The phone around it is drawn, but the speeds are measured from your own pointer. A sheet that is still moving can be caught.',
      'The Close button does the same with one press, as WCAG 2.5.7 asks of anything that is dragged. It and the pin are at least 44 px to a finger, and a press that moves less than 6 px is still a press.',
      'The page does not scroll from a finger on the sheet, since the sheet takes that drag. It scrolls from everywhere else, and two fingers still zoom.',
    ],
    screenReader: [
      'The sheet is a region named for the place. It leaves the reading order while it is closed, and the pin says whether it is expanded.',
      'What a drag did, its speed and why the sheet closed or went back are announced once, politely. After a stroke is played, both results are read together, Without first. The meter and the half way line are hidden.',
    ],
    motion:
      'The With sheet leaves or returns on a spring that starts at the release speed. The Without sheet takes 300 ms from a standstill. Under prefers-reduced-motion the sheet still follows the finger, then opens or closes at once.',
  },
  publishedAt: '2026-12-23',
  updatedAt: '2026-12-23',
};
