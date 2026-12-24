import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Thumb reach',
  category: 'Actions',
  group: 'Buttons and actions',
  colour: '#00699e',
  cardSummary: 'On a phone, the main action sits low on the screen, where the thumb of the hand holding it already reaches.',
  description:
    'Steven Hoober watched 1,333 people using their phones, and 49% held the phone in one hand. That thumb sweeps the bottom of the screen easily, stretches for the middle, and cannot reach the top corners without a shift of grip: the phone slides down in the palm, or the other hand comes to help. A New or Compose button in the top bar costs that shuffle on every press. Put the main action low, in a bottom bar or a floating button, and the thumb is already there. Bottom right suits the right thumb, which did two thirds of the one-handed tapping he saw. The other third was the left thumb, so keep the action near the bottom edge, where both reach, or follow the hand a person chooses in settings.',
  seoDescription:
    'Press New on two phones held in one hand. One puts it in the top corner and the hand shifts its grip; the other puts it under the thumb.',
  keywords: [
    'thumb zone',
    'one-handed use',
    'mobile reachability',
    'bottom navigation',
    'floating action button',
    'left-handed mobile',
    'UI micro-interactions',
  ],
  doRule:
    'Put a phone screen’s main action low, within the thumb’s easy reach: a bottom bar or a floating button near the bottom edge. Keep it reachable by either thumb, or mirror it when a person says which hand they use.',
  dontRule:
    'Put the action people press most in the top bar of a phone screen, where one hand can reach it only by shifting its grip.',
  principles: [
    {
      slug: 'fitts-law',
      how: 'The law counts only distance and size, and a top corner costs more than that: past the thumb’s reach, the hand has to change its grip before it can start to move.',
    },
  ],
  a11y: {
    keyboard: [
      'New is a button in each phone. Tab reaches it, and Enter or Space presses it and plays the thumb, as a click would.',
      'Hold in chooses the hand for both phones, as a pair of buttons that say which is pressed. Reset both puts the notes and the hands back.',
    ],
    pointerAndTouch: [
      'Click or tap New. The drawn hand stands in for the one holding your phone: it reaches, and if New is out of reach the phone slides down in its palm first.',
      'Each New answers a touch at least 8 px beyond its edge, in an area never smaller than 44 by 44 px. Show thumb zone shades the reach in With, from the easy area around the thumb to the area that needs a shift of grip, with a key that names each shade.',
    ],
    screenReader: [
      'The hand and the zones are hidden from screen readers. Each phone is a list of notes with a New button, and a pressed New adds a New note at the top.',
      'What happened is announced once the thumb lands: whether the grip had to shift. Changing the hand is announced from the tray.',
    ],
    motion:
      'The thumb swings to New, and for a button out of reach the phone slides and tips in the palm first. Under prefers-reduced-motion nothing travels: the hand shows its end pose and the result at once, then returns.',
  },
  publishedAt: '2026-12-20',
  updatedAt: '2026-12-20',
};
