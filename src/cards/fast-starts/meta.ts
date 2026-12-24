import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Fast starts',
  category: 'Motion',
  group: 'Motion',
  colour: { c: '#c80fbb', k: '#b80eac' },
  cardSummary: 'A panel that sets off at full speed and then settles feels quicker, though it takes just as long.',
  description:
    'Someone who presses a button watches for the first sign that it worked. With ease-in-out the panel creeps away from its edge, so for the first moments almost nothing seems to happen. With ease-out it leaves at full speed and spends the time slowing down instead. The two carts here travel the same distance in the same 300 ms, but after 100 ms one is about a quarter open and the other nearly nine tenths. ease-in-out is on the Without card because it is the one people reach for: it sounds like the smooth choice. Tailwind’s class of that name, which the shadcn/ui sheet uses, is a milder curve but still starts slowly. Plain ease-in is slower still off the mark. The idea holds for anything that answers a press or arrives: menus, dialogs, toasts, tooltips, an accordion, a switch. Something already on screen that moves to another place may ease in and out, since the eye has to follow it. Leaving is shorter than arriving, 200 ms here. Teams disagree on the curve for leaving. Material speeds up what leaves for good. Emil Kowalski uses ease-out both ways, and so does this card, because closing answers a press too. NN/g puts most interface animations between 100 and 400 ms, with about 100 enough for a switch. A better curve does not rescue a long one.',
  seoDescription:
    'Open two carts that take the same 300 ms. One creeps away with ease-in-out, the other starts at full speed with ease-out and feels quicker.',
  keywords: [
    'ease-out',
    'ease-in-out',
    'CSS easing',
    'cubic-bezier',
    'perceived speed',
    'panel animation',
    'motion design',
    'UI micro-interactions',
  ],
  doRule:
    'Give whatever arrives or answers a press an ease-out that starts at full speed, such as cubic-bezier(0.22, 1, 0.36, 1). A panel opens in about 300 ms and closes in 200. Keep ease-in-out for things that move between two places on screen.',
  dontRule:
    'Use ease-in, or one ease-in-out for everything: the first moments then show almost nothing. Tailwind’s transition classes start slowly too unless you add ease-out. Don’t stretch the time to show off the curve.',
  principles: [
    {
      slug: 'response-time-limits',
      how: 'What has moved by the first tenth of a second decides whether the press felt answered, and that is the part of the curve that differs here.',
    },
  ],
  a11y: {
    keyboard: [
      'Each Cart is a button: Enter or Space opens its cart and closes it again, at any moment. Escape closes it while focus is on the button, and focus stays there.',
      'Where the cards sit side by side, Open both runs the two carts together. Speed is a native range input: arrow keys step between 0.25× and 1×.',
    ],
    pointerAndTouch: [
      'The Cart button sits outside the panel, so it never moves from under the pointer, and it has a 44 px hit area.',
      'A press while a cart is still moving turns it back from where it is.',
    ],
    screenReader: [
      'Each Cart button exposes aria-expanded and aria-controls. The cart is a region of its own, and it leaves the reading order while it is closed.',
      'How long the cart took, and how far open it was after a third of that time, is announced once when it lands. After Open both, the two results are read together, Without first. The curves are hidden, since the line under them gives the same numbers.',
    ],
    motion:
      'Under prefers-reduced-motion both carts appear and close at once, with nothing travelling. The curves and the numbers stay, so the card still shows how each would have set off.',
  },
  publishedAt: '2026-12-24',
  updatedAt: '2026-12-24',
};
