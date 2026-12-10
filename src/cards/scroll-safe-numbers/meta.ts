import type { CardMeta } from '../types';

export const meta: CardMeta = {
  slug: 'scroll-safe-numbers',
  title: 'Scroll-safe numbers',
  medium: 'Number fields in long forms',
  category: 'Controls',
  family: 'Intent',
  colour: '#b8860b',
  cardSummary: 'Scrolling the page over a number field never changes its value.',
  description:
    'Someone types 7 nights, then scrolls down to Book with the pointer still resting on the field. In Chrome and Edge a focused number field under the pointer takes the wheel: each notch changes the value by one, and the form stays where it is. The booking goes through for 4 nights, and nothing pointed it out. Many custom steppers listen to the wheel in the same way. A field that leaves the wheel alone lets scrolling scroll, and the number changes only when someone types it or presses an arrow key, which they mean.',
  seoDescription:
    'Type 7 nights, then scroll past the field with the pointer on it. One number field takes the wheel and books 4 nights; the other lets the form scroll.',
  keywords: [
    'input type number scroll',
    'mouse wheel changes number input',
    'inputmode numeric',
    'number field UX',
    'GOV.UK number input',
    'wheel event',
    'UI micro-interactions',
  ],
  doRule:
    'Leave the wheel to scrolling. Use a text field with inputmode="numeric" for numbers people type, as GOV.UK does, or stop a number field taking the wheel, and keep the arrow keys for stepping.',
  dontRule:
    'Let a focused number field or a custom stepper change its value on the wheel, so scrolling past it changes what someone typed.',
  a11y: {
    keyboard: [
      'Each field is a labelled input. In the Without card it is type="number", so Up and Down step it as the browser does. The With card uses a text field with inputmode="numeric", and Up and Down step it too, since a key press is meant. Letters typed into it are dropped, and leaving it brings the value back inside its range.',
      'Book submits the form and says what was booked against what you typed. Scroll for me and Reset both leave focus on the button, and stepping into a field during a run stops it.',
    ],
    pointerAndTouch: [
      'In Chrome and Edge a focused type="number" field takes the wheel by itself. The Without card does the same in its own code, so it shows in every browser, as a custom stepper that listens to the wheel would. Each notch changes the value by one, and a trackpad’s small movements add up to a notch.',
      'A phone has no wheel, so a finger scrolls the form in both cards. Scroll for me draws a pointer over Nights and turns the wheel three notches in both. The fields are 48 px tall with 16 px text, so phones do not zoom in on them, and they ask for the number keyboard.',
    ],
    screenReader: [
      'The fields have real labels, and the total and what it counts are plain text under them. A value changed by the wheel in the Without card is announced once the wheel stops, which the browser itself never does.',
      'Booking and the result of a run are announced once, politely. The hint, counts and wheel line are plain text, not live regions.',
    ],
    motion:
      'The With form scrolls smoothly when Scroll for me turns the wheel. Under prefers-reduced-motion it jumps, and the run keeps the same pace.',
  },
  publishedAt: '2026-12-10',
  updatedAt: '2026-12-10',
};
